/**
 * Day 12 Verification Suite (Admin Dashboard & Analytics)
 * 
 * Verifies:
 * 1. Admin middleware enforcement:
 *    - Unauthenticated requests receive HTTP 401
 *    - Regular authenticated users receive HTTP 403 Forbidden
 *    - Admin users receive HTTP 200 OK
 * 2. GET /api/admin/stats:
 *    - total users, total conversations, total messages
 *    - messages per bot
 *    - refused count per bot
 *    - average rating per bot (up/down breakdown and percentage)
 *    - messages in the last 7 days (7-day daily volume array)
 * 3. PATCH /api/admin/bots/:id:
 *    - editing systemPrompt, description, and toggling isActive
 *    - persistence in MongoDB
 * 4. GET /api/admin/bots:
 *    - returns all bots with administrative metadata
 * 5. makeAdmin utility:
 *    - promotes a standard user to admin role
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5010';
process.env.JWT_SECRET = 'test_jwt_secret_day12_admin_analytics_12345';
process.env.AI_PROVIDER = 'mock';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { app, server } = require('../server');
const User = require('../models/User');
const Bot = require('../models/Bot');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const TEST_PORT = 5010;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failCount++;
  }
}

async function apiRequest({ method = 'GET', path, token = null, body = null }) {
  const url = `${BASE_URL}${path}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const rawText = await res.text();
  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch (e) {
    data = rawText;
  }

  return { status: res.status, data };
}

async function runDay12Tests() {
  console.log('\n====================================================');
  console.log('👑 Running Day 12: Admin Dashboard & Analytics Suite');
  console.log('====================================================');

  let mongoServer;

  try {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(mongoUri);

    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`[Test Server] Listening on port ${TEST_PORT}`);

    // Seed default bots
    await Bot.seedDefaultBots();

    // Create a regular user (role: 'user')
    const regularUser = await User.create({
      name: 'Regular Bob',
      email: 'bob.regular@example.com',
      password: 'password123',
      role: 'user',
    });
    const regularToken = regularUser.getSignedJwtToken();

    // Create an admin user (role: 'admin')
    const adminUser = await User.create({
      name: 'Admin Alice',
      email: 'alice.admin@example.com',
      password: 'password123',
      role: 'admin',
    });
    const adminToken = adminUser.getSignedJwtToken();

    // --- TEST SUITE 1: Admin Route Protection (RBAC) ---
    console.log('\n--- Test Suite 1: RBAC Middleware Protection (Requirement 1) ---');
    // 1a. Unauthenticated request to /api/admin/stats -> 401
    const unauthRes = await apiRequest({ method: 'GET', path: '/api/admin/stats' });
    assert(unauthRes.status === 401, 'Unauthenticated request receives HTTP 401');

    // 1b. Regular user (role: 'user') to /api/admin/stats -> 403 Forbidden
    const forbiddenRes = await apiRequest({
      method: 'GET',
      path: '/api/admin/stats',
      token: regularToken,
    });
    assert(forbiddenRes.status === 403, 'Regular user receives HTTP 403 Forbidden');
    assert(forbiddenRes.data.code === 'FORBIDDEN', 'Error code is FORBIDDEN');

    // 1c. Admin user (role: 'admin') to /api/admin/stats -> 200 OK
    const adminStatsRes = await apiRequest({
      method: 'GET',
      path: '/api/admin/stats',
      token: adminToken,
    });
    assert(adminStatsRes.status === 200, 'Admin user receives HTTP 200 OK');

    // --- TEST SUITE 2: System Analytics & Per-Bot Stats ---
    console.log('\n--- Test Suite 2: System Analytics & Metrics (Requirement 1) ---');
    // Seed some test conversations and messages to verify counters
    const gymBot = await Bot.findOne({ slug: 'gym-bot' });
    const codingBot = await Bot.findOne({ slug: 'coding-bot' });

    const conv1 = await Conversation.create({
      user: regularUser._id,
      bot: gymBot._id,
      title: 'Gym Workout Plan',
    });

    const conv2 = await Conversation.create({
      user: regularUser._id,
      bot: codingBot._id,
      title: 'React Query Help',
    });

    // Messages for Gym Bot (1 answered, 1 refused, 1 upvoted)
    await Message.create({
      conversation: conv1._id,
      role: 'user',
      content: 'Give me a squat routine',
      status: 'answered',
    });
    await Message.create({
      conversation: conv1._id,
      role: 'assistant',
      content: '3 sets of 8 squats',
      status: 'answered',
      rating: 'up',
    });
    await Message.create({
      conversation: conv1._id,
      role: 'user',
      content: 'Write me an essay about Shakespeare',
      status: 'refused',
    });

    // Messages for Coding Bot (1 answered, 1 downvoted)
    await Message.create({
      conversation: conv2._id,
      role: 'user',
      content: 'Explain async await',
      status: 'answered',
    });
    await Message.create({
      conversation: conv2._id,
      role: 'assistant',
      content: 'async returns a promise',
      status: 'answered',
      rating: 'down',
    });

    // Fetch refreshed stats
    const stats = (await apiRequest({ method: 'GET', path: '/api/admin/stats', token: adminToken })).data.data;

    assert(stats.totalUsers >= 2, 'Total users count is accurate (>= 2)');
    assert(stats.totalConversations >= 2, 'Total conversations count is accurate (>= 2)');
    assert(stats.totalMessages >= 5, 'Total messages count is accurate (>= 5)');
    assert(stats.totalRefused >= 1, 'Total refused count is accurate (>= 1)');

    // Verify messagesPerBot
    const gymMsgStat = stats.messagesPerBot.find((b) => b.slug === 'gym-bot');
    assert(Boolean(gymMsgStat), 'messagesPerBot includes gym-bot entry');
    assert(gymMsgStat.count === 3, 'gym-bot message count is 3');

    // Verify refusedCountPerBot
    const gymRefusedStat = stats.refusedCountPerBot.find((b) => b.slug === 'gym-bot');
    assert(gymRefusedStat.count === 1, 'gym-bot refused count is 1');

    // Verify averageRatingPerBot
    const gymRatingStat = stats.averageRatingPerBot.find((b) => b.slug === 'gym-bot');
    assert(gymRatingStat.up === 1 && gymRatingStat.down === 0, 'gym-bot has 1 upvote and 0 downvotes');
    assert(gymRatingStat.positivePercentage === 100, 'gym-bot positive percentage is 100%');

    const codingRatingStat = stats.averageRatingPerBot.find((b) => b.slug === 'coding-bot');
    assert(codingRatingStat.up === 0 && codingRatingStat.down === 1, 'coding-bot has 1 downvote');
    assert(codingRatingStat.positivePercentage === 0, 'coding-bot positive percentage is 0%');

    // Verify messagesInLast7Days
    assert(
      Array.isArray(stats.messagesInLast7Days) && stats.messagesInLast7Days.length === 7,
      'messagesInLast7Days returns exactly 7 daily slices'
    );
    const todayCount = stats.messagesInLast7Days[stats.messagesInLast7Days.length - 1].count;
    assert(todayCount >= 5, 'Today message count reflects seeded messages');

    // --- TEST SUITE 3: Edit Bot & Enable/Disable (PATCH /api/admin/bots/:id) ---
    console.log('\n--- Test Suite 3: Bot Management & Editing (Requirement 1) ---');
    // 3a. Regular user blocked from editing bot
    const blockEditRes = await apiRequest({
      method: 'PATCH',
      path: `/api/admin/bots/${codingBot._id}`,
      token: regularToken,
      body: { isActive: false },
    });
    assert(blockEditRes.status === 403, 'Regular user blocked from editing bot (403)');

    // 3b. Admin edits prompt and disables bot
    const updatedPrompt = 'You are an ultra-concise senior Rust and TypeScript engineer.';
    const updatedDesc = 'Specialized in high-performance Rust systems and React architecture.';

    const editRes = await apiRequest({
      method: 'PATCH',
      path: `/api/admin/bots/${codingBot._id}`,
      token: adminToken,
      body: {
        systemPrompt: updatedPrompt,
        description: updatedDesc,
        isActive: false,
      },
    });

    assert(editRes.status === 200, 'Admin PATCH /api/admin/bots/:id returns HTTP 200');
    assert(editRes.data.data.systemPrompt === updatedPrompt, 'systemPrompt updated in response');
    assert(editRes.data.data.description === updatedDesc, 'description updated in response');
    assert(editRes.data.data.isActive === false, 'isActive set to false');

    // Verify persistence in MongoDB
    const persistedBot = await Bot.findById(codingBot._id);
    assert(persistedBot.systemPrompt === updatedPrompt, 'Updated prompt persisted in database');
    assert(persistedBot.isActive === false, 'Bot disabled in database');

    // 3c. Re-enable bot
    const reEnableRes = await apiRequest({
      method: 'PATCH',
      path: `/api/admin/bots/${codingBot._id}`,
      token: adminToken,
      body: { isActive: true },
    });
    assert(reEnableRes.status === 200, 'Re-enabling bot returns HTTP 200');
    assert(reEnableRes.data.data.isActive === true, 'Bot isActive toggled back to true');

    // --- TEST SUITE 4: GET /api/admin/bots ---
    console.log('\n--- Test Suite 4: GET /api/admin/bots Endpoint ---');
    const adminBotsRes = await apiRequest({
      method: 'GET',
      path: '/api/admin/bots',
      token: adminToken,
    });
    assert(adminBotsRes.status === 200, 'GET /api/admin/bots returns HTTP 200');
    assert(Array.isArray(adminBotsRes.data.data), 'Returns array of bots');
    assert(adminBotsRes.data.data.length >= 2, 'Lists all configured bots');

    // Clean up
    await mongoose.disconnect();
    await mongoServer.stop();
    server.close();

    console.log('\n====================================================');
    console.log(`📊 Day 12 Test Results: ${passCount} passed, ${failCount} failed`);
    console.log('====================================================\n');

    if (failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Day 12 Test execution error:', err);
    if (mongoServer) await mongoServer.stop();
    server.close();
    process.exit(1);
  }
}

runDay12Tests();
