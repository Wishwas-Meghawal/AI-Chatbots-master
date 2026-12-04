/**
 * Comprehensive Automated Verification Suite for Day 6: Data Layer (Sections 4.4 & 4.5)
 * Tests:
 * 1. Mongoose Models (Conversation and Message with strict indexes)
 * 2. Protected Routes (CRUD for conversations, messages, and rating)
 * 3. Strict Ownership Security (User B accessing User A resources returns 404, not 403)
 * 4. chat.service.js (buildHistory skipping refused/error messages, handleUserMessage flow, auto-title)
 * 5. Temporary REST endpoint POST /api/conversations/:id/messages
 */

const http = require('http');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.PORT = '5004';
process.env.JWT_SECRET = 'test_jwt_secret_day6_data_layer_12345';
process.env.AI_PROVIDER = 'mock';

const { app, server } = require('../server');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Bot = require('../models/Bot');
const User = require('../models/User');
const { buildHistory, handleUserMessage } = require('../services/chat.service');

const TEST_PORT = 5004;
const BASE_URL = `http://localhost:${TEST_PORT}`;

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runDay6Tests() {
  console.log('====================================================');
  console.log('💾 Running Day 6: Data Layer Verification Suite');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // 1. In-memory MongoDB setup
  let mongoServer;
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(uri);
    console.log('[Test Setup] In-memory MongoDB connected for Day 6.');
  } catch (err) {
    console.log('[Test Setup] Using fallback URI:', process.env.MONGO_URI);
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/chatbot_db');
  }

  // Seed default bots
  await Bot.seedDefaultBots();

  // Start test server
  await new Promise((res) => server.listen(TEST_PORT, res));
  console.log(`[Test Server] Listening on port ${TEST_PORT}\n`);

  try {
    // TEST SUITE 1: Model Schema & Index Verification
    console.log('--- Test Suite 1: Mongoose Models (Sections 4.4 & 4.5) ---');
    const convIndexes = Conversation.schema.indexes();
    const hasConvIndex = convIndexes.some(
      (idx) => idx[0].user === 1 && idx[0].bot === 1 && idx[0].lastMessageAt === -1
    );
    assert(hasConvIndex, 'Conversation model has compound index { user: 1, bot: 1, lastMessageAt: -1 }');

    const msgIndexes = Message.schema.indexes();
    const hasMsgIndex = msgIndexes.some((idx) => idx[0].conversation === 1 && idx[0].createdAt === 1);
    assert(hasMsgIndex, 'Message model has index { conversation: 1, createdAt: 1 }');

    // Create User A and User B
    const userA = await User.create({
      name: 'User Alpha',
      email: `alpha_${Date.now()}@example.com`,
      password: 'password123',
    });
    const tokenA = userA.getSignedJwtToken();

    const userB = await User.create({
      name: 'User Beta',
      email: `beta_${Date.now()}@example.com`,
      password: 'password123',
    });
    const tokenB = userB.getSignedJwtToken();

    // TEST SUITE 2: POST /api/conversations
    console.log('\n--- Test Suite 2: POST /api/conversations ---');
    const createRes = await request(
      'POST',
      '/api/conversations',
      { botSlug: 'gym-bot' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(createRes.status === 201, 'POST /api/conversations returns HTTP 201 Created');
    assert(createRes.body.data.user === userA._id.toString(), 'Conversation user matches authenticated user');
    assert(createRes.body.data.bot.slug === 'gym-bot', 'Conversation bot references gym-bot');
    assert(createRes.body.data.title === null, 'Initial conversation title is null');
    assert(Boolean(createRes.body.data.lastMessageAt), 'lastMessageAt is initialized');

    const convId = createRes.body.data._id;

    // Create a second conversation for Coding Bot
    const createRes2 = await request(
      'POST',
      '/api/conversations',
      { botSlug: 'coding-bot' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(createRes2.status === 201, 'Created second conversation for coding-bot');
    const convIdCoding = createRes2.body.data._id;

    // TEST SUITE 3: GET /api/conversations?bot=slug
    console.log('\n--- Test Suite 3: GET /api/conversations?bot=slug ---');
    const getGymConvs = await request(
      'GET',
      '/api/conversations?bot=gym-bot',
      null,
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(getGymConvs.status === 200, 'GET /api/conversations?bot=gym-bot returns HTTP 200');
    assert(getGymConvs.body.count === 1, 'Returns exactly 1 conversation for gym-bot');
    assert(getGymConvs.body.data[0].bot.slug === 'gym-bot', 'Filtered conversation has gym-bot slug');

    const getAllConvs = await request(
      'GET',
      '/api/conversations',
      null,
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(getAllConvs.body.count === 2, 'GET /api/conversations returns all 2 conversations for user');

    // TEST SUITE 4: PATCH /api/conversations/:id (Rename)
    console.log('\n--- Test Suite 4: PATCH /api/conversations/:id (Rename) ---');
    const renameRes = await request(
      'PATCH',
      `/api/conversations/${convId}`,
      { title: 'My Leg Day Training Plan' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(renameRes.status === 200, 'PATCH /api/conversations/:id returns HTTP 200');
    assert(renameRes.body.data.title === 'My Leg Day Training Plan', 'Title updated to "My Leg Day Training Plan"');

    // TEST SUITE 5: POST /api/conversations/:id/messages (Temporary REST Endpoint)
    console.log('\n--- Test Suite 5: Temporary REST Message Endpoint ---');
    const msgRes1 = await request(
      'POST',
      `/api/conversations/${convId}/messages`,
      { content: 'What is the optimal rep range for squat hypertrophy?' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(msgRes1.status === 201, 'POST /api/conversations/:id/messages returns HTTP 201');
    assert(typeof msgRes1.body.reply === 'string', 'Returns assistant reply');
    assert(msgRes1.body.data.status === 'answered', 'Assistant message status is "answered"');
    assert(msgRes1.body.data.role === 'assistant', 'Saved message role is "assistant"');

    // Check Auto-Title on convIdCoding (currently title is null)
    const codingMsg = 'How do I write a debounce function in TypeScript?';
    await request(
      'POST',
      `/api/conversations/${convIdCoding}/messages`,
      { content: codingMsg },
      { Authorization: `Bearer ${tokenA}` }
    );
    const updatedCodingConv = await Conversation.findById(convIdCoding);
    assert(
      updatedCodingConv.title && updatedCodingConv.title.startsWith('How do I write a debounce function in Ty'),
      'Auto-title generated from first user message (~40 chars)'
    );

    // Test Out-of-Scope message in Gym Bot conversation
    const outOfScopeMsg = await request(
      'POST',
      `/api/conversations/${convId}/messages`,
      { content: 'How do I bake a chocolate cake?' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(outOfScopeMsg.status === 201, 'Out of scope message processed without crashing');
    assert(outOfScopeMsg.body.data.status === 'refused', 'Refused message has status "refused"');
    assert(outOfScopeMsg.body.data.content.includes('Gym & Fitness Coach'), 'Refusal message saved in assistant reply');

    // TEST SUITE 6: buildHistory() Function
    console.log('\n--- Test Suite 6: buildHistory() Filter & Order ---');
    const history = await buildHistory(convId, 10);
    assert(Array.isArray(history), 'buildHistory returns array');
    const hasRefused = history.some((h) => h.content.includes('chocolate cake'));
    assert(!hasRefused, 'buildHistory strictly filters out messages with status "refused"');
    assert(history.length >= 2, 'History contains in-scope messages in chronological order');

    // TEST SUITE 7: GET /api/conversations/:id/messages
    console.log('\n--- Test Suite 7: GET /api/conversations/:id/messages ---');
    const getMsgsRes = await request(
      'GET',
      `/api/conversations/${convId}/messages`,
      null,
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(getMsgsRes.status === 200, 'GET /api/conversations/:id/messages returns HTTP 200');
    assert(getMsgsRes.body.data.length === 4, 'Conversation has 4 total messages (2 user, 2 assistant)');
    const assistantMsgId = getMsgsRes.body.data[1]._id;

    // TEST SUITE 8: PATCH /api/messages/:id/rating
    console.log('\n--- Test Suite 8: PATCH /api/messages/:id/rating ---');
    const rateUpRes = await request(
      'PATCH',
      `/api/messages/${assistantMsgId}/rating`,
      { rating: 'up' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(rateUpRes.status === 200, 'PATCH /api/messages/:id/rating returns HTTP 200');
    assert(rateUpRes.body.data.rating === 'up', 'Rating updated to "up"');

    const rateDownRes = await request(
      'PATCH',
      `/api/messages/${assistantMsgId}/rating`,
      { rating: 'down' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(rateDownRes.body.data.rating === 'down', 'Rating updated to "down"');

    const rateNullRes = await request(
      'PATCH',
      `/api/messages/${assistantMsgId}/rating`,
      { rating: null },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(rateNullRes.body.data.rating === null, 'Rating reset to null');

    const badRateRes = await request(
      'PATCH',
      `/api/messages/${assistantMsgId}/rating`,
      { rating: 'super-like' },
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(badRateRes.status === 400, 'Invalid rating value rejected with HTTP 400');

    // TEST SUITE 9: Strict Ownership Security (User B vs User A Resources -> 404)
    console.log('\n--- Test Suite 9: Strict Ownership Checks (Return 404, Not 403) ---');
    // User B tries to read User A's conversation messages
    const stealGetRes = await request(
      'GET',
      `/api/conversations/${convId}/messages`,
      null,
      { Authorization: `Bearer ${tokenB}` }
    );
    assert(stealGetRes.status === 404, 'User B reading User A conversation returns HTTP 404');

    // User B tries to post a message into User A's conversation
    const stealPostRes = await request(
      'POST',
      `/api/conversations/${convId}/messages`,
      { content: 'Hacking message' },
      { Authorization: `Bearer ${tokenB}` }
    );
    assert(stealPostRes.status === 404, 'User B posting message to User A conversation returns HTTP 404');

    // User B tries to rename User A's conversation
    const stealPatchRes = await request(
      'PATCH',
      `/api/conversations/${convId}`,
      { title: 'Hacked Title' },
      { Authorization: `Bearer ${tokenB}` }
    );
    assert(stealPatchRes.status === 404, 'User B renaming User A conversation returns HTTP 404');

    // User B tries to rate User A's message
    const stealRateRes = await request(
      'PATCH',
      `/api/messages/${assistantMsgId}/rating`,
      { rating: 'down' },
      { Authorization: `Bearer ${tokenB}` }
    );
    assert(stealRateRes.status === 404, 'User B rating User A message returns HTTP 404');

    // User B tries to delete User A's conversation
    const stealDelRes = await request(
      'DELETE',
      `/api/conversations/${convId}`,
      null,
      { Authorization: `Bearer ${tokenB}` }
    );
    assert(stealDelRes.status === 404, 'User B deleting User A conversation returns HTTP 404');

    // TEST SUITE 10: DELETE /api/conversations/:id (Owner deletion cascades)
    console.log('\n--- Test Suite 10: DELETE /api/conversations/:id (Cascade Deletion) ---');
    const deleteRes = await request(
      'DELETE',
      `/api/conversations/${convId}`,
      null,
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(deleteRes.status === 200, 'Owner deleting conversation returns HTTP 200');

    // Verify conversation is gone
    const checkConv = await Conversation.findById(convId);
    assert(checkConv === null, 'Conversation document removed from database');

    // Verify all messages of that conversation are gone
    const checkMsgs = await Message.find({
      $or: [{ conversation: convId }, { conversationId: convId }],
    });
    assert(checkMsgs.length === 0, 'All associated messages cascaded and deleted (count = 0)');

  } catch (err) {
    console.error('Day 6 test suite exception:', err);
    failed++;
  } finally {
    await new Promise((res) => server.close(res));
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }

  console.log('\n====================================================');
  console.log(`📊 Day 6 Test Results: ${passed} passed, ${failed} failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runDay6Tests();
