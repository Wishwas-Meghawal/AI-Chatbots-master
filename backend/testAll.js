const { checkScope } = require('./services/guard.service');

async function test() {
  const gymBot = { name: 'Gym & Fitness Coach', slug: 'gym-bot', category: 'fitness', allowedTopics: ['workout', 'exercise', 'protein'] };
  const healthBot = { name: 'Health & Wellness Advisor', slug: 'health-bot', category: 'health', allowedTopics: ['sleep', 'hydration', 'stress'] };
  const codingBot = { name: 'Coding Expert', slug: 'coding-bot', category: 'programming', allowedTopics: ['programming', 'javascript', 'react'] };

  const tests = [
    { bot: gymBot, msg: 'best chest workout for mass', expected: true },
    { bot: gymBot, msg: 'how much protein per day', expected: true },
    { bot: gymBot, msg: 'create a login form', expected: false },
    { bot: healthBot, msg: 'how to improve sleep quality', expected: true },
    { bot: healthBot, msg: 'best meditation for anxiety', expected: true },
    { bot: healthBot, msg: 'how to build muscle', expected: false },
    { bot: codingBot, msg: 'create a login form', expected: true },
    { bot: codingBot, msg: 'how to use useState hook', expected: true },
    { bot: codingBot, msg: 'best protein powder', expected: false },
  ];

  for (const t of tests) {
    const result = await checkScope({ bot: t.bot, recentMessages: [], newMessage: t.msg });
    const status = result.inScope === t.expected ? 'PASS' : 'FAIL';
    console.log(status + ' ' + t.bot.slug + ': "' + t.msg + '" -> inScope=' + result.inScope + ' (expected ' + t.expected + ')');
  }
}
test();