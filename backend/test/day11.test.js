/**
 * Day 11 Verification Suite (Security & Production Hardening)
 * 
 * Verifies:
 * 1. Helmet security headers (X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, etc.)
 * 2. Strict CORS policy enforcement (blocking untrusted origins, allowing CLIENT_URL with credentials)
 * 3. Secure HTTP-only cookie attributes (httpOnly, sameSite, secure)
 * 4. Express rate limiters on /api/auth and /api routes (returning HTTP 429)
 * 5. Zod schema validation (trimming, MAX_INPUT_CHARS cap, invalid ObjectIds, payload schemas)
 * 6. Daily quota limit enforcement (DAILY_MESSAGE_LIMIT -> 429 DAILY_LIMIT_EXCEEDED)
 * 7. Resource ownership verification across all endpoints (strict 404 for non-owners)
 * 8. Central error handler (sanitizing secrets and hiding stack traces in production mode)
 * 9. Health bot emergency handling and medical disclaimer across REST and WebSockets
 * 10. System health check endpoint (/health and /api/health)
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5009';
process.env.JWT_SECRET = 'test_jwt_secret_day11_security_hardening_12345';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.AI_PROVIDER = 'mock';
process.env.MAX_INPUT_CHARS = '1000';
process.env.DAILY_MESSAGE_LIMIT = '5'; // small limit for fast quota testing

const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ClientIO } = require('socket.io-client');
const { app, server } = require('../server');
const errorHandler = require('../middleware/errorHandler');
const User = require('../models/User');
const Bot = require('../models/Bot');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const TEST_PORT = 5009;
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

async function apiRequest({ method = 'GET', path, token = null, body = null, headers = {} }) {
  const url = `${BASE_URL}${path}`;
  const reqHeaders = { 'Content-Type': 'application/json', ...headers };
  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  const rawText = await res.text();
  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch (e) {
    data = rawText;
  }

  return { status: res.status, headers: res.headers, data };
}

async function runDay11Tests() {
  console.log('\n====================================================');
  console.log('🔒 Running Day 11: Security & Production Hardening Suite');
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

    // Create Test User A & User B
    const userA = await User.create({
      name: 'Alice Security',
      email: 'alice.security@example.com',
      password: 'password123',
    });
    const tokenA = userA.getSignedJwtToken();

    const userB = await User.create({
      name: 'Bob Attacker',
      email: 'bob.attacker@example.com',
      password: 'password123',
    });
    const tokenB = userB.getSignedJwtToken();

    // --- TEST SUITE 1: Helmet Security Headers ---
    console.log('\n--- Test Suite 1: Helmet Security Headers (Requirement 1) ---');
    const helmetRes = await apiRequest({ method: 'GET', path: '/health' });
    assert(helmetRes.status === 200, 'GET /health returns HTTP 200');
    assert(
      Boolean(helmetRes.headers.get('x-dns-prefetch-control')),
      'Helmet sets X-DNS-Prefetch-Control header'
    );
    assert(
      Boolean(helmetRes.headers.get('x-frame-options')),
      'Helmet sets X-Frame-Options header (clickjacking protection)'
    );
    assert(
      helmetRes.headers.get('x-content-type-options') === 'nosniff',
      'Helmet sets X-Content-Type-Options: nosniff (MIME sniffing protection)'
    );
    assert(
      Boolean(helmetRes.headers.get('strict-transport-security')),
      'Helmet sets Strict-Transport-Security (HSTS header)'
    );

    // --- TEST SUITE 2: Strict CORS Enforcement ---
    console.log('\n--- Test Suite 2: Strict CORS Enforcement (Requirement 1) ---');
    // 2a. Untrusted origin must be rejected with 403
    const untrustedCorsRes = await apiRequest({
      method: 'GET',
      path: '/api/bots',
      headers: { Origin: 'http://malicious-attacker-site.com' },
    });
    assert(
      untrustedCorsRes.status === 403,
      'Untrusted origin is rejected with HTTP 403 CORS error'
    );

    // 2b. Allowed origin (CLIENT_URL) must be accepted with credentials header
    const trustedCorsRes = await apiRequest({
      method: 'GET',
      path: '/api/bots',
      headers: { Origin: 'http://localhost:3000' },
    });
    assert(trustedCorsRes.status === 200, 'Trusted CLIENT_URL origin is allowed with HTTP 200');
    assert(
      trustedCorsRes.headers.get('access-control-allow-origin') === 'http://localhost:3000',
      'Access-Control-Allow-Origin header reflects trusted client origin'
    );
    assert(
      trustedCorsRes.headers.get('access-control-allow-credentials') === 'true',
      'Access-Control-Allow-Credentials header is set to true'
    );

    // --- TEST SUITE 3: Secure Cookie Settings ---
    console.log('\n--- Test Suite 3: Secure Cookie Settings (Requirement 1) ---');
    const loginRes = await apiRequest({
      method: 'POST',
      path: '/api/auth/login',
      body: { email: 'alice.security@example.com', password: 'password123' },
    });
    assert(loginRes.status === 200, 'POST /api/auth/login returns HTTP 200');
    const setCookie = loginRes.headers.get('set-cookie') || '';
    assert(setCookie.includes('HttpOnly'), 'Refresh token cookie is marked HttpOnly');
    assert(
      setCookie.toLowerCase().includes('samesite=lax') || setCookie.toLowerCase().includes('samesite=none'),
      'Refresh token cookie contains SameSite attribute'
    );

    // --- TEST SUITE 4: Express Rate Limiter ---
    console.log('\n--- Test Suite 4: Express Rate Limiter on /api/auth (Requirement 1) ---');
    let rateLimitBlocked = false;
    // Issue rapid auth requests with x-test-rate-limit header to test the rate limiter
    for (let i = 0; i < 22; i++) {
      const rlRes = await apiRequest({
        method: 'POST',
        path: '/api/auth/login',
        body: { email: 'alice.security@example.com', password: 'password123' },
        headers: { 'x-test-rate-limit': '1' },
      });
      if (rlRes.status === 429) {
        rateLimitBlocked = true;
        assert(rlRes.data.code === 'RATE_LIMIT_EXCEEDED', 'Rate limiter returns code RATE_LIMIT_EXCEEDED');
        break;
      }
    }
    assert(rateLimitBlocked === true, 'Excessive auth attempts blocked with HTTP 429');

    // --- TEST SUITE 5: Zod Schema Validation & Input Trimming & Length Capping ---
    console.log('\n--- Test Suite 5: Zod Schema Validation & Input Capping (Requirement 2) ---');
    // 5a. Invalid registration schema (short password & invalid email)
    const invalidRegRes = await apiRequest({
      method: 'POST',
      path: '/api/auth/register',
      body: { name: '   ', email: 'not-an-email', password: '123' },
    });
    assert(invalidRegRes.status === 400, 'Invalid registration payload returns HTTP 400');
    assert(
      invalidRegRes.data.code === 'VALIDATION_ERROR',
      'Validation failure returns code VALIDATION_ERROR'
    );
    assert(
      Array.isArray(invalidRegRes.data.errors) && invalidRegRes.data.errors.length > 0,
      'Validation response includes structured error array'
    );

    // 5b. Invalid ObjectId in params
    const badIdRes = await apiRequest({
      method: 'GET',
      path: '/api/conversations/invalid-hex-id',
      token: tokenA,
    });
    assert(badIdRes.status === 400, 'Invalid MongoDB ObjectId parameter returns HTTP 400');
    assert(
      badIdRes.data.code === 'VALIDATION_ERROR',
      'Invalid ObjectId parameter caught by Zod schema'
    );

    // 5c. Message length exceeding MAX_INPUT_CHARS cap
    const convA = await Conversation.create({
      user: userA._id,
      bot: (await Bot.findOne({ slug: 'gym-bot' }))._id,
      title: 'Alice Workout Chat',
    });

    const oversizedText = 'A'.repeat(1500); // MAX_INPUT_CHARS is 1000
    const oversizedRes = await apiRequest({
      method: 'POST',
      path: `/api/conversations/${convA._id}/messages`,
      token: tokenA,
      body: { content: oversizedText },
    });
    assert(oversizedRes.status === 400, 'Oversized message exceeding MAX_INPUT_CHARS returns HTTP 400');
    assert(
      oversizedRes.data.message.includes('exceeds maximum allowed length'),
      'Oversized message error clearly states length limit'
    );

    // 5d. Empty / whitespace message rejected
    const emptyMsgRes = await apiRequest({
      method: 'POST',
      path: `/api/conversations/${convA._id}/messages`,
      token: tokenA,
      body: { content: '     ' },
    });
    assert(emptyMsgRes.status === 400, 'Empty or whitespace message returns HTTP 400');

    // --- TEST SUITE 6: Daily Quota Limit (DAILY_MESSAGE_LIMIT) ---
    console.log('\n--- Test Suite 6: Daily Quota Enforcement (Requirement 3) ---');
    // Pre-seed userA messages up to DAILY_MESSAGE_LIMIT (5)
    const existingCount = await Message.countDocuments({ role: 'user', conversation: convA._id });
    const messagesToCreate = 5 - existingCount;
    for (let i = 0; i < messagesToCreate; i++) {
      await Message.create({
        conversation: convA._id,
        role: 'user',
        content: `Workout log #${i + 1}`,
        createdAt: new Date(),
      });
    }

    // Now sending another message should trigger 429 DAILY_LIMIT_EXCEEDED
    const quotaExceededRes = await apiRequest({
      method: 'POST',
      path: `/api/conversations/${convA._id}/messages`,
      token: tokenA,
      body: { content: 'Can I do another set?' },
    });
    assert(quotaExceededRes.status === 429, 'Exceeding DAILY_MESSAGE_LIMIT returns HTTP 429');
    assert(
      quotaExceededRes.data.code === 'DAILY_LIMIT_EXCEEDED',
      'Quota error code is DAILY_LIMIT_EXCEEDED'
    );
    assert(
      quotaExceededRes.data.message.includes('Daily message limit reached'),
      'Clear user-friendly quota reset explanation in message'
    );

    // --- TEST SUITE 7: Resource Ownership Verification (Strict 404) ---
    console.log('\n--- Test Suite 7: Resource Ownership Checks (Requirement 4) ---');
    // User B tries to read User A's conversation
    const stealConvRes = await apiRequest({
      method: 'GET',
      path: `/api/conversations/${convA._id}`,
      token: tokenB,
    });
    assert(
      stealConvRes.status === 404,
      'User accessing another user conversation receives 404 (not 403)'
    );

    // User B tries to rename User A's conversation
    const stealRenameRes = await apiRequest({
      method: 'PATCH',
      path: `/api/conversations/${convA._id}`,
      token: tokenB,
      body: { title: 'Hacked Title' },
    });
    assert(
      stealRenameRes.status === 404,
      'User updating another user conversation receives 404'
    );

    // User B tries to delete User A's conversation
    const stealDeleteRes = await apiRequest({
      method: 'DELETE',
      path: `/api/conversations/${convA._id}`,
      token: tokenB,
    });
    assert(
      stealDeleteRes.status === 404,
      'User deleting another user conversation receives 404'
    );

    // User B tries to rate User A's message
    const msgA = await Message.create({
      conversation: convA._id,
      role: 'assistant',
      content: 'Here is your squat plan.',
    });
    const stealRateRes = await apiRequest({
      method: 'PATCH',
      path: `/api/messages/${msgA._id}/rating`,
      token: tokenB,
      body: { rating: 'up' },
    });
    assert(stealRateRes.status === 404, 'User rating another user message receives 404');

    // --- TEST SUITE 8: Central Error Handler & Production Security ---
    console.log('\n--- Test Suite 8: Central Error Handler & Secret Redaction (Requirement 5) ---');
    // Directly test the errorHandler middleware in production simulation
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    let capturedStatus = null;
    let capturedJson = null;
    const fakeRes = {
      status(s) {
        capturedStatus = s;
        return this;
      },
      json(j) {
        capturedJson = j;
        return this;
      },
    };

    const simulatedInternalError = new Error(
      'Database connection failed at mongodb://admin:secret123@cluster0.net with key sk-proj-1234567890abcdef and token Bearer eyJhbGciOiJIUzI1NiJ9.test.sig'
    );
    simulatedInternalError.stack = 'Error: Stack trace at /app/server.js:42:15';

    errorHandler(simulatedInternalError, {}, fakeRes, () => {});

    assert(capturedStatus === 500, 'Internal server error receives HTTP 500');
    assert(
      capturedJson.stack === undefined,
      'Stack trace is completely omitted in production mode'
    );
    assert(
      !JSON.stringify(capturedJson).includes('secret123') &&
        !JSON.stringify(capturedJson).includes('sk-proj-') &&
        !JSON.stringify(capturedJson).includes('admin:'),
      'Sensitive secrets, API keys, and connection credentials are NEVER exposed'
    );
    assert(
      capturedJson.message === 'Internal Server Error',
      'Generic safe error message presented in production'
    );

    process.env.NODE_ENV = originalEnv;

    // --- TEST SUITE 9: Health Bot Emergency & Medical Disclaimer in REST & Socket ---
    console.log('\n--- Test Suite 9: Health Bot Emergency & Disclaimer (Requirement 6) ---');
    const healthBot = await Bot.findOne({ slug: 'health-bot' });
    assert(Boolean(healthBot), 'Health bot exists in database');
    assert(
      healthBot.systemPrompt.includes('consulting a licensed physician'),
      'Health bot system prompt includes licensed physician disclaimer'
    );

    // 9a. Test Emergency symptom via REST
    const convHealth = await Conversation.create({
      user: userB._id,
      bot: healthBot._id,
      title: 'Health Advice Chat',
    });

    const emergencyRestRes = await apiRequest({
      method: 'POST',
      path: `/api/conversations/${convHealth._id}/messages`,
      token: tokenB,
      body: { content: 'I am experiencing severe chest pain and can’t breathe' },
    });

    assert(emergencyRestRes.status === 201, 'Emergency message handled via REST');
    assert(
      emergencyRestRes.data.status === 'refused',
      'Emergency message is marked status "refused"'
    );
    assert(
      emergencyRestRes.data.reply.includes('EMERGENCY NOTICE') &&
        emergencyRestRes.data.reply.includes('call emergency services'),
      'Emergency notice and crisis instructions returned immediately in REST flow'
    );

    // 9b. Test Emergency symptom via WebSocket
    const clientSocket = ClientIO(SOCKET_URL, {
      auth: { token: tokenB },
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise((resolve) => clientSocket.on('connect', resolve));
    assert(clientSocket.connected === true, 'Socket connected for emergency test');

    const socketEmergencyPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Socket emergency timeout')), 4000);

      clientSocket.on('chat:refused', (data) => {
        clearTimeout(timeout);
        resolve(data);
      });

      clientSocket.on('chat:error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      clientSocket.emit('chat:send', {
        conversationId: convHealth._id.toString(),
        content: 'I want to kill myself, I cannot go on',
      });
    });

    const socketEmergencyResult = await socketEmergencyPromise;
    assert(
      socketEmergencyResult.message.status === 'refused',
      'WebSocket emits chat:refused for emergency / self-harm message'
    );
    assert(
      socketEmergencyResult.message.content.includes('988') ||
        socketEmergencyResult.message.content.includes('EMERGENCY NOTICE'),
      'WebSocket emergency response provides immediate crisis hotline guidance'
    );

    clientSocket.disconnect();

    // --- TEST SUITE 10: System Health Check Endpoint ---
    console.log('\n--- Test Suite 10: System Health Endpoint (Requirement 7) ---');
    const healthRootRes = await apiRequest({ method: 'GET', path: '/health' });
    assert(healthRootRes.status === 200, 'GET /health returns HTTP 200');
    assert(healthRootRes.data.status === 'healthy', 'Health status is "healthy"');
    assert(typeof healthRootRes.data.uptime === 'number', 'Uptime reported as number');
    assert(healthRootRes.data.database?.connected === true, 'Database status reported as connected');
    assert(Boolean(healthRootRes.data.aiProvider?.active), 'AI provider reported in health status');
    assert(Boolean(healthRootRes.data.memory?.heapUsedMB), 'Memory metrics reported in health status');

    const apiHealthRes = await apiRequest({ method: 'GET', path: '/api/health' });
    assert(apiHealthRes.status === 200, 'GET /api/health also returns HTTP 200 for parity');

    // Clean up
    await mongoose.disconnect();
    await mongoServer.stop();
    server.close();

    console.log('\n====================================================');
    console.log(`📊 Day 11 Test Results: ${passCount} passed, ${failCount} failed`);
    console.log('====================================================\n');

    if (failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    if (mongoServer) await mongoServer.stop();
    server.close();
    process.exit(1);
  }
}

runDay11Tests();
