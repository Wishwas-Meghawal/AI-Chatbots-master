/**
 * Day 7 Verification Test Suite
 * Tests:
 * 1. GET /api/bots - Returns active bots list with names, slugs, categories, descriptions
 * 2. POST /api/auth/register - Sets HTTP-only refreshToken cookie
 * 3. POST /api/auth/login - Sets HTTP-only refreshToken cookie and returns in-memory accessToken
 * 4. POST /api/auth/refresh - Accepts refresh cookie and issues fresh accessToken
 * 5. POST /api/auth/logout - Clears the refreshToken cookie
 * 6. CORS & Credentials validation for client origin
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5005';
process.env.JWT_SECRET = 'test_jwt_secret_day7_auth';
process.env.JWT_REFRESH_SECRET = 'test_jwt_refresh_secret_day7_auth';
process.env.JWT_EXPIRE = '15m';
process.env.JWT_REFRESH_EXPIRE = '7d';
process.env.AI_PROVIDER = 'mock';

const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { app, server } = require('../server');
const Bot = require('../models/Bot');

const PORT = 5005;
const BASE_URL = `http://127.0.0.1:${PORT}`;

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

function makeRequest({ method = 'GET', path, body = null, headers = {} }) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const data = body ? JSON.stringify(body) : null;

    const reqHeaders = {
      ...headers,
    };
    if (data) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(data);
    }

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders,
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = raw ? JSON.parse(raw) : {};
          } catch (e) {
            parsed = raw;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: parsed,
            cookies: res.headers['set-cookie'] || [],
          });
        });
      }
    );

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('\n====================================================');
  console.log('🌐 Running Day 7: Frontend Base & Auth Endpoints Suite');
  console.log('====================================================\n');

  let mongoServer;
  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.disconnect();
    await mongoose.connect(uri);

    await Bot.seedDefaultBots();

    await new Promise((resolve) => server.listen(PORT, resolve));
    console.log(`[Test Server] Listening on port ${PORT}\n`);

    // --- Suite 1: GET /api/bots ---
    console.log('--- Test Suite 1: GET /api/bots ---');
    const botsRes = await makeRequest({
      method: 'GET',
      path: '/api/bots',
      headers: { Origin: 'http://localhost:5173' },
    });
    assert(botsRes.status === 200, 'GET /api/bots returns HTTP 200');
    assert(Array.isArray(botsRes.data.data), 'Returns array of bot personas');
    assert(botsRes.data.data.length >= 2, 'Contains at least Gym and Coding bots');

    const gymBot = botsRes.data.data.find((b) => b.slug.includes('gym'));
    assert(Boolean(gymBot), 'Gym bot is present in list');
    assert(Boolean(gymBot.category), 'Bot contains category badge info');
    assert(Boolean(gymBot.description), 'Bot contains description');

    // Check CORS headers
    assert(
      botsRes.headers['access-control-allow-origin'] === 'http://localhost:5173',
      'CORS header Access-Control-Allow-Origin allows http://localhost:5173'
    );
    assert(
      botsRes.headers['access-control-allow-credentials'] === 'true',
      'CORS header Access-Control-Allow-Credentials is true'
    );

    // --- Suite 2: POST /api/auth/register with cookie ---
    console.log('\n--- Test Suite 2: POST /api/auth/register ---');
    const registerRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/register',
      body: {
        name: 'Frontend Base User',
        email: 'day7user@test.com',
        password: 'Password123!',
      },
    });
    assert(registerRes.status === 201, 'POST /api/auth/register returns HTTP 201');
    assert(Boolean(registerRes.data.accessToken || registerRes.data.token), 'Returns in-memory accessToken');
    assert(Boolean(registerRes.data.user), 'Returns user profile info');

    const registerCookies = registerRes.cookies.join('; ');
    assert(registerCookies.includes('refreshToken='), 'Sets refreshToken in HTTP-only Set-Cookie');
    assert(registerCookies.includes('HttpOnly'), 'RefreshToken cookie has HttpOnly flag');

    // --- Suite 3: POST /api/auth/login with cookie ---
    console.log('\n--- Test Suite 3: POST /api/auth/login ---');
    const loginRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'day7user@test.com',
        password: 'Password123!',
      },
    });
    assert(loginRes.status === 200, 'POST /api/auth/login returns HTTP 200');
    assert(Boolean(loginRes.data.accessToken), 'Returns accessToken in response body');

    const rawCookie = loginRes.cookies.find((c) => c.startsWith('refreshToken='));
    assert(Boolean(rawCookie), 'Login returns refreshToken cookie');
    const cookieValue = rawCookie ? rawCookie.split(';')[0] : '';

    // --- Suite 4: POST /api/auth/refresh ---
    console.log('\n--- Test Suite 4: Silent Token Refresh (POST /api/auth/refresh) ---');
    const refreshRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/refresh',
      headers: {
        Cookie: cookieValue,
      },
    });
    assert(refreshRes.status === 200, 'POST /api/auth/refresh returns HTTP 200');
    assert(Boolean(refreshRes.data.accessToken), 'Returns new fresh accessToken');
    assert(refreshRes.data.user.email === 'day7user@test.com', 'Returns user object in refresh response');

    // Unauthorized refresh when no cookie passed
    const badRefreshRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/refresh',
    });
    assert(badRefreshRes.status === 401, 'POST /api/auth/refresh returns 401 when no cookie is sent');

    // --- Suite 5: POST /api/auth/logout ---
    console.log('\n--- Test Suite 5: POST /api/auth/logout ---');
    const logoutRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/logout',
    });
    assert(logoutRes.status === 200, 'POST /api/auth/logout returns HTTP 200');
    const logoutCookie = logoutRes.cookies.join('; ');
    assert(
      logoutCookie.includes('refreshToken=;') || logoutCookie.includes('Max-Age=0') || logoutCookie.includes('expires='),
      'Logout clears refreshToken cookie with expired date'
    );

  } catch (err) {
    console.error('Test execution error:', err);
    failCount++;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }

    console.log('\n====================================================');
    console.log(`📊 Day 7 Test Results: ${passCount} passed, ${failCount} failed`);
    console.log('====================================================\n');

    process.exit(failCount > 0 ? 1 : 0);
  }
}

runTests();
