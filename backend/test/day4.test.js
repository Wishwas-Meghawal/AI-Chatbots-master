/**
 * Comprehensive Automated Verification Suite for Day 4: AI Integration
 * Tests:
 * 1. streamChat({ systemPrompt, messages, onToken })
 * 2. chat({ systemPrompt, messages })
 * 3. Protected endpoint POST /api/ai/test
 * 4. Database-driven systemPrompt loading for Gym Bot & Coding Bot
 * 5. Input length cap (MAX_INPUT_CHARS)
 * 6. Clean error sanitization without stack traces or API keys
 */

const http = require('http');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.PORT = '5003';
process.env.JWT_SECRET = 'test_jwt_secret_day4_ai_integration_12345';
process.env.AI_PROVIDER = 'mock';
process.env.AI_MAIN_MODEL = 'test-model-v1';
process.env.MAX_OUTPUT_TOKENS = '512';
process.env.MAX_INPUT_CHARS = '200';

const { app, server } = require('../server');
const { streamChat, chat, AiProviderError, classifyProviderError } = require('../services/aiProvider');
const Bot = require('../models/Bot');
const User = require('../models/User');

const TEST_PORT = 5003;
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

async function runDay4Tests() {
  console.log('====================================================');
  console.log('🏋️‍♂️💻 Running Day 4: AI Integration Verification Suite');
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

  // 1. Setup in-memory MongoDB
  let mongoServer;
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(uri);
    console.log('[Test Setup] In-memory MongoDB connected for Day 4.');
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
    // TEST 1: streamChat implementation
    console.log('--- Test Suite 1: aiProvider.streamChat() ---');
    const tokensReceived = [];
    const streamResult = await streamChat({
      systemPrompt: 'You are Gym Coach',
      messages: [{ role: 'user', content: 'What is a good leg workout?' }],
      onToken: (token) => {
        tokensReceived.push(token);
      },
    });
    assert(tokensReceived.length > 0, 'onToken callback was called multiple times during streaming');
    assert(typeof streamResult.text === 'string' && streamResult.text.length > 0, 'streamChat returns full text');
    assert(streamResult.usage && typeof streamResult.usage.totalTokens === 'number', 'streamChat returns token usage');

    // TEST 2: chat implementation (non-streaming)
    console.log('\n--- Test Suite 2: aiProvider.chat() ---');
    const chatResult = await chat({
      systemPrompt: 'You are Coding Bot',
      messages: [{ role: 'user', content: 'Write a quicksort in JavaScript' }],
    });
    assert(typeof chatResult.reply === 'string' && chatResult.reply.length > 0, 'chat() returns non-streaming full reply');
    assert(chatResult.reply.includes('function'), 'chat() response respects systemPrompt (code function included)');

    // TEST 3: Database Bot Seeding Verification
    console.log('\n--- Test Suite 3: Bot Personas in Database ---');
    const gymBot = await Bot.findBySlug('gym-bot');
    const codingBot = await Bot.findBySlug('coding-bot');
    assert(gymBot !== null, 'Gym Bot exists in MongoDB with slug "gym-bot"');
    assert(gymBot.systemPrompt.includes('Gym Coach'), 'Gym Bot systemPrompt configured in database');
    assert(codingBot !== null, 'Coding Bot exists in MongoDB with slug "coding-bot"');
    assert(codingBot.systemPrompt.includes('Coding Bot'), 'Coding Bot systemPrompt configured in database');

    // TEST 4: Finding by short slug ('gym' and 'coding')
    const gymShort = await Bot.findBySlug('gym');
    const codingShort = await Bot.findBySlug('coding');
    assert(gymShort !== null && gymShort._id.toString() === gymBot._id.toString(), 'findBySlug("gym") resolves to Gym Bot');
    assert(codingShort !== null && codingShort._id.toString() === codingBot._id.toString(), 'findBySlug("coding") resolves to Coding Bot');

    // TEST 5: Protected Route Authentication Guard
    console.log('\n--- Test Suite 4: Protected Test Endpoint Security ---');
    const unauthRes = await request('POST', '/api/ai/test', {
      botSlug: 'gym-bot',
      message: 'Hello Coach',
    });
    assert(unauthRes.status === 401, 'POST /api/ai/test without JWT returns HTTP 401 Unauthorized');

    // Create user and get JWT
    const testUser = await User.create({
      name: 'Tester AI',
      email: `tester_${Date.now()}@example.com`,
      password: 'password123',
    });
    const authToken = testUser.getSignedJwtToken();

    // TEST 6: POST /api/ai/test with Gym Bot
    console.log('\n--- Test Suite 5: POST /api/ai/test with Gym Bot ---');
    const gymTestRes = await request(
      'POST',
      '/api/ai/test',
      {
        botSlug: 'gym-bot',
        message: 'Give me a 3-day workout split for hypertrophy',
      },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(gymTestRes.status === 200, 'POST /api/ai/test with Gym Bot returns HTTP 200 OK');
    assert(typeof gymTestRes.body.reply === 'string', 'Returns { reply } property');
    assert(gymTestRes.body.reply.includes('Gym Coach') || gymTestRes.body.reply.includes('training guide'), 'Gym Bot responds with gym-specific coaching guidance');
    assert(gymTestRes.body.bot.slug === 'gym-bot', 'Response confirms bot slug is gym-bot');

    // TEST 7: POST /api/ai/test with Coding Bot
    console.log('\n--- Test Suite 6: POST /api/ai/test with Coding Bot ---');
    const codingTestRes = await request(
      'POST',
      '/api/ai/test',
      {
        botSlug: 'coding-bot',
        message: 'How do I handle JWT verification in Express?',
      },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(codingTestRes.status === 200, 'POST /api/ai/test with Coding Bot returns HTTP 200 OK');
    assert(typeof codingTestRes.body.reply === 'string', 'Returns { reply } property');
    assert(codingTestRes.body.reply.includes('Coding Bot') || codingTestRes.body.reply.includes('```'), 'Coding Bot responds with code-oriented explanation');
    assert(codingTestRes.body.bot.slug === 'coding-bot', 'Response confirms bot slug is coding-bot');

    // TEST 8: MAX_INPUT_CHARS Capping
    console.log('\n--- Test Suite 7: MAX_INPUT_CHARS Validation ---');
    const longMessage = 'A'.repeat(250); // Exceeds the 200 char test cap
    const capRes = await request(
      'POST',
      '/api/ai/test',
      {
        botSlug: 'gym-bot',
        message: longMessage,
      },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(capRes.status === 400, 'Message exceeding MAX_INPUT_CHARS is rejected with HTTP 400');
    assert(capRes.body.error.includes('exceeds maximum allowed length'), 'Error specifies length cap violation');

    // TEST 9: Non-existent Bot Slug
    console.log('\n--- Test Suite 8: Bot Slug Validation ---');
    const nonExistentRes = await request(
      'POST',
      '/api/ai/test',
      {
        botSlug: 'non-existent-robot-1234',
        message: 'Hello',
      },
      { Authorization: `Bearer ${authToken}` }
    );
    assert(nonExistentRes.status === 404, 'Non-existent bot slug returns HTTP 404');
    assert(nonExistentRes.body.error.includes('not found in database'), 'Clean error informs bot was not found');

    // TEST 10: Provider Error Classification & Sanitization (Rule 3)
    console.log('\n--- Test Suite 9: Error Sanitization (No API Keys or Stack Traces) ---');
    const authErr = classifyProviderError({ status: 401, message: 'Bad API key sk-proj-12345secret' });
    assert(authErr.statusCode === 401, '401 status mapped properly');
    assert(!authErr.message.includes('sk-proj-12345secret'), 'Sanitized error strips out raw secret API key');

    const rateErr = classifyProviderError({ status: 429, message: 'Too many requests' });
    assert(rateErr.statusCode === 429, 'Rate limit error mapped to HTTP 429');
    assert(rateErr.message.includes('rate limit'), 'Rate limit message is clean and user-friendly');

    const timeoutErr = classifyProviderError({ name: 'TimeoutError', message: 'Connection timed out' });
    assert(timeoutErr.statusCode === 504, 'Timeout error mapped to HTTP 504');
    assert(timeoutErr.message.includes('timed out'), 'Timeout message is clean and user-friendly');

    // TEST 11: Re-export from server/src/services/aiProvider.js
    console.log('\n--- Test Suite 10: server/src/services/aiProvider.js Compatibility ---');
    const serverPathProvider = require('../../server/src/services/aiProvider');
    assert(typeof serverPathProvider.chat === 'function', 'server/src/services/aiProvider.js exports chat()');
    assert(typeof serverPathProvider.streamChat === 'function', 'server/src/services/aiProvider.js exports streamChat()');

  } catch (err) {
    console.error('Day 4 test suite exception:', err);
    failed++;
  } finally {
    await new Promise((res) => server.close(res));
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }

  console.log('\n====================================================');
  console.log(`📊 Day 4 Test Results: ${passed} passed, ${failed} failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runDay4Tests();
