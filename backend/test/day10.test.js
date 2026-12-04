/**
 * Day 10 Verification Suite
 * 
 * Verifies:
 * 1. Conversation renaming (PATCH /api/conversations/:id)
 * 2. Conversation deletion (DELETE /api/conversations/:id with cascade)
 * 3. Thumbs up/down rating (PATCH /api/messages/:id/rating) & persistence across reload
 * 4. Stop generating (chat:stop socket event aborts stream)
 * 5. Theme preferences persistence (PATCH /api/auth/preferences)
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5008';
process.env.JWT_SECRET = 'test_jwt_secret_day10_advanced_12345';
process.env.AI_PROVIDER = 'mock';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ClientIO } = require('socket.io-client');
const { app, server } = require('../server');
const User = require('../models/User');
const Bot = require('../models/Bot');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const TEST_PORT = 5008;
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

async function runDay10Tests() {
  console.log('\n====================================================');
  console.log('🌟 Running Day 10: Advanced UX & Interaction Suite');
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

    // Start server
    await new Promise((res) => server.listen(TEST_PORT, res));
    console.log(`[Test Server] Listening on port ${TEST_PORT}\n`);

    // Create User
    const user = await User.create({
      name: 'Day10 User',
      email: 'day10@test.com',
      password: 'Password123!',
      preferences: { theme: 'dark' },
    });
    const token = user.getSignedJwtToken();

    // Create a conversation
    const conv = await Conversation.create({
      user: user._id,
      bot: gymBot._id,
      title: 'Initial Workout Title',
      lastMessageAt: new Date(),
    });

    // Create sample messages
    const userMsg = await Message.create({
      conversation: conv._id,
      role: 'user',
      content: 'Can you give me a shoulder press progression?',
      status: 'answered',
      createdAt: new Date(),
    });

    const assistantMsg = await Message.create({
      conversation: conv._id,
      role: 'assistant',
      content: 'Here is your shoulder press progression: Start with dumbbell seated press...',
      status: 'answered',
      createdAt: new Date(),
    });

    // --- TEST SUITE 1: Rename Conversation ---
    console.log('--- Test Suite 1: Rename Conversation (Requirement 1) ---');
    const renameRes = await apiRequest({
      method: 'PATCH',
      path: `/api/conversations/${conv._id}`,
      token,
      body: { title: 'Overhead Press Strength Protocol' },
    });
    assert(renameRes.status === 200, 'PATCH /api/conversations/:id returns HTTP 200');
    assert(
      renameRes.data.data.title === 'Overhead Press Strength Protocol',
      'Conversation title updated in response data'
    );

    const recheckConv = await Conversation.findById(conv._id);
    assert(
      recheckConv.title === 'Overhead Press Strength Protocol',
      'Renamed title persisted in MongoDB database'
    );

    // --- TEST SUITE 2: Thumbs Up / Down Rating & Reload Persistence ---
    console.log('\n--- Test Suite 2: Thumbs Up/Down Rating (Requirement 2) ---');
    // 2a. Thumbs Up
    const rateUpRes = await apiRequest({
      method: 'PATCH',
      path: `/api/messages/${assistantMsg._id}/rating`,
      token,
      body: { rating: 'up' },
    });
    assert(rateUpRes.status === 200, 'Rating "up" returns HTTP 200');
    assert(rateUpRes.data.data.rating === 'up', 'Message rating saved as "up"');

    // 2b. Thumbs Down
    const rateDownRes = await apiRequest({
      method: 'PATCH',
      path: `/api/messages/${assistantMsg._id}/rating`,
      token,
      body: { rating: 'down' },
    });
    assert(rateDownRes.status === 200, 'Rating "down" returns HTTP 200');
    assert(rateDownRes.data.data.rating === 'down', 'Message rating saved as "down"');

    // 2c. Reload messages via GET and verify persistence after reload
    const reloadMsgsRes = await apiRequest({
      method: 'GET',
      path: `/api/conversations/${conv._id}/messages`,
      token,
    });
    assert(reloadMsgsRes.status === 200, 'GET /api/conversations/:id/messages returns HTTP 200');
    const reloadedAssistant = reloadMsgsRes.data.data.find(
      (m) => m._id === assistantMsg._id.toString()
    );
    assert(
      reloadedAssistant && reloadedAssistant.rating === 'down',
      'Message rating "down" is preserved and returned after conversation reload'
    );

    // 2d. Reset rating to null
    const rateResetRes = await apiRequest({
      method: 'PATCH',
      path: `/api/messages/${assistantMsg._id}/rating`,
      token,
      body: { rating: null },
    });
    assert(rateResetRes.data.data.rating === null, 'Rating can be toggled back to null');

    // --- TEST SUITE 3: Theme Preferences Persistence ---
    console.log('\n--- Test Suite 3: Theme Preferences Persistence (Requirement 3) ---');
    const themeRes = await apiRequest({
      method: 'PATCH',
      path: '/api/auth/preferences',
      token,
      body: { theme: 'light' },
    });
    assert(themeRes.status === 200, 'PATCH /api/auth/preferences returns HTTP 200');
    assert(themeRes.data.preferences?.theme === 'light', 'Theme updated to "light" in response');

    // Verify GET /api/auth/me reflects the new preference
    const meRes = await apiRequest({
      method: 'GET',
      path: '/api/auth/me',
      token,
    });
    assert(meRes.data.user?.preferences?.theme === 'light', 'GET /api/auth/me reflects persisted "light" theme');

    // --- TEST SUITE 4: "Stop Generating" (chat:stop) Socket Event ---
    console.log('\n--- Test Suite 4: "Stop Generating" Socket Event (Requirement 4) ---');
    const clientSocket = ClientIO(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise((resolve) => clientSocket.on('connect', resolve));
    assert(clientSocket.connected === true, 'Socket connected with JWT auth');

    // Test aborting generation mid-stream
    const stopStreamPromise = new Promise((resolve, reject) => {
      let tokensReceivedBeforeStop = 0;
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for stop test')), 6000);

      clientSocket.on('chat:token', () => {
        tokensReceivedBeforeStop++;
        // As soon as the first token arrives, immediately emit chat:stop!
        if (tokensReceivedBeforeStop === 1) {
          clientSocket.emit('chat:stop', { conversationId: conv._id.toString() });
        }
      });

      clientSocket.on('chat:done', (doneData) => {
        clearTimeout(timeout);
        resolve({ tokensReceivedBeforeStop, doneData });
      });

      clientSocket.on('chat:error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      // Send a prompt containing recognized gym keywords
      clientSocket.emit('chat:send', {
        conversationId: conv._id.toString(),
        content: 'Can you give me a progressive squat workout program for building leg muscle?',
      });
    });

    const stopResult = await stopStreamPromise;
    assert(
      stopResult.tokensReceivedBeforeStop >= 1,
      'Tokens began streaming before stop event was issued'
    );
    assert(
      Boolean(stopResult.doneData?.messageId),
      'chat:done emitted upon stopping stream, saving partial message'
    );

    clientSocket.disconnect();

    // --- TEST SUITE 5: Delete Conversation & Cascade ---
    console.log('\n--- Test Suite 5: Delete Conversation & Cascade (Requirement 1) ---');
    const deleteRes = await apiRequest({
      method: 'DELETE',
      path: `/api/conversations/${conv._id}`,
      token,
    });
    assert(deleteRes.status === 200, 'DELETE /api/conversations/:id returns HTTP 200');

    // Confirm conversation is gone
    const convCheck = await Conversation.findById(conv._id);
    assert(convCheck === null, 'Conversation document removed from database');

    // Confirm all messages deleted
    const msgsCheck = await Message.find({ conversation: conv._id });
    assert(msgsCheck.length === 0, 'All messages associated with conversation cascaded and deleted (count = 0)');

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
    console.log(`📊 Day 10 Test Results: ${passCount} passed, ${failCount} failed`);
    console.log('====================================================\n');

    process.exit(failCount > 0 ? 1 : 0);
  }
}

runDay10Tests();
