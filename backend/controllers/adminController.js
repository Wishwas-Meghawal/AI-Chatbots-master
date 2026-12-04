const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Bot = require('../models/Bot');
const mongoose = require('mongoose');

/**
 * @desc    Get system-wide analytics and bot statistics (Day 12)
 * @route   GET /api/admin/stats
 * @access  Private (Admin role only)
 */
const getAdminStats = async (req, res, next) => {
  try {
    // 1. Total counts
    const [totalUsers, totalConversations, totalMessages] = await Promise.all([
      User.countDocuments(),
      Conversation.countDocuments(),
      Message.countDocuments(),
    ]);

    // 2. Load all bots (including inactive ones)
    const bots = await Bot.find().sort({ createdAt: 1 });

    // 3. Compute per-bot metrics (messages, refused, ratings)
    const botStats = await Promise.all(
      bots.map(async (bot) => {
        // Find all conversations belonging to this bot
        const botConvs = await Conversation.find({
          $or: [
            { bot: bot._id },
            { botType: bot.slug.replace(/-bot$/, '') },
          ],
        }).select('_id');

        const convIds = botConvs.map((c) => c._id);

        if (convIds.length === 0) {
          return {
            botId: bot._id,
            id: bot._id,
            name: bot.name,
            slug: bot.slug,
            category: bot.category,
            description: bot.description,
            systemPrompt: bot.systemPrompt,
            refusalMessage: bot.refusalMessage,
            allowedTopics: bot.allowedTopics,
            isActive: bot.isActive,
            totalConversations: 0,
            totalMessages: 0,
            refusedCount: 0,
            answeredCount: 0,
            ratings: { up: 0, down: 0, totalRated: 0 },
            averageRating: 'N/A',
            positiveRatingRatio: 0,
          };
        }

        const [msgCount, refusedCount, upCount, downCount] = await Promise.all([
          Message.countDocuments({
            $or: [{ conversation: { $in: convIds } }, { conversationId: { $in: convIds } }],
          }),
          Message.countDocuments({
            $or: [{ conversation: { $in: convIds } }, { conversationId: { $in: convIds } }],
            status: 'refused',
          }),
          Message.countDocuments({
            $or: [{ conversation: { $in: convIds } }, { conversationId: { $in: convIds } }],
            rating: 'up',
          }),
          Message.countDocuments({
            $or: [{ conversation: { $in: convIds } }, { conversationId: { $in: convIds } }],
            rating: 'down',
          }),
        ]);

        const totalRated = upCount + downCount;
        const positiveRatio = totalRated > 0 ? Math.round((upCount / totalRated) * 100) : null;

        return {
          botId: bot._id,
          id: bot._id,
          name: bot.name,
          slug: bot.slug,
          category: bot.category,
          description: bot.description,
          systemPrompt: bot.systemPrompt,
          refusalMessage: bot.refusalMessage,
          allowedTopics: bot.allowedTopics,
          isActive: bot.isActive,
          totalConversations: convIds.length,
          totalMessages: msgCount,
          refusedCount,
          answeredCount: msgCount - refusedCount,
          ratings: { up: upCount, down: downCount, totalRated },
          averageRating: positiveRatio !== null ? `${positiveRatio}%` : 'N/A',
          positiveRatingRatio: positiveRatio !== null ? positiveRatio : 0,
        };
      })
    );

    // 4. Messages in the last 7 days (daily breakdown)
    const last7Days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);

      const dateStr = start.toISOString().split('T')[0];
      const count = await Message.countDocuments({
        createdAt: { $gte: start, $lte: end },
      });

      last7Days.push({
        date: dateStr,
        day: dayNames[start.getDay()],
        label: `${dayNames[start.getDay()]} (${start.getMonth() + 1}/${start.getDate()})`,
        count,
      });
    }

    // 5. Total refused count
    const totalRefused = botStats.reduce((sum, b) => sum + b.refusedCount, 0);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalConversations,
        totalMessages,
        totalRefused,
        messagesPerBot: botStats.map((b) => ({
          bot: b.name,
          slug: b.slug,
          count: b.totalMessages,
          refused: b.refusedCount,
          rating: b.positiveRatingRatio,
        })),
        refusedCountPerBot: botStats.map((b) => ({
          bot: b.name,
          slug: b.slug,
          count: b.refusedCount,
        })),
        averageRatingPerBot: botStats.map((b) => ({
          bot: b.name,
          slug: b.slug,
          averageRating: b.averageRating,
          positivePercentage: b.positiveRatingRatio,
          up: b.ratings.up,
          down: b.ratings.down,
        })),
        messagesInLast7Days: last7Days,
        bots: botStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bots for admin management
 * @route   GET /api/admin/bots
 * @access  Private (Admin role only)
 */
const getAdminBots = async (req, res, next) => {
  try {
    const bots = await Bot.find().sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      count: bots.length,
      data: bots,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Edit bot systemPrompt, description, or enable/disable bot (Day 12)
 * @route   PATCH /api/admin/bots/:id
 * @access  Private (Admin role only)
 */
const updateBot = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      systemPrompt,
      description,
      isActive,
      name,
      category,
      refusalMessage,
      allowedTopics,
    } = req.body;

    let bot;
    if (mongoose.Types.ObjectId.isValid(id)) {
      bot = await Bot.findById(id);
    } else {
      bot = await Bot.findBySlug(id);
    }

    if (!bot) {
      return res.status(404).json({
        success: false,
        error: `Bot not found with identifier '${id}'`,
      });
    }

    if (systemPrompt !== undefined) {
      if (typeof systemPrompt !== 'string' || systemPrompt.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: 'systemPrompt must be a non-empty string',
        });
      }
      bot.systemPrompt = systemPrompt.trim();
    }

    if (description !== undefined) {
      bot.description = typeof description === 'string' ? description.trim() : bot.description;
    }

    if (isActive !== undefined) {
      bot.isActive = Boolean(isActive);
    }

    if (name !== undefined && typeof name === 'string' && name.trim().length > 0) {
      bot.name = name.trim();
    }

    if (category !== undefined && typeof category === 'string') {
      bot.category = category.trim();
    }

    if (refusalMessage !== undefined && typeof refusalMessage === 'string') {
      bot.refusalMessage = refusalMessage.trim();
    }

    if (Array.isArray(allowedTopics)) {
      bot.allowedTopics = allowedTopics.map((t) => String(t).trim()).filter(Boolean);
    }

    await bot.save();

    res.status(200).json({
      success: true,
      message: 'Bot updated successfully',
      data: bot,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAdminBots,
  updateBot,
};
