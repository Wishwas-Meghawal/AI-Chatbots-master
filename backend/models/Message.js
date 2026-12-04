const mongoose = require('mongoose');

/**
 * Message Schema (Section 4.5)
 * 
 * Fields:
 * - conversation: ObjectId (ref: 'Conversation', required)
 * - role: 'user' | 'assistant' (required)
 * - content: String (required)
 * - status: 'answered' | 'refused' | 'error' (default: 'answered')
 * - rating: 'up' | 'down' | null (default: null)
 * - tokensIn: Number (default: 0)
 * - tokensOut: Number (default: 0)
 * - createdAt: Date
 * 
 * Compound Index:
 * { conversation: 1, createdAt: 1 }
 */
const MessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Conversation reference is required'],
      index: true,
    },
    role: {
      type: String,
      enum: {
        values: ['user', 'assistant'],
        message: '{VALUE} is not a valid message role (must be user or assistant)',
      },
      required: [true, 'Message role is required (user or assistant)'],
    },
    content: {
      type: String,
      required: [true, 'Message content cannot be empty'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['answered', 'refused', 'error'],
      default: 'answered',
      index: true,
    },
    rating: {
      type: String,
      enum: ['up', 'down', null],
      default: null,
    },
    tokensIn: {
      type: Number,
      default: 0,
    },
    tokensOut: {
      type: Number,
      default: 0,
    },
    // Backward compatibility fields
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
    },
    sender: {
      type: String,
      enum: ['user', 'ai', 'system'],
    },
    feedback: {
      rating: { type: Number, default: null },
      comment: { type: String, default: '' },
    },
    metadata: {
      botType: { type: String, default: 'assistant' },
      model: { type: String, default: '' },
      tokens: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Section 4.5 Index
MessageSchema.index({ conversation: 1, createdAt: 1 });

// Synchronize backward compatibility fields
MessageSchema.pre('validate', function (next) {
  if (this.conversationId && !this.conversation) {
    this.conversation = this.conversationId;
  }
  if (this.conversation && !this.conversationId) {
    this.conversationId = this.conversation;
  }
  if (this.sender) {
    if (this.sender === 'ai') {
      this.role = 'assistant';
    } else if (this.sender === 'user') {
      this.role = 'user';
    } else if (this.sender === 'system') {
      this.role = 'assistant';
    }
  }
  if (this.role && !this.sender) {
    this.sender = this.role === 'assistant' ? 'ai' : 'user';
  }
  next();
});

module.exports = mongoose.model('Message', MessageSchema);
