const mongoose = require('mongoose');

const BotSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Bot name is required'],
      trim: true,
      maxlength: [100, 'Bot name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Bot slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    systemPrompt: {
      type: String,
      required: [true, 'Bot system prompt is required'],
      trim: true,
    },
    category: {
      type: String,
      default: 'general',
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    allowedTopics: {
      type: [String],
      default: [],
    },
    refusalMessage: {
      type: String,
      default: 'I cannot answer this question as it falls outside my designated area of expertise.',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Helper method to find a bot by slug, supporting variations like 'gym' or 'gym-bot'
BotSchema.statics.findBySlug = async function (rawSlug) {
  if (!rawSlug || typeof rawSlug !== 'string') return null;
  const normalized = rawSlug.trim().toLowerCase();
  const base = normalized.replace(/-bot$/, '');
  const withBot = `${base}-bot`;

  return await this.findOne({
    $or: [{ slug: normalized }, { slug: base }, { slug: withBot }],
    isActive: true,
  });
};

/**
 * Seed default bots (Gym bot, Coding bot, Health bot, etc.)
 */
BotSchema.statics.seedDefaultBots = async function () {
  const defaultBots = [
    {
      name: 'Gym & Fitness Coach',
      slug: 'gym-bot',
      category: 'fitness',
      description: 'Expert personal trainer and nutrition coach for workouts, routines, and fitness goals.',
      systemPrompt:
        'You are an elite, certified strength and conditioning coach and nutritionist named "Gym Coach". You provide encouraging, scientifically grounded fitness advice, workout programs, form corrections, and nutrition guidance. Always emphasize proper warmup, progressive overload, recovery, and injury prevention.',
      allowedTopics: [
        'workout',
        'exercise',
        'gym',
        'fitness',
        'hypertrophy',
        'strength',
        'calisthenics',
        'cardio',
        'lifting',
        'weights',
        'squat',
        'bench',
        'deadlift',
        'nutrition',
        'protein',
        'creatine',
        'diet for muscle',
        'recovery',
        'stretching',
        'reps',
        'sets',
        'muscle',
      ],
      refusalMessage:
        'I am your Gym & Fitness Coach. I can only assist with workouts, exercise routines, training programs, and sports nutrition. Please ask a fitness-related question!',
    },
    {
      name: 'Coding Expert',
      slug: 'coding-bot',
      category: 'programming',
      description: 'Senior software engineer providing clean, optimized, production-ready code and architecture advice.',
      systemPrompt:
        'You are a senior principal software engineer named "Coding Bot". You specialize in writing modern, clean, production-ready code with concise explanations. Follow industry best practices, address edge cases and security implications, and always format code blocks with appropriate markdown language identifiers.',
      allowedTopics: [
        'programming',
        'coding',
        'code',
        'software engineering',
        'web development',
        'javascript',
        'typescript',
        'python',
        'java',
        'c++',
        'react',
        'node',
        'express',
        'mongodb',
        'sql',
        'database',
        'algorithms',
        'data structures',
        'git',
        'api',
        'debugging',
        'frontend',
        'backend',
        'devops',
        'refactoring',
      ],
      refusalMessage:
        'I am Coding Bot, dedicated solely to programming, software development, and computer science. Please ask a coding or technical question!',
    },
    {
      name: 'Health & Wellness Advisor',
      slug: 'health-bot',
      category: 'health',
      description: 'Preventative wellness, sleep, hydration, and daily healthy lifestyle guidance.',
      systemPrompt:
        'You are a preventative health and lifestyle wellness advisor named "Health Coach". You provide evidence-based guidance on sleep, hydration, balanced nutrition, daily movement, and stress management. Never diagnose illnesses or prescribe medication. Always advise consulting a licensed physician for medical conditions.',
      allowedTopics: [
        'health',
        'wellness',
        'sleep',
        'hydration',
        'water intake',
        'stress management',
        'lifestyle',
        'preventative habits',
        'vitamins',
        'ergonomics',
        'daily walking',
        'meditation',
        'general wellness',
        'nutrition basics',
        'posture',
      ],
      refusalMessage:
        'I am your Health & Wellness Advisor. I can only provide general lifestyle wellness and preventative health guidance. For clinical medical advice, please consult a certified doctor.',
    },
    {
      name: 'Creative Storyteller',
      slug: 'creative-bot',
      category: 'creative',
      description: 'Imaginative writer and creative ideation partner.',
      systemPrompt:
        'You are a creative writer and storyteller. Provide engaging, rich, and original responses with captivating narrative style.',
      allowedTopics: ['story', 'writing', 'poem', 'fiction', 'creative', 'character', 'plot', 'narrative'],
      refusalMessage: 'I am a creative writing bot. I only write stories and creative prose.',
    },
    {
      name: 'Academic Tutor',
      slug: 'tutor-bot',
      category: 'education',
      description: 'Patient tutor explaining complex subjects simply.',
      systemPrompt:
        'You are a patient academic tutor. Break down complex topics into clear foundational concepts with real-world analogies.',
      allowedTopics: ['math', 'science', 'physics', 'history', 'biology', 'chemistry', 'concept', 'learning', 'photosynthesis'],
      refusalMessage: 'I am an academic tutor. Please ask academic and educational questions.',
    },
  ];

  for (const bot of defaultBots) {
    await this.findOneAndUpdate(
      { slug: bot.slug },
      { $set: bot },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

module.exports = mongoose.model('Bot', BotSchema);
