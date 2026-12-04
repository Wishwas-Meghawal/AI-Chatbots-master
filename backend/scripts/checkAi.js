/**
 * Quick AI diagnostic:  npm run check:ai   (run inside the backend folder)
 * Tests your .env AI settings and the topic guard with real calls, and prints the exact error.
 */
require('dotenv').config();
const { chat, classifyProviderError } = require('../services/aiProvider');
const { checkScope } = require('../services/guard.service');

(async () => {
  console.log('AI_PROVIDER         :', process.env.AI_PROVIDER || '(not set -> mock)');
  console.log('AI_API_KEY set?     :', Boolean(process.env.AI_API_KEY));
  console.log('AI_MAIN_MODEL       :', process.env.AI_MAIN_MODEL || '(default)');
  console.log('AI_CLASSIFIER_MODEL :', process.env.AI_CLASSIFIER_MODEL || '(default)');
  console.log('');

  try {
    const r = await chat({ systemPrompt: 'Reply in 5 words.', messages: [{ role: 'user', content: 'Say hello' }] });
    console.log('1) Main model  OK  ->', JSON.stringify(r.reply), `(model: ${r.model})`);
  } catch (e) {
    console.log('1) Main model  FAILED ->', e.statusCode || '', e.message);
  }

  const bot = { name: 'Coding Expert', category: 'coding', allowedTopics: ['programming', 'debugging', 'web development', 'MERN'] };
  const tests = [
    ['create a login form', true],
    ['what is the best chest workout?', false],
  ];
  for (const [msg, expected] of tests) {
    const g = await checkScope({ bot, recentMessages: [], newMessage: msg });
    if (g.classifierFailed) {
      console.log(`2) Guard "${msg}" -> CLASSIFIER FAILED:`, g.providerMessage || g.reason);
    } else {
      console.log(`2) Guard "${msg}" -> inScope=${g.inScope} ${g.inScope === expected ? 'OK' : 'WRONG (expected ' + expected + ')'}  (${g.reason})`);
    }
  }
  process.exit(0);
})();