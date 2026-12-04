/**
 * Day 8 Automated Real-Time Test Suite (Section 4.6)
 * 
 * Verifies:
 * 1. Handshake authentication (reject missing / invalid tokens, accept valid)
 * 2. In-scope message token streaming (chat:typing, chat:token, chat:done)
 * 3. Topic guard refusal via WebSockets (chat:refused)
 * 4. Strict ownership check (User B cannot send to User A's conversation)
 * 5. Input length cap (chat:error for > MAX_INPUT_CHARS)
 * 6. Per-socket rate limiting (chat:error RATE_LIMIT_EXCEEDED on > 10 msg/min)
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5006';
process.env.JWT_SECRET = 'test_jwt_secret_day8_realtime_12345';
process.env.AI_PROVIDER = 'mock';
process.env.MAX_INPUT_CHARS = '500';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ClientIO } = require('socket.io-client');
const { app, server } = require('../server');
const User = require('../models/User');
const Bot = require('../models/Bot');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const TEST_PORT = 5006;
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

function connectClientSocket(token = null) {
  return new Promise((resolve) => {
    const socket = ClientIO(SOCKET_URL, {
      auth: token ? { token } : {},
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });

    socket.on('connect', () => {
      resolve({ socket, error: null });
    });

    socket.on('connect_error', (err) => {
      resolve({ socket, error: err });
    });
  });
}

async function runDay8Tests() {
  console.log('\n====================================================');
  console.log('⚡ Running Day 8: Real-Time WebSockets Verification');
  console.log('====================================================\n');

  let mongoServer;
  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(uri);

    // Seed default bots
    await Bot.seedDefaultBots();
    const gymBot = await Bot.findOne({ slug: 'gym-bot' });
    const codingBot = await Bot.findOne({ slug: 'coding-bot' });

    // Start server
    await new Promise((res) => server.listen(TEST_PORT, res));
    console.log(`[Test Server] Listening on port ${TEST_PORT}\n`);

    // Create User A and User B
    const userA = await User.create({
      name: 'Alice Realtime',
      email: 'alice.realtime@test.com',
      password: 'Password123!',
    });
    const tokenA = userA.getSignedJwtToken();

    const userB = await User.create({
      name: 'Bob Realtime',
      email: 'bob.realtime@test.com',
      password: 'Password123!',
    });
    const tokenB = userB.getSignedJwtToken();

    // Create a conversation for User A
    const convA = await Conversation.create({
      user: userA._id,
      bot: gymBot._id,
      title: 'Leg Day Workout',
      lastMessageAt: new Date(),
    });

    // --- TEST SUITE 1: Handshake Authentication ---
    console.log('--- Test Suite 1: Handshake Authentication ---');

    // 1a. Unauthenticated connection (no token) -> Rejected
    const noAuthConn = await connectClientSocket(null);
    assert(
      noAuthConn.error !== null,
      'Connection without token rejected in handshake'
    );
    assert(
      noAuthConn.error?.message?.includes('Authentication error'),
      'Handshake error message identifies authentication error'
    );
    noAuthConn.socket.disconnect();

    // 1b. Connection with invalid token -> Rejected
    const badAuthConn = await connectClientSocket('invalid_bogus_token_123');
    assert(
      badAuthConn.error !== null,
      'Connection with forged/invalid token rejected in handshake'
    );
    badAuthConn.socket.disconnect();

    // 1c. Connection with valid token -> Accepted
    const validConn = await connectClientSocket(tokenA);
    assert(validConn.error === null, 'Connection with valid JWT token accepted');
    assert(validConn.socket.connected === true, 'Socket connection is established');
    const socketA = validConn.socket;

    // --- TEST SUITE 2: In-Scope Message & Token Streaming ---
    console.log('\n--- Test Suite 2: In-Scope Real-Time Token Streaming ---');
    const inScopePromise = new Promise((resolve, reject) => {
      let typingReceived = false;
      const tokensReceived = [];
      const timeout = setTimeout(
        () => reject(new Error('Timeout waiting for streaming events')),
        8000
      );

      socketA.on('chat:typing', (data) => {
        if (data.conversationId.toString() === convA._id.toString()) {
          typingReceived = data.isTyping;
        }
      });

      socketA.on('chat:token', (data) => {
        if (data.conversationId.toString() === convA._id.toString()) {
          tokensReceived.push(data.token);
        }
      });

      socketA.on('chat:done', (data) => {
        clearTimeout(timeout);
        resolve({
          typingReceived,
          tokensReceived,
          doneData: data,
        });
      });

      socketA.on('chat:error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      // Send in-scope fitness question
      socketA.emit('chat:send', {
        conversationId: convA._id.toString(),
        content: 'What is the best rep range for hypertrophy squats?',
      });
    });

    const streamResult = await inScopePromise;
    assert(streamResult.typingReceived === true, 'Received chat:typing event');
    assert(streamResult.tokensReceived.length > 0, 'Received streaming tokens via chat:token');
    assert(
      streamResult.doneData.conversationId.toString() === convA._id.toString(),
      'Received chat:done event matching conversation ID'
    );
    assert(Boolean(streamResult.doneData.messageId), 'chat:done includes saved messageId');

    // Verify stored messages in DB
    const storedUserMsg = await Message.findOne({
      conversation: convA._id,
      role: 'user',
      content: 'What is the best rep range for hypertrophy squats?',
    });
    assert(storedUserMsg !== null, 'User message stored in MongoDB with role "user"');

    const storedAssistantMsg = await Message.findById(streamResult.doneData.messageId);
    assert(storedAssistantMsg !== null, 'Assistant message saved in MongoDB');
    assert(storedAssistantMsg.status === 'answered', 'Assistant message status is "answered"');
    assert(storedAssistantMsg.content.length > 0, 'Assistant message content is populated from streamed tokens');

    // Clean up listeners on socketA for next test
    socketA.removeAllListeners('chat:typing');
    socketA.removeAllListeners('chat:token');
    socketA.removeAllListeners('chat:done');
    socketA.removeAllListeners('chat:error');

    // --- TEST SUITE 3: Topic Guard Refusal via WebSockets ---
    console.log('\n--- Test Suite 3: Topic Guard Refusal Event (chat:refused) ---');
    const outOfScopePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Timeout waiting for refused event')),
        8000
      );

      socketA.on('chat:refused', (data) => {
        clearTimeout(timeout);
        resolve(data);
      });

      socketA.on('chat:error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      // Send out-of-scope query to Gym bot (cryptocurrency)
      socketA.emit('chat:send', {
        conversationId: convA._id.toString(),
        content: 'Can you recommend high yield cryptocurrency staking pools?',
      });
    });

    const refusedData = await outOfScopePromise;
    assert(
      refusedData.conversationId.toString() === convA._id.toString(),
      'Received chat:refused event for out-of-scope message'
    );
    assert(
      Boolean(refusedData.message?.content),
      'Refusal message contains bot refusal text'
    );

    const refusedInDb = await Message.findOne({
      conversation: convA._id,
      role: 'assistant',
      status: 'refused',
    });
    assert(refusedInDb !== null, 'Refused message persisted in database with status "refused"');

    socketA.removeAllListeners('chat:refused');
    socketA.removeAllListeners('chat:error');

    // --- TEST SUITE 4: Strict Ownership Check ---
    console.log('\n--- Test Suite 4: Strict Ownership Enforcement ---');
    const validConnB = await connectClientSocket(tokenB);
    const socketB = validConnB.socket;

    const stealPromise = new Promise((resolve) => {
      socketB.on('chat:error', (err) => {
        resolve(err);
      });

      // Bob tries to send message to Alice's conversation
      socketB.emit('chat:send', {
        conversationId: convA._id.toString(),
        content: 'Bob unauthorized message to Alice conversation',
      });
    });

    const stealError = await stealPromise;
    assert(
      stealError.code === 'CONVERSATION_NOT_FOUND',
      'Non-owner sending to conversation emits chat:error with CONVERSATION_NOT_FOUND'
    );
    socketB.disconnect();

    // --- TEST SUITE 5: Message Length Cap ---
    console.log('\n--- Test Suite 5: Message Length Limit Cap ---');
    const longMsgPromise = new Promise((resolve) => {
      socketA.on('chat:error', (err) => {
        resolve(err);
      });

      // 600 characters > 500 limit
      const oversized = 'A'.repeat(600);
      socketA.emit('chat:send', {
        conversationId: convA._id.toString(),
        content: oversized,
      });
    });

    const longError = await longMsgPromise;
    assert(
      longError.code === 'MESSAGE_TOO_LONG',
      'Exceeding MAX_INPUT_CHARS emits chat:error with MESSAGE_TOO_LONG'
    );
    socketA.removeAllListeners('chat:error');

    // --- TEST SUITE 6: Per-Socket Rate Limiting (Max 10 / min) ---
    console.log('\n--- Test Suite 6: Per-Socket Rate Limiter (Max 10 messages/min) ---');
    let rateLimitHit = false;
    let rateLimitCode = '';

    socketA.on('chat:error', (err) => {
      if (err.code === 'RATE_LIMIT_EXCEEDED') {
        rateLimitHit = true;
        rateLimitCode = err.code;
      }
    });

    // Rapidly send 12 messages to trigger the 10 messages/minute limit
    for (let i = 0; i < 12; i++) {
      socketA.emit('chat:send', {
        conversationId: convA._id.toString(),
        content: `Rapid message test ${i + 1}`,
      });
    }

    // Wait 500ms for socket rate limiter to process
    await new Promise((r) => setTimeout(r, 600));

    assert(rateLimitHit === true, 'Rapid burst of messages triggers per-socket rate limiter');
    assert(rateLimitCode === 'RATE_LIMIT_EXCEEDED', 'Rate limit error code is RATE_LIMIT_EXCEEDED');

    socketA.disconnect();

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
    console.log(`📊 Day 8 Test Results: ${passCount} passed, ${failCount} failed`);
    console.log('====================================================\n');

    process.exit(failCount > 0 ? 1 : 0);
  }
}

runDay8Tests();
