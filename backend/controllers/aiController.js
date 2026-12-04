const Bot = require('../models/Bot');
const { chat, classifyProviderError } = require('../services/aiProvider');
const { checkScope } = require('../services/guard.service');

/**
 * @desc    Protected test endpoint for AI bots with Topic Guard (Day 5 Plan)
 * @route   POST /api/ai/test
 * @access  Private (JWT protected)
 * @body    { botSlug, message, recentMessages? }
 * 
 * 1. Loads bot's systemPrompt strictly from the database (never from the client).
 * 2. Runs Topic Guard checkScope (separate classifier call).
 *    - Emergency / self-harm -> returns fixed emergency notice with status "refused" (do NOT call main model).
 *    - Out of scope -> returns bot.refusalMessage with status "refused" (do NOT call main model).
 *    - In scope -> calls main model chat() and returns { reply } with status "success".
 */
const testAiBot = async (req, res) => {
  try {
    const { botSlug, message, recentMessages = [] } = req.body;

    // 1. Load bot from MongoDB (strictly database-driven prompt and topics)
    const bot = await Bot.findBySlug(botSlug);
    if (!bot) {
      return res.status(404).json({
        success: false,
        error: `Bot with slug '${botSlug}' not found in database. Please verify the slug.`,
      });
    }

    // 2. Run Topic Guard Scope & Emergency Check
    const guardResult = await checkScope({
      bot,
      recentMessages,
      newMessage: message,
    });

    // 2a. Emergency / Self-harm detected
    if (guardResult.isEmergency) {
      return res.status(200).json({
        success: true,
        status: 'refused',
        reply: guardResult.emergencyMessage,
        reason: guardResult.reason,
        isEmergency: true,
        bot: {
          name: bot.name,
          slug: bot.slug,
          category: bot.category,
        },
      });
    }

    // 2b. Out of scope -> Refuse without calling main model
    if (!guardResult.inScope) {
      return res.status(200).json({
        success: true,
        status: 'refused',
        reply:
          bot.refusalMessage ||
          'I cannot answer this question as it falls outside my designated area of expertise.',
        reason: guardResult.reason,
        bot: {
          name: bot.name,
          slug: bot.slug,
          category: bot.category,
        },
      });
    }

    // 3. In-scope -> Call the main model with verified database systemPrompt
    const messagesPayload = Array.isArray(recentMessages) && recentMessages.length > 0
      ? [...recentMessages, { role: 'user', content: message }]
      : [{ role: 'user', content: message }];

    const result = await chat({
      systemPrompt: bot.systemPrompt,
      messages: messagesPayload,
    });

    // 4. Return clean response with reply
    res.status(200).json({
      success: true,
      status: 'success',
      bot: {
        name: bot.name,
        slug: bot.slug,
        category: bot.category,
      },
      reply: result.reply,
      usage: result.usage,
      provider: result.provider,
      model: result.model,
    });
  } catch (err) {
    // 5. Clean error handling: maps provider error into proper HTTP code without leaking keys or stack traces
    const safeError = classifyProviderError(err);
    res.status(safeError.statusCode || 500).json({
      success: false,
      error: safeError.message,
    });
  }
};

/**
 * @desc    List all available bots in the database
 * @route   GET /api/ai/bots
 * @access  Public
 */
const listBots = async (req, res) => {
  try {
    const bots = await Bot.find({ isActive: true }).select(
      'name slug category description avatar allowedTopics refusalMessage'
    );
    res.status(200).json({
      success: true,
      count: bots.length,
      data: bots,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve bots from database',
    });
  }
};

module.exports = {
  testAiBot,
  listBots,
};
