const { getAiProvider, getProviderStatus } = require('../services/aiProvider');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

/**
 * @desc    Send user query to AI model and receive generated response
 * @route   POST /api/chat
 * @access  Public / Optional Auth (links to user session if logged in)
 */
const sendQuery = async (req, res, next) => {
  try {
    const {
      message,
      botType: requestedBotType,
      conversationId,
      systemPrompt,
      provider: requestedProvider,
      model,
    } = req.body;

    let botType = requestedBotType || 'assistant';
    let conversation = null;
    let history = [];

    // If conversationId is provided, retrieve conversation context and verify ownership
    if (conversationId) {
      conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: `Conversation not found with id: ${conversationId}`,
        });
      }

      // Check ownership if user is authenticated
      if (req.user && conversation.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to send messages to this conversation',
        });
      }

      // Default to conversation's botType if not overridden
      if (!requestedBotType && conversation.botType) {
        botType = conversation.botType;
      }

      // Retrieve recent messages for multi-turn conversation memory
      const previousMessages = await Message.find({ conversationId })
        .sort({ createdAt: 1 })
        .limit(20);

      history = previousMessages.map((m) => ({
        sender: m.sender,
        content: m.content,
      }));

      // Store incoming user message in DB
      await Message.create({
        conversationId,
        sender: 'user',
        content: message,
        metadata: { botType },
      });
    }

    // Resolve AI provider instance
    const activeProvider = getAiProvider(requestedProvider);

    // Generate AI response
    const aiResult = await activeProvider.generateResponse({
      prompt: message,
      systemPrompt,
      conversationHistory: history,
      botType,
      model,
    });

    let storedAiMessage = null;

    // If linked to conversation, persist AI response in MongoDB
    if (conversation) {
      storedAiMessage = await Message.create({
        conversationId: conversation._id,
        sender: 'ai',
        content: aiResult.content,
        metadata: {
          botType,
          model: aiResult.model,
          tokens: aiResult.usage?.totalTokens || 0,
        },
      });

      // Update conversation lastMessage and timestamp
      conversation.lastMessage = aiResult.content.substring(0, 100);
      if (conversation.title === 'New Conversation') {
        conversation.title = message.substring(0, 35) + (message.length > 35 ? '...' : '');
      }
      await conversation.save();
    }

    res.status(200).json({
      success: true,
      data: {
        query: message,
        response: aiResult.content,
        botType,
        provider: aiResult.provider,
        model: aiResult.model,
        usage: aiResult.usage,
        conversationId: conversation ? conversation._id : null,
        messageId: storedAiMessage ? storedAiMessage._id : null,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get metadata on supported AI providers and configured models
 * @route   GET /api/chat/providers
 * @access  Public
 */
const getProviders = async (req, res, next) => {
  try {
    const status = getProviderStatus();
    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendQuery,
  getProviders,
};
