export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const BOT_ICONS = {
  'gym-bot': '💪',
  'gym': '💪',
  'coding-bot': '💻',
  'coding': '💻',
  'health-bot': '🌿',
  'health': '🌿',
  'creative-bot': '🎨',
  'tutor-bot': '📚',
  'default': '🤖',
};

export const getBotIcon = (slug = '') => {
  const normalized = (slug || '').toLowerCase();
  return BOT_ICONS[normalized] || BOT_ICONS[normalized.replace(/-bot$/, '')] || BOT_ICONS.default;
};

export const BOT_TOPIC_HINTS = {
  'gym-bot': 'workouts, exercises, hypertrophy, progressive overload & sports nutrition',
  'gym': 'workouts, exercises, hypertrophy, progressive overload & sports nutrition',
  'coding-bot': 'programming, clean code, algorithms, full-stack development & debugging',
  'coding': 'programming, clean code, algorithms, full-stack development & debugging',
  'health-bot': 'preventative wellness, sleep optimization, hydration & daily healthy habits',
  'health': 'preventative wellness, sleep optimization, hydration & daily healthy habits',
  'default': 'specialized domain knowledge and guardrailed assistant topics',
};

export const getBotTopicHint = (slug = '') => {
  const normalized = (slug || '').toLowerCase();
  return BOT_TOPIC_HINTS[normalized] || BOT_TOPIC_HINTS[normalized.replace(/-bot$/, '')] || BOT_TOPIC_HINTS.default;
};

export const DEFAULT_SUGGESTED_QUESTIONS = {
  'gym-bot': [
    'Can you design a 4-day upper/lower workout split?',
    'How much protein should I consume daily to build muscle?',
    'What are the best warm-up drills before heavy squats?',
    'How do I implement progressive overload effectively?',
  ],
  'coding-bot': [
    'Explain how to implement debounce and throttle in JavaScript.',
    'Write a reusable custom hook for WebSocket connection in React.',
    'How do I index MongoDB collections for fast conversation lookups?',
    'What is the difference between Promise.all and Promise.allSettled?',
  ],
  'health-bot': [
    'What evidence-based habits improve deep sleep quality?',
    'How much water should I drink daily for optimal cognitive focus?',
    'What are simple stretching routines for desk workers?',
    'How does chronic stress affect metabolism and recovery?',
  ],
  'default': [
    'What topics are you specialized to assist me with?',
    'Give me a summary of your domain capabilities.',
    'Where should I begin with my first question?',
  ],
};

export const getBotSuggestedQuestions = (slug = '', customQuestions = []) => {
  if (Array.isArray(customQuestions) && customQuestions.length > 0) {
    return customQuestions;
  }
  const normalized = (slug || '').toLowerCase();
  return (
    DEFAULT_SUGGESTED_QUESTIONS[normalized] ||
    DEFAULT_SUGGESTED_QUESTIONS[normalized.replace(/-bot$/, '')] ||
    DEFAULT_SUGGESTED_QUESTIONS.default
  );
};
