const { checkScope } = require('./services/guard.service');

async function test() {
  const gymBot = { name: 'Gym & Fitness Coach', slug: 'gym-bot', category: 'fitness', allowedTopics: ['workout', 'exercise', 'protein', 'chest', 'bench'] };
  
  console.log('=== First question ===');
  let result = await checkScope({ 
    bot: gymBot, 
    recentMessages: [], 
    newMessage: 'best chest workout for mass' 
  });
  console.log('Result:', JSON.stringify(result, null, 2));
  
  console.log('\n=== Second time same question (with history) ===');
  const recentMessages = [
    { role: 'user', content: 'best chest workout for mass' },
    { role: 'assistant', content: 'Here is a chest workout routine...' }
  ];
  result = await checkScope({ 
    bot: gymBot, 
    recentMessages, 
    newMessage: 'best chest workout for mass' 
  });
  console.log('Result:', JSON.stringify(result, null, 2));
  
  console.log('\n=== Third time (more history) ===');
  const moreHistory = [
    { role: 'user', content: 'best chest workout for mass' },
    { role: 'assistant', content: 'Here is a chest workout routine...' },
    { role: 'user', content: 'how many sets' },
    { role: 'assistant', content: '3-4 sets of 8-12 reps...' }
  ];
  result = await checkScope({ 
    bot: gymBot, 
    recentMessages: moreHistory, 
    newMessage: 'best chest workout for mass' 
  });
  console.log('Result:', JSON.stringify(result, null, 2));
}
test();