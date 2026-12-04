const { handleStreamingUserMessage } = require('./services/chat.service');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const Bot = require('./models/Bot');
const User = require('./models/User');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function test() {
  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Bot.seedDefaultBots();

  // Create user
  const user = await User.create({ name: 'Test User', email: 'test@test.com', password: 'password123' });
  
  // Create conversation with gym bot
  const gymBot = await Bot.findBySlug('gym-bot');
  const conversation = await Conversation.create({
    user: user._id,
    bot: gymBot._id,
    title: 'Test Chat',
    lastMessageAt: new Date(),
  });

  console.log('Conversation created:', conversation._id);
  console.log('Bot:', gymBot.name);

  // First message
  console.log('\n=== First message: "best chest workout" ===');
  try {
    const result1 = await handleStreamingUserMessage({
      user,
      conversationId: conversation._id.toString(),
      content: 'best chest workout for mass',
      onToken: (token) => process.stdout.write(token.token || token),
      onDone: (data) => console.log('\n[DONE] Message saved:', data.message?._id),
      onRefused: (data) => console.log('[REFUSED]:', data.message?.content),
      onError: (err) => console.log('[ERROR]:', err.message),
    });
    console.log('Result status:', result1.status);
    console.log('Result content preview:', result1.content?.substring(0, 100));
  } catch (e) {
    console.log('Error:', e.message);
  }

  // Second message (same question)
  console.log('\n=== Second message: "best chest workout" (same) ===');
  try {
    const result2 = await handleStreamingUserMessage({
      user,
      conversationId: conversation._id.toString(),
      content: 'best chest workout for mass',
      onToken: (token) => process.stdout.write(token.token || token),
      onDone: (data) => console.log('\n[DONE] Message saved:', data.message?._id),
      onRefused: (data) => console.log('[REFUSED]:', data.message?.content),
      onError: (err) => console.log('[ERROR]:', err.message),
    });
    console.log('Result status:', result2.status);
    console.log('Result content preview:', result2.content?.substring(0, 100));
  } catch (e) {
    console.log('Error:', e.message);
  }

  // Third message (different but related)
  console.log('\n=== Third message: "how many sets" ===');
  try {
    const result3 = await handleStreamingUserMessage({
      user,
      conversationId: conversation._id.toString(),
      content: 'how many sets',
      onToken: (token) => process.stdout.write(token.token || token),
      onDone: (data) => console.log('\n[DONE] Message saved:', data.message?._id),
      onRefused: (data) => console.log('[REFUSED]:', data.message?.content),
      onError: (err) => console.log('[ERROR]:', err.message),
    });
    console.log('Result status:', result3.status);
    console.log('Result content preview:', result3.content?.substring(0, 100));
  } catch (e) {
    console.log('Error:', e.message);
  }

  await mongoose.disconnect();
  await mongoServer.stop();
}
test();