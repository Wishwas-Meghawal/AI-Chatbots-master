/**
 * Automated Verification Test Suite for Day 3: AI Integration (Basic Chatbot)
 */

const http = require('http');
const mongoose = require('mongoose');

// Set test environment
process.env.NODE_ENV = 'test';
process.env.PORT = '5002';
process.env.JWT_SECRET = 'test_jwt_secret_day3_ai_integration_12345';
process.env.AI_PROVIDER = 'mock';

const { app, server } = require('../server');
const { getAiProvider, getProviderStatus } = require('../services/aiProvider');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const TEST_PORT = 5002;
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

async function runDay3Tests() {
  console.log('====================================================');
  console.log('🤖 Running Day 3: AI Integration Verification Suite');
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
    console.log('[Test Setup] In-memory MongoDB connected for Day 3 tests.');
  } catch (err) {
    console.log('[Test Setup] Using fallback URI:', process.env.MONGO_URI);
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/chatbot_db');
  }

  // Start server on dedicated test port
  await new Promise((res) => server.listen(TEST_PORT, res));
  console.log(`[Test Server] Listening on port ${TEST_PORT}\n`);

  try {
    // TEST 1: Check Providers Metadata Endpoint
    console.log('--- Test 1: Providers Metadata Endpoint ---');
    const provRes = await request('GET', '/api/chat/providers');
    assert(provRes.status === 200, 'GET /api/chat/providers returns HTTP 200');
    assert(provRes.body.data.activeProvider === 'mock', 'Active provider is "mock"');
    assert(Array.isArray(provRes.body.data.providers), 'Returns array of supported providers');
    assert(
      provRes.body.data.supportedPersonas.includes('assistant') &&
      provRes.body.data.supportedPersonas.includes('coder') &&
      provRes.body.data.supportedPersonas.includes('creative') &&
      provRes.body.data.supportedPersonas.includes('tutor'),
      'Lists all multi-bot personas (assistant, coder, creative, tutor)'
    );

    // TEST 2: Send General Query to AI Chat Endpoint (POST /api/chat)
    console.log('\n--- Test 2: Basic User Query & AI Response ---');
    const chatRes = await request('POST', '/api/chat', {
      message: 'Hello, what can you do?',
      botType: 'assistant',
    });
    assert(chatRes.status === 200, 'POST /api/chat returns HTTP 200 OK');
    assert(chatRes.body.success === true, 'Response reports success: true');
    assert(typeof chatRes.body.data.response === 'string', 'AI returns string response');
    assert(chatRes.body.data.botType === 'assistant', 'Response botType is assistant');
    assert(chatRes.body.data.provider === 'mock', 'Response provider is mock');
    assert(chatRes.body.data.usage.totalTokens > 0, 'Response includes token usage statistics');

    // TEST 3: Coding Persona Query
    console.log('\n--- Test 3: Coder Persona Specialized Response ---');
    const coderRes = await request('POST', '/api/chat', {
      message: 'Write a debounce function in JavaScript',
      botType: 'coder',
    });
    assert(coderRes.status === 200, 'Coder query returns HTTP 200');
    assert(coderRes.body.data.botType === 'coder', 'Bot persona correctly mapped to coder');
    assert(coderRes.body.data.response.includes('```'), 'Coder response contains formatted markdown code block');

    // TEST 4: Creative Persona Query
    console.log('\n--- Test 4: Creative Persona Response ---');
    const creativeRes = await request('POST', '/api/chat', {
      message: 'A city powered by neon stars',
      botType: 'creative',
    });
    assert(creativeRes.status === 200, 'Creative query returns HTTP 200');
    assert(creativeRes.body.data.botType === 'creative', 'Bot persona correctly mapped to creative');
    assert(creativeRes.body.data.response.length > 50, 'Creative response has rich detailed output');

    // TEST 5: Academic Tutor Persona Query
    console.log('\n--- Test 5: Tutor Persona Response ---');
    const tutorRes = await request('POST', '/api/chat', {
      message: 'Explain photosynthesis simply',
      botType: 'tutor',
    });
    assert(tutorRes.status === 200, 'Tutor query returns HTTP 200');
    assert(tutorRes.body.data.botType === 'tutor', 'Bot persona correctly mapped to tutor');
    assert(tutorRes.body.data.response.includes('Concept'), 'Tutor response includes structured step-by-step breakdown');

    // TEST 6: Validation Error on Empty Query
    console.log('\n--- Test 6: Input Validation ---');
    const emptyRes = await request('POST', '/api/chat', { message: '   ' });
    assert(emptyRes.status === 400, 'Empty message is rejected with HTTP 400');
    assert(emptyRes.body.success === false, 'Error response reports success: false');

    // TEST 7: Query Associated with MongoDB Conversation Session
    console.log('\n--- Test 7: Conversation Context & History Persistence ---');
    // Create test user and token
    const testUser = await User.create({
      name: 'AI Explorer',
      email: `explorer_${Date.now()}@example.com`,
      password: 'password123',
    });
    const authToken = testUser.getSignedJwtToken();

    // Create conversation
    const conv = await Conversation.create({
      userId: testUser._id,
      title: 'Fullstack AI Session',
      botType: 'coder',
    });

    // Send query through /api/chat with conversationId
    const linkedChatRes = await request(
      'POST',
      '/api/chat',
      {
        message: 'How do I connect Express to MongoDB?',
        conversationId: conv._id.toString(),
      },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(linkedChatRes.status === 200, 'Query with conversationId returns HTTP 200');
    assert(linkedChatRes.body.data.conversationId === conv._id.toString(), 'Response returns matching conversationId');
    assert(Boolean(linkedChatRes.body.data.messageId), 'Response returns stored messageId');

    // Verify messages persisted in MongoDB
    const storedMessages = await Message.find({ conversationId: conv._id }).sort({ createdAt: 1 });
    assert(storedMessages.length === 2, 'Both user query and AI response are persisted in MongoDB');
    assert(storedMessages[0].sender === 'user' && storedMessages[0].content.includes('connect Express'), 'User message saved correctly');
    assert(storedMessages[1].sender === 'ai', 'AI message saved correctly with role "ai"');

    // TEST 8: Chat endpoint /api/conversations/:id/chat
    console.log('\n--- Test 8: Session-specific Chat Route (POST /api/conversations/:id/chat) ---');
    const sessionChatRes = await request(
      'POST',
      `/api/conversations/${conv._id}/chat`,
      { message: 'What is the next step after connecting?' },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(sessionChatRes.status === 200, 'POST /api/conversations/:id/chat returns HTTP 200');
    assert(sessionChatRes.body.data.userMessage.content === 'What is the next step after connecting?', 'User message returned in payload');
    assert(typeof sessionChatRes.body.data.aiMessage.content === 'string', 'AI message returned in payload');

    // Verify conversation updated
    const updatedConv = await Conversation.findById(conv._id);
    assert(updatedConv.lastMessage.length > 0, 'Conversation lastMessage updated automatically');

    // TEST 9: AI Provider Interface & Switching (Rule 5)
    console.log('\n--- Test 9: Provider Switching & Safety Checks ---');
    const mockProvider = getAiProvider('mock');
    const openAiProvider = getAiProvider('openai');
    const geminiProvider = getAiProvider('gemini');
    const anthropicProvider = getAiProvider('anthropic');

    assert(mockProvider.name === 'mock', 'Factory returns Mock provider');
    assert(openAiProvider.name === 'openai', 'Factory returns OpenAI provider');
    assert(geminiProvider.name === 'gemini', 'Factory returns Gemini provider');
    assert(anthropicProvider.name === 'anthropic', 'Factory returns Anthropic provider');

    // Verify missing API key error safety
    let caughtError = false;
    try {
      await openAiProvider.generateResponse({ prompt: 'test' });
    } catch (err) {
      caughtError = true;
      assert(err.message.includes('OPENAI_API_KEY'), 'Clear error thrown when OPENAI_API_KEY is missing');
    }
    assert(caughtError, 'Unconfigured provider throws descriptive configuration error');

  } catch (err) {
    console.error('Day 3 test error:', err);
    failed++;
  } finally {
    await new Promise((res) => server.close(res));
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }

  console.log('\n====================================================');
  console.log(`📊 Day 3 Test Results: ${passed} passed, ${failed} failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runDay3Tests();
