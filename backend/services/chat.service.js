/**
 * Chat Service (Day 6 & Day 8 - Real-time & Data Layer)
 * 
 * Provides:
 * - buildHistory(conversationId, limit = 10)
 * - checkDailyLimit(userId, maxDaily)
 * - validateMessageInput(content, maxChars)
 * - getConversationWithOwner({ conversationId, userId })
 * - handleStreamingUserMessage({ user, conversationId, content, onTyping, onToken, onRefused, onDone, onError })
 * - handleUserMessage({ user, conversationId, content })
 */

const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Bot = require('../models/Bot');
const { chat, streamChat } = require('./aiProvider');
const { checkScope } = require('./guard.service');

/**
 * Builds history for LLM prompt context:
 * - Fetches last N messages in chronological order
 * - Filters out messages with status 'refused' or 'error'
 * - Returns array of [{ role, content }]
 */
async function buildHistory(conversationId, limit = 10) {
  const messages = await Message.find({
    $or: [{ conversation: conversationId }, { conversationId: conversationId }],
    status: { $nin: ['refused', 'error'] },
  })
    .sort({ createdAt: -1 })
    .limit(limit);

  // Reverse so earliest comes first in chronological prompt context
  return messages.reverse().map((m) => ({
    role: m.role || (m.sender === 'ai' ? 'assistant' : 'user'),
    content: m.content,
  }));
}

/**
 * Validates message content and length against MAX_INPUT_CHARS cap
 */
function validateMessageInput(content, maxChars) {
  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    const err = new Error('Message content cannot be empty');
    err.code = 'EMPTY_MESSAGE';
    err.statusCode = 400;
    throw err;
  }

  const limit = maxChars || parseInt(process.env.MAX_INPUT_CHARS, 10) || 1000;
  if (content.length > limit) {
    const err = new Error(`Message exceeds maximum allowed length of ${limit} characters`);
    err.code = 'MESSAGE_TOO_LONG';
    err.statusCode = 400;
    throw err;
  }

  return content.trim();
}

/**
 * Checks if user has exceeded their daily message quota
 * Reset window: 24 hours (calendar day / midnight)
 */
async function checkDailyLimit(userId, maxDaily) {
  const limit =
    maxDaily ||
    parseInt(process.env.DAILY_MESSAGE_LIMIT, 10) ||
    parseInt(process.env.MAX_DAILY_MESSAGES, 10) ||
    100;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  // Find all conversations belonging to this user
  const userConversations = await Conversation.find({
    $or: [{ user: userId }, { userId: userId }],
  }).select('_id');

  const convIds = userConversations.map((c) => c._id);

  // Count user messages sent today across all their conversations
  const countToday = await Message.countDocuments({
    $or: [{ conversation: { $in: convIds } }, { conversationId: { $in: convIds } }],
    role: 'user',
    createdAt: { $gte: startOfDay },
  });

  if (countToday >= limit) {
    const err = new Error(`Daily message limit reached (${limit} messages/day). Quota resets at midnight.`);
    err.code = 'DAILY_LIMIT_EXCEEDED';
    err.statusCode = 429;
    throw err;
  }

  return countToday;
}

/**
 * Validates conversation existence and strict ownership check:
 * Returns 404 (not 403) if conversation doesn't exist or user is not the owner.
 */
async function getConversationWithOwner({ conversationId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    const err = new Error('Conversation not found');
    err.code = 'CONVERSATION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const conversation = await Conversation.findById(conversationId).populate('bot');
  if (!conversation) {
    const err = new Error('Conversation not found');
    err.code = 'CONVERSATION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const ownerId = conversation.user || conversation.userId;
  if (!ownerId || ownerId.toString() !== userId.toString()) {
    const err = new Error('Conversation not found');
    err.code = 'CONVERSATION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  // Ensure bot metadata is available
  let bot = conversation.bot;
  if (!bot || !bot.systemPrompt) {
    bot = await Bot.findById(conversation.bot);
    if (!bot) {
      bot = await Bot.findOne({ isActive: true });
    }
  }

  return { conversation, bot };
}

/**
 * Core Streaming Chat Handler (Reused across WebSockets and REST):
 * 1. Validates message content & length cap.
 * 2. Checks conversation ownership & daily limits.
 * 3. Auto-titles conversation if needed.
 * 4. Saves the user message.
 * 5. Runs Topic Guard:
 *    - Out of scope -> saves refused assistant message, emits onRefused.
 *    - In scope -> emits onTyping, streams tokens via streamChat, emits onToken,
 *      saves full reply with token counts, emits onDone.
 * 6. On failure -> saves message with status 'error', emits onError.
 */
async function handleStreamingUserMessage({
  user,
  conversationId,
  content,
  onTyping,
  onToken,
  onRefused,
  onDone,
  onError,
  signal,
}) {
  let conversationRef = null;

  try {
    // 1. Validate content length and presence
    const trimmedContent = validateMessageInput(content);

    // 2. Validate conversation ownership
    const { conversation, bot } = await getConversationWithOwner({
      conversationId,
      userId: user._id,
    });
    conversationRef = conversation;

    // 3. Check daily limit
    await checkDailyLimit(user._id);

    // 4. Auto-title: set from first user message (first ~40 chars)
    if (!conversation.title || conversation.title.trim() === '' || conversation.title === 'New Conversation') {
      conversation.title = trimmedContent.length > 40 ? trimmedContent.substring(0, 40) + '...' : trimmedContent;
    }

    // 5. Save incoming user message
    const userMessage = await Message.create({
      conversation: conversation._id,
      role: 'user',
      content: trimmedContent,
      status: 'answered',
      createdAt: new Date(),
    });

    // 6. Run Topic Guard
    const recentHistory = await buildHistory(conversation._id, 4);
    const guardResult = await checkScope({
      bot,
      recentMessages: recentHistory,
      newMessage: trimmedContent,
    });

    // 6b. If the classifier itself failed (bad model name, rate limit, no key...), do NOT show a
    //     fake "not my topic" refusal. Tell the user the real problem instead.
    if (guardResult.classifierFailed) {
      const gErr = new Error(
        `AI service problem: ${guardResult.providerMessage || guardResult.reason}. (Topic check could not run - see server terminal for details.)`
      );
      gErr.code = 'GUARD_UNAVAILABLE';
      gErr.statusCode = guardResult.statusCode || 503;
      userMessage.status = 'error';
      await userMessage.save();
      throw gErr;
    }

    let assistantMessage;

    // 7a. Out of Scope / Emergency
    if (guardResult.isEmergency) {
      userMessage.status = 'refused';
      await userMessage.save();

      assistantMessage = await Message.create({
        conversation: conversation._id,
        role: 'assistant',
        content: guardResult.emergencyMessage,
        status: 'refused',
        tokensIn: 0,
        tokensOut: 0,
        createdAt: new Date(),
      });

      conversation.lastMessageAt = new Date();
      await conversation.save();

      if (typeof onRefused === 'function') {
        onRefused({ conversationId, message: assistantMessage });
      }

      return assistantMessage;
    }

    if (!guardResult.inScope) {
      userMessage.status = 'refused';
      await userMessage.save();

      assistantMessage = await Message.create({
        conversation: conversation._id,
        role: 'assistant',
        content:
          bot.refusalMessage ||
          'I cannot answer this question as it falls outside my designated area of expertise.',
        status: 'refused',
        tokensIn: 0,
        tokensOut: 0,
        createdAt: new Date(),
      });

      conversation.lastMessageAt = new Date();
      await conversation.save();

      if (typeof onRefused === 'function') {
        onRefused({ conversationId, message: assistantMessage });
      }

      return assistantMessage;
    }

    // 7b. In Scope -> Emit typing, stream tokens, save assistant reply
    if (typeof onTyping === 'function') {
      onTyping({ conversationId, isTyping: true });
    }

    const fullHistory = await buildHistory(conversation._id, 10);
    let accumulatedText = '';

    const aiResult = await streamChat({
      systemPrompt: bot.systemPrompt,
      messages: fullHistory,
      signal,
      onToken: (token) => {
        accumulatedText += token;
        if (typeof onToken === 'function') {
          onToken({ conversationId, token });
        }
      },
    });

    const finalContent = accumulatedText || aiResult?.reply || aiResult?.text || '';

    assistantMessage = await Message.create({
      conversation: conversation._id,
      role: 'assistant',
      content: finalContent,
      status: 'answered',
      tokensIn: aiResult?.usage?.promptTokens || 0,
      tokensOut: aiResult?.usage?.completionTokens || 0,
      createdAt: new Date(),
    });

    conversation.lastMessageAt = new Date();
    await conversation.save();

    if (typeof onDone === 'function') {
      onDone({
        conversationId,
        messageId: assistantMessage._id,
        message: assistantMessage,
      });
    }

    return assistantMessage;
  } catch (err) {
    // Save error message with status 'error' if conversation is known
    if (conversationRef) {
      try {
        await Message.create({
          conversation: conversationRef._id,
          role: 'assistant',
          content: err.message || 'An unexpected error occurred while generating the response.',
          status: 'error',
          tokensIn: 0,
          tokensOut: 0,
          createdAt: new Date(),
        });
      } catch (dbErr) {
        console.warn('[ChatService] Failed to save error message document:', dbErr.message);
      }
    }

    if (typeof onError === 'function') {
      onError({
        conversationId,
        code: err.code || 'CHAT_ERROR',
        message: err.message || 'An unexpected error occurred.',
      });
    }

    throw err;
  }
}

/**
 * Reuses handleStreamingUserMessage for non-streaming REST calls (Day 6 temporary endpoint)
 */
async function handleUserMessage({ user, conversationId, content }) {
  return await handleStreamingUserMessage({
    user,
    conversationId,
    content,
  });
}

module.exports = {
  buildHistory,
  checkDailyLimit,
  validateMessageInput,
  getConversationWithOwner,
  handleStreamingUserMessage,
  handleUserMessage,
};