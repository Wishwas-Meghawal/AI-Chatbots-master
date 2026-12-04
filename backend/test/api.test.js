/**
 * Comprehensive API Verification Test Suite for Day 1 & Day 2
 * Tests Auth, Conversations, Messages, Health Check, and AI Provider Abstraction
 */

const http = require('http');
const mongoose = require('mongoose');

// Set test environment
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.JWT_SECRET = 'test_jwt_secret_multibot_chat_platform_12345';
process.env.AI_PROVIDER = 'mock';

const TEST_PORT = 5001;
const BASE_URL = `http://localhost:${TEST_PORT}`;

let app, server, aiProvider, getAiProvider;

// Helper function to make HTTP requests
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

async function runTests() {
  console.log('====================================================');
  console.log('🚀 Running Multi-Bot AI Chat Platform Verification');
  console.log('   Testing Day 1 & Day 2 Functionality');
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

  // 1. Setup in-memory MongoDB or connect to local MongoDB
  let mongoServer;
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(uri);
    console.log('[Test Setup] In-memory MongoDB connected successfully at:', uri);
  } catch (err) {
    console.log('[Test Setup] Using fallback / configured MongoDB URI:', process.env.MONGO_URI);
    try {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/chatbot_db');
    } catch (dbErr) {
      console.warn('[Test Setup] Could not connect to local Mongo, testing with available config:', dbErr.message);
    }
  }

  // NOW require server after DB is connected
  const serverModule = require('../server');
  app = serverModule.app;
  server = serverModule.server;
  const aiProviderModule = require('../services/aiProvider');
  aiProvider = aiProviderModule.aiProvider;
  getAiProvider = aiProviderModule.getAiProvider;

  // Start HTTP server for tests
  await new Promise((res) => server.listen(TEST_PORT, res));
  console.log(`[Test Server] Listening on port ${TEST_PORT}\n`);

  try {
    // TEST 1: Health Check
    console.log('--- Test Suite 1: Health & Root Endpoints ---');
    const healthRes = await request('GET', '/api/health');
    assert(healthRes.status === 200, 'Health endpoint returns HTTP 200');
    assert(healthRes.body.status === 'healthy', 'Health status is "healthy"');
    assert(healthRes.body.aiProvider.active === 'mock', 'AI Provider is active and reports "mock"');

    // TEST 2: AI Provider Abstraction
    console.log('\n--- Test Suite 2: AI Provider Abstraction (Rule 5) ---');
    const mockAi = getAiProvider('mock');
    const aiResponse = await mockAi.generateResponse({
      prompt: 'Hello AI assistant',
      botType: 'coder',
    });
    assert(typeof aiResponse.content === 'string' && aiResponse.content.length > 0, 'aiProvider returns generated content');
    assert(aiResponse.provider === 'mock', 'aiProvider returns provider identifier "mock"');
    assert(aiResponse.usage && aiResponse.usage.totalTokens > 0, 'aiProvider returns token usage statistics');

    // TEST 3: User Registration
    console.log('\n--- Test Suite 3: User Authentication (Day 2) ---');
    const testUser = {
      name: 'Test Developer',
      email: `dev_${Date.now()}@example.com`,
      password: 'password123',
      preferences: { theme: 'dark', defaultBot: 'coder' },
    };

    const regRes = await request('POST', '/api/auth/register', testUser);
    assert(regRes.status === 201, 'POST /api/auth/register returns HTTP 201 Created');
    assert(regRes.body.success === true, 'Registration reports success = true');
    assert(typeof regRes.body.token === 'string', 'Registration returns JWT token string');
    assert(regRes.body.user.email === testUser.email.toLowerCase(), 'Registration returns correct user email');
    assert(!regRes.body.user.password, 'Password is excluded from user response');

    const authToken = regRes.body.token;

    // TEST 4: Duplicate Registration Prevention
    const dupRes = await request('POST', '/api/auth/register', testUser);
    assert(dupRes.status === 400, 'Duplicate registration is rejected with HTTP 400');

    // TEST 5: User Login
    const loginRes = await request('POST', '/api/auth/login', {
      email: testUser.email,
      password: 'password123',
    });
    assert(loginRes.status === 200, 'POST /api/auth/login returns HTTP 200 OK');
    assert(typeof loginRes.body.token === 'string', 'Login returns valid JWT token');

    // TEST 6: Invalid Login Credentials
    const badLoginRes = await request('POST', '/api/auth/login', {
      email: testUser.email,
      password: 'wrong_password',
    });
    assert(badLoginRes.status === 401, 'Login with wrong password rejected with HTTP 401');

    // TEST 7: Protected Route /api/auth/me
    const meRes = await request('GET', '/api/auth/me', null, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(meRes.status === 200, 'GET /api/auth/me returns HTTP 200 for authenticated user');
    assert(meRes.body.user.name === testUser.name, 'Profile returns matching user name');

    // TEST 8: Protected Route without Token
    const unauthRes = await request('GET', '/api/auth/me');
    assert(unauthRes.status === 401, 'GET /api/auth/me returns HTTP 401 when no token is passed');

    // TEST 9: Create Conversation Session
    console.log('\n--- Test Suite 4: Conversations & Messages (Day 2) ---');
    const convRes = await request(
      'POST',
      '/api/conversations',
      { title: 'Coding Help Session', botType: 'coder' },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(convRes.status === 201, 'POST /api/conversations returns HTTP 201 Created');
    assert(convRes.body.data.title === 'Coding Help Session', 'Conversation created with given title');
    assert(convRes.body.data.botType === 'coder', 'Conversation created with botType coder');

    const conversationId = convRes.body.data._id;

    // TEST 10: List Conversations
    const listRes = await request('GET', '/api/conversations', null, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(listRes.status === 200, 'GET /api/conversations returns HTTP 200');
    assert(Array.isArray(listRes.body.data) && listRes.body.data.length >= 1, 'List returns at least 1 conversation');

    // TEST 11: Get Conversation by ID
    const singleConvRes = await request('GET', `/api/conversations/${conversationId}`, null, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(singleConvRes.status === 200, 'GET /api/conversations/:id returns HTTP 200');
    assert(singleConvRes.body.data._id === conversationId, 'Fetched conversation ID matches requested ID');

    // TEST 12: Store Message in Conversation
    const msgRes = await request(
      'POST',
      `/api/conversations/${conversationId}/messages`,
      { content: 'How do I invert a binary tree in JavaScript?', sender: 'user' },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(msgRes.status === 201, 'POST /api/conversations/:id/messages stores user message (HTTP 201)');
    assert(msgRes.body.data.content === 'How do I invert a binary tree in JavaScript?', 'Stored message content matches');
    assert(msgRes.body.data.sender === 'user', 'Stored message sender is "user"');

    // TEST 13: Store AI response Message in Conversation
    const aiMsgRes = await request(
      'POST',
      `/api/conversations/${conversationId}/messages`,
      {
        content: 'Here is the inverted binary tree solution...',
        sender: 'ai',
        metadata: { model: 'mock-v1', tokens: 42 },
      },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(aiMsgRes.status === 201, 'POST /api/conversations/:id/messages stores AI message');
    assert(aiMsgRes.body.data.sender === 'ai', 'Stored message sender is "ai"');

    // TEST 14: Retrieve Messages in Chronological Order
    const getMsgsRes = await request(
      'GET',
      `/api/conversations/${conversationId}/messages`,
      null,
      { Authorization: `Bearer ${authToken}` }
    );
    assert(getMsgsRes.status === 200, 'GET /api/conversations/:id/messages returns HTTP 200');
    assert(getMsgsRes.body.data.length === 2, 'Conversation contains exactly 2 stored messages');
    assert(getMsgsRes.body.data[0].sender === 'user', 'First message is from user');
    assert(getMsgsRes.body.data[1].sender === 'ai', 'Second message is from AI');

    // TEST 15: Delete Conversation
    const delRes = await request('DELETE', `/api/conversations/${conversationId}`, null, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(delRes.status === 200, 'DELETE /api/conversations/:id returns HTTP 200');

    // TEST 16: Verify Conversation is Deleted
    const checkDeleted = await request('GET', `/api/conversations/${conversationId}`, null, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(checkDeleted.status === 404, 'Deleted conversation returns HTTP 404 Not Found');

  } catch (err) {
    console.error('Unexpected test exception:', err);
    failed++;
  } finally {
    // Teardown
    await new Promise((res) => server.close(res));
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }

  console.log('\n====================================================');
  console.log(`📊 Test Results: ${passed} passed, ${failed} failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
