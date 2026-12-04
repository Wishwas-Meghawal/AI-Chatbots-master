const mongoose = require('mongoose');

/**
 * Conversation Schema (Section 4.4)
 * 
 * Fields:
 * - user: ObjectId (ref: 'User', required)
 * - bot: ObjectId (ref: 'Bot', required)
 * - title: String (nullable, auto-titled from first message)
 * - lastMessageAt: Date (indexed)
 * - createdAt: Date
 * 
 * Compound Index:
 * { user: 1, bot: 1, lastMessageAt: -1 }
 */
const ConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    bot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bot',
      required: [true, 'Bot reference is required'],
      index: true,
    },
    title: {
      type: String,
      default: null,
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    // Backward compatibility fields
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    botType: {
      type: String,
      default: 'assistant',
    },
    lastMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Section 4.4 Compound Index
ConversationSchema.index({ user: 1, bot: 1, lastMessageAt: -1 });

// Synchronize backward compatibility fields before validation
ConversationSchema.pre('validate', async function (next) {
  if (this.userId && !this.user) {
    this.user = this.userId;
  }
  if (this.user && !this.userId) {
    this.userId = this.user;
  }
  if (!this.bot) {
    // If bot was not provided (legacy call), resolve default bot by botType or gym-bot
    const Bot = mongoose.model('Bot');
    const targetSlug = this.botType === 'coder' ? 'coding-bot' : 'gym-bot';
    let defaultBot = await Bot.findBySlug(targetSlug);
    if (!defaultBot) {
      defaultBot = await Bot.findOne();
    }
    if (defaultBot) {
      this.bot = defaultBot._id;
    }
  }
  if (!this.lastMessageAt) {
    this.lastMessageAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Conversation', ConversationSchema);
