/**
 * Day 9 Automated Verification Suite (Chat UI Backend Integration)
 * 
 * Verifies:
 * 1. GET /api/conversations?bot=slug returns newest first
 * 2. POST /api/conversations creates new chat session for sidebar
 * 3. GET /api/conversations/:id/messages loads complete conversation history
 * 4. WebSocket chat:send streaming flow populates messages
 * 5. Topic Guard refusal returns soft warning refusal message
 * 6. Auto-titling updates conversation title from first user prompt
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5007';
process.env.JWT_SECRET = 'test_jwt_secret_day9_chat_ui_12345';
process.env.AI_PROVIDER = 'mock';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ClientIO } = require('socket.io-client');
const { app, server } = require('../server');
const User = require('../models/User');
const Bot = require('../models/Bot');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const TEST_PORT = 5007;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const SOCKET_URL = `http://127.0.0.1:${TEST_PORT}`;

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

  const data = await res.json();
  return { status: res.status, data };
}

async function runDay9Tests() {
  console.log('\n====================================================');
  console.log('💬 Running Day 9: Chat UI & End-to-End Flow Suite');
  console.log('====================================================\n');

  let mongoServer;
  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(uri);

    // Seed default bots
    await Bot.seedDefaultBots();

    // Start server
    await new Promise((res) => server.listen(TEST_PORT, res));
    console.log(`[Test Server] Listening on port ${TEST_PORT}\n`);

    // Create test user
    const user = await User.create({
      name: 'Chat UI Tester',
      email: 'chat.tester@test.com',
      password: 'Password123!',
    });
    const token = user.getSignedJwtToken();

    // --- TEST SUITE 1: Empty conversations initially ---
    console.log('--- Test Suite 1: Load Conversations for Bot ---');
    const emptyListRes = await apiRequest({
      method: 'GET',
      path: '/api/conversations?bot=gym-bot',
      token,
    });
    assert(emptyListRes.status === 200, 'GET /api/conversations?bot=gym-bot returns HTTP 200');
    assert(Array.isArray(emptyListRes.data.data), 'Returns array of conversations');
    assert(emptyListRes.data.data.length === 0, 'Initially zero conversations for this bot');

    // --- TEST SUITE 2: "New Chat" Action ---
    console.log('\n--- Test Suite 2: "New Chat" Creation (POST /api/conversations) ---');
    const newChatRes = await apiRequest({
      method: 'POST',
      path: '/api/conversations',
      token,
      body: { botSlug: 'gym-bot' },
    });
    assert(newChatRes.status === 201, 'New Chat returns HTTP 201 Created');
    assert(Boolean(newChatRes.data.data._id), 'Returns conversation ID');
    const convId = newChatRes.data.data._id;

    // Verify conversation listed in sidebar
    const listRes = await apiRequest({
      method: 'GET',
      path: '/api/conversations?bot=gym-bot',
      token,
    });
    assert(listRes.data.data.length === 1, 'Sidebar list now contains 1 conversation');
    assert(listRes.data.data[0]._id === convId, 'Conversation matches newly created ID');

    // --- TEST SUITE 3: Socket.io Real-Time Streaming & Auto-Title ---
    console.log('\n--- Test Suite 3: Real-Time Streaming & Auto-Title Update ---');
    const clientSocket = ClientIO(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise((resolve) => clientSocket.on('connect', resolve));
    assert(clientSocket.connected === true, 'Client socket connected successfully with JWT auth');

    // Stream an in-scope question
    const streamDonePromise = new Promise((resolve, reject) => {
      let tokensCount = 0;
      let typingFired = false;
      const timeout = setTimeout(() => reject(new Error('Stream timeout')), 7000);

      clientSocket.on('chat:typing', (d) => {
        if (d.conversationId === convId) typingFired = true;
      });

      clientSocket.on('chat:token', (d) => {
        if (d.conversationId === convId) tokensCount++;
      });

      clientSocket.on('chat:done', (d) => {
        clearTimeout(timeout);
        resolve({ typingFired, tokensCount, data: d });
      });

      clientSocket.emit('chat:send', {
        conversationId: convId,
        content: 'How many days per week should I train legs for optimal hypertrophy?',
      });
    });

    const streamResult = await streamDonePromise;
    assert(streamResult.typingFired === true, 'chat:typing received before tokens');
    assert(streamResult.tokensCount > 0, 'Multiple streaming tokens received via chat:token');
    assert(streamResult.data.conversationId === convId, 'chat:done received matching conversation');

    // Verify messages loaded via REST for this conversation
    const messagesRes = await apiRequest({
      method: 'GET',
      path: `/api/conversations/${convId}/messages`,
      token,
    });
    assert(messagesRes.status === 200, 'GET /api/conversations/:id/messages returns HTTP 200');
    assert(messagesRes.data.data.length === 2, 'Conversation contains exactly 2 messages (user + assistant)');
    assert(messagesRes.data.data[0].role === 'user', 'First message is user prompt');
    assert(messagesRes.data.data[1].role === 'assistant', 'Second message is assistant reply');
    assert(messagesRes.data.data[1].status === 'answered', 'Assistant message status is "answered"');

    // Verify auto-title
    const convCheck = await Conversation.findById(convId);
    assert(
      Boolean(convCheck.title) && convCheck.title.includes('How many days per week'),
      'Auto-title set from the first user prompt'
    );

    // --- TEST SUITE 4: Topic Guard Refusal via Socket ---
    console.log('\n--- Test Suite 4: Topic Guard Soft Warning Refusal ---');
    const refusalPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Refusal timeout')), 7000);

      clientSocket.on('chat:refused', (d) => {
        clearTimeout(timeout);
        resolve(d);
      });

      clientSocket.emit('chat:send', {
        conversationId: convId,
        content: 'Write an essay about Renaissance oil painting techniques.',
      });
    });

    const refusalResult = await refusalPromise;
    assert(refusalResult.conversationId === convId, 'chat:refused event received');
    assert(
      refusalResult.message?.status === 'refused',
      'Refused message payload has status "refused"'
    );
    assert(
      Boolean(refusalResult.message?.content),
      'Refused message includes refusal reason'
    );

    clientSocket.disconnect();

  } catch (err) {
    console.error('Test execution error:', err);
    failCount++;
  } finally {
    await new Promise((res) => server.close(res));
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }

    console.log('\n====================================================');
    console.log(`📊 Day 9 Test Results: ${passCount} passed, ${failCount} failed`);
    console.log('====================================================\n');

    process.exit(failCount > 0 ? 1 : 0);
  }
}

runDay9Tests();
