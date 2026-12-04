const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Bot = require('../models/Bot');
const { handleUserMessage } = require('../services/chat.service');

/**
 * @desc    Create a new conversation session (Day 6 - Section 4.4)
 * @route   POST /api/conversations
 * @access  Private (JWT protected)
 * @body    { botSlug, title? }
 */
const createConversation = async (req, res, next) => {
  try {
    const { botSlug, bot: rawBot, botType, title } = req.body;
    const targetSlug = botSlug || rawBot || (botType === 'coder' ? 'coding-bot' : 'gym-bot');

    let bot = await Bot.findBySlug(targetSlug);
    if (!bot) {
      // If specific slug not found, try fallback or return 404
      bot = await Bot.findOne({ isActive: true });
      if (!bot) {
        return res.status(404).json({
          success: false,
          error: `Bot not found with slug: ${targetSlug}`,
        });
      }
    }

    const conversation = await Conversation.create({
      user: req.user._id,
      bot: bot._id,
      title: title && title.trim().length > 0 ? title.trim() : null,
      lastMessageAt: new Date(),
      botType: botType || bot.slug.replace(/-bot$/, ''),
    });

    await conversation.populate('bot', 'name slug category avatar');

    res.status(201).json({
      success: true,
      message: 'Conversation created successfully',
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get conversations for authenticated user, optionally filtered by bot slug (Section 4.4)
 * @route   GET /api/conversations?bot=slug
 * @access  Private (JWT protected)
 */
const getConversations = async (req, res, next) => {
  try {
    const filter = {
      $or: [{ user: req.user._id }, { userId: req.user._id }],
      isArchived: false,
    };

    if (req.query.bot) {
      const bot = await Bot.findBySlug(req.query.bot);
      if (!bot) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
        });
      }
      filter.bot = bot._id;
    }

    // Newest first by lastMessageAt
    const conversations = await Conversation.find(filter)
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .populate('bot', 'name slug category avatar');

    res.status(200).json({
      success: true,
      count: conversations.length,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single conversation by ID with strict ownership check (return 404 if not owner)
 * @route   GET /api/conversations/:id
 * @access  Private (JWT protected)
 */
const getConversationById = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id).populate('bot', 'name slug category avatar');

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    const ownerId = conversation.user || conversation.userId;
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      // Must return 404, not 403, per Day 6 specification
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Rename a conversation (PATCH /api/conversations/:id)
 * @route   PATCH /api/conversations/:id
 * @access  Private (JWT protected)
 * @body    { title }
 */
const updateConversation = async (req, res, next) => {
  try {
    const { title } = req.body;
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    const ownerId = conversation.user || conversation.userId;
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    conversation.title = title.trim();
    await conversation.save();
    await conversation.populate('bot', 'name slug category avatar');

    res.status(200).json({
      success: true,
      message: 'Conversation renamed successfully',
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete conversation AND its messages (DELETE /api/conversations/:id)
 * @route   DELETE /api/conversations/:id
 * @access  Private (JWT protected)
 */
const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    const ownerId = conversation.user || conversation.userId;
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    // Delete conversation AND all its messages
    await Message.deleteMany({
      $or: [{ conversation: conversation._id }, { conversationId: conversation._id }],
    });

    await conversation.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Conversation and all associated messages deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all messages of one conversation (GET /api/conversations/:id/messages)
 * @route   GET /api/conversations/:id/messages
 * @access  Private (JWT protected)
 */
const getMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    const ownerId = conversation.user || conversation.userId;
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }

    const messages = await Message.find({
      $or: [{ conversation: conversation._id }, { conversationId: conversation._id }],
    }).sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Temporary REST endpoint for sending a message in a conversation (Day 6 - Section 4.5)
 * @route   POST /api/conversations/:id/messages
 * @access  Private (JWT protected)
 * @body    { content } (or { content, sender } for direct storage)
 */
const postMessage = async (req, res, next) => {
  try {
    const { sender, feedback, metadata } = req.body;
    const content = req.body.content || req.body.message;

    // If sender is explicitly passed ('ai' or 'user' direct storage), handle direct storage
    if (sender) {
      const conversation = await Conversation.findById(req.params.id);
      if (!conversation) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
      const ownerId = conversation.user || conversation.userId;
      if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }

      const message = await Message.create({
        conversation: conversation._id,
        role: sender === 'ai' ? 'assistant' : 'user',
        content: content.trim(),
        status: 'answered',
        tokensIn: metadata?.tokens || 0,
        feedback: feedback || {},
        metadata: metadata || {},
      });

      conversation.lastMessageAt = new Date();
      await conversation.save();

      return res.status(201).json({
        success: true,
        data: message,
      });
    }

    // Day 6 Temporary REST endpoint: runs handleUserMessage and returns the saved assistant message
    const assistantMessage = await handleUserMessage({
      user: req.user,
      conversationId: req.params.id,
      content,
    });

    res.status(201).json({
      success: true,
      data: assistantMessage,
      reply: assistantMessage.content,
      status: assistantMessage.status,
    });
  } catch (error) {
    if (error.statusCode === 404 || error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }
    next(error);
  }
};

/**
 * Legacy compatibility wrapper for POST /api/conversations/:id/chat
 */
const chatInConversation = async (req, res, next) => {
  try {
    const content = req.body.message || req.body.content || req.body.prompt;
    const assistantMessage = await handleUserMessage({
      user: req.user,
      conversationId: req.params.id,
      content,
    });

    const userMessage = await Message.findOne({
      $or: [{ conversation: req.params.id }, { conversationId: req.params.id }],
      role: 'user',
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        userMessage,
        aiMessage: assistantMessage,
        reply: assistantMessage.content,
        provider: 'ai',
        model: 'model',
      },
    });
  } catch (error) {
    if (error.statusCode === 404 || error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found',
      });
    }
    next(error);
  }
};

module.exports = {
  createConversation,
  getConversations,
  getConversationById,
  updateConversation,
  deleteConversation,
  getMessages,
  postMessage,
  createMessage: postMessage, // alias for Day 2 compatibility
  chatInConversation,
};
