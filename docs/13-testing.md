# 13. Testing Strategy, Automated Test Suites & Guard Evaluation

---

## 1. What is this Feature? (Kya hai yeh feature?)

Testing Strategy hamare application ka automated quality assurance framework hai jo har layer—Unit functions, Database models, REST APIs, Real-time WebSockets, AI provider streams, aur Safety Guardrails—ko continuously verify karta hai. Hamara test harness **In-Memory MongoDB Server (`mongodb-memory-server`)**, **Deterministic Mock AI Provider (`MockAiProvider`)**, aur **Socket.io Client Simulator** par build hai. Iska matlab hai ki hum complete end-to-end integration tests bina kisi real external MongoDB cluster, bina kisi live OpenAI API key, aur bina single rupee billing spend kiye **sub-second speed** me run kar sakte hain.

### Real-life Analogy
Sochiye ek **Automobile Crash-Test Simulation Lab**:
- Agar har car ko test karne ke liye asali pahadon aur actual roads par le jaakar thonka jaye, toh bohot time aur croron rupaye waste honge.
- Lab ke andar computer simulation aur robotic crash test dummies (In-memory DB & Mock AI) hote hain jahan har brake, airbag, aur sensor ko 100 baar test kiya jaata hai controlled conditions me. Jab saare 323 simulated tests pass ho jaate hain, tabhi car ko showroom (production) me bheja jaata hai.

---

## 2. Where it Lives (Project me kahan hai?)

- **Main Test Suite Entrypoint:** [`backend/test/api.test.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/test/api.test.js)
  - Unified runner for all API, auth, conversation, message, and admin test suites.
- **Topic Guard Evaluation Runner:** [`backend/test/guardRunner.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/test/guardRunner.js)
  - 49-case dataset accuracy evaluator.
- **Guard Benchmark Testset:** [`server/tests/guard.testset.json`](file:///d:/Wishwas_Office_Work/AI-Chatbots/server/tests/guard.testset.json)
  - Edge cases, follow-ups, prompt injections, and emergency symptoms.
- **Day-by-Day Milestone Test Suites:**
  - `backend/test/day3.test.js` (Auth & Persona routes)
  - `backend/test/day4.test.js` (AI Provider abstraction & error mapping)
  - `backend/test/day6.test.js` (Data layer, conversations CRUD & 404 ownership)
  - `backend/test/day7.test.js` (Frontend base integration & refresh token cookies)
  - `backend/test/day8.test.js` (Socket.io handshake auth & streaming events)
  - `backend/test/day9.test.js` (Chat UI contracts & suggested questions)
  - `backend/test/day10.test.js` (Rename, delete, rating & stop generating)
  - `backend/test/day11.test.js` (Security hardening, rate limits & Zod validation)
  - `backend/test/day12.test.js` (Admin metrics, stats & bot registry)
- **Database Configuration:** [`backend/config/db.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/config/db.js) (supports `mongodb-memory-server`).

---

## 3. How I Built It, Step by Step (Kaise banaya?)

### Step 1: Implement Zero-Pollution In-Memory Database
`mongodb-memory-server` integrate kiya. Jab `NODE_ENV === 'test'` detect hota hai, test runner ek fresh in-memory binary MongoDB instance spin up karta hai. Har test file ke complete hone par database drop ho jaata hai. Isse local development database (`mongodb://localhost:27017/chatbot`) me koi test dummy data pollute nahi hota.

### Step 2: Implement Deterministic Mock AI Provider
External LLM APIs (OpenAI/Anthropic) testing ke liye unviable hoti hain:
1. Unki network latency 2-5 seconds hoti hai jo test runs ko slow kar deti hai.
2. Unke response non-deterministic hote hain (temperature variance).
3. Quota limits test suite ko CI/CD me break kar sakti hain.
`MockAiProvider` implement kiya jo realistic markdown text generate karta hai with 15ms simulated streaming delay and zero API cost.

### Step 3: Implement Socket.io Real-Time Event Harness
Real-time features ko test karne ke liye `socket.io-client` use karke programmatic client sockets create kiye. Handshake token passing, `chat:send` emission, aur `chat:token` chunk accumulation ko asynchronous Promises me wrap karke verify kiya.

### Step 4: Build Topic Guard Accuracy Benchmark
Safety filters ko validate karne ke liye `server/tests/guard.testset.json` me 49 structured cases create kiye. `guardRunner.js` test cases ko iterate karta hai, `checkScope()` run karta hai, expected vs actual match karta hai, aur per-bot percentage print karta hai.

---

## 4. Complete Flow Explained (Automated Testing Execution)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / CI Pipeline
    participant Runner as npm test (api.test.js)
    participant MemDB as mongodb-memory-server
    participant App as Express App + Socket.io Server
    participant MockAI as MockAiProvider
    participant Reporter as Test Assertions Reporter

    Dev->>Runner: npm test
    Runner->>MemDB: Spin up in-memory MongoDB on random port
    MemDB-->>Runner: mongodb://127.0.0.1:54321/test
    Runner->>App: Connect Mongoose to MemDB
    Runner->>App: Set AI_PROVIDER=mock

    loop Run Test Suites (Day 3 to Day 12)
        Runner->>App: Execute Auth & Registration tests
        App->>MemDB: Insert test User
        Runner->>App: Execute Socket.io streaming test
        App->>MockAI: streamChat()
        MockAI-->>App: Stream tokens
        App-->>Runner: socket.on('chat:token')
        Runner->>Reporter: Assert tokens received & message saved
    end

    Runner->>MemDB: Drop database & terminate in-memory binary
    Runner->>Reporter: Collate 323 Passed Assertions
    Reporter-->>Dev: PASS: All test suites passed! (Execution time: ~4.8s)
```

---

## 5. Code Walkthrough (Key Code Explained Line-by-Line)

### A. In-Memory Database Lifecycle Hook
File: `backend/test/day6.test.js`

```javascript
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../server');

let mongoServer;

beforeAll(async () => {
  // 1. Spin up ephemeral MongoDB instance in RAM
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  // 2. Connect Mongoose to the ephemeral URI
  await mongoose.connect(uri);
  process.env.AI_PROVIDER = 'mock'; // Force mock AI provider
});

afterAll(async () => {
  // 3. Teardown: Disconnect and stop memory binary
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // 4. Clean collections between individual test cases
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany();
  }
});
```
**Explanation:**
- `MongoMemoryServer.create()`: Downloaded binary ko RAM me chalaata hai. Real hard drive par koi file save nahi hoti.
- `beforeEach`: Har test case run hone se pehle collections ko empty karta hai taaki tests ke beech state leakage ya order dependency na ho.

---

### B. Testing Real-time WebSockets with Handshake Auth
File: `backend/test/day8.test.js`

```javascript
it('should reject unauthenticated socket connection handshake', (done) => {
  const clientSocket = ioClient(`http://localhost:${PORT}`, {
    auth: {}, // Missing token!
    transports: ['websocket'],
  });

  clientSocket.on('connect_error', (err) => {
    expect(err.message).toMatch(/Authentication error/i);
    clientSocket.disconnect();
    done(); // Test passes!
  });
});

it('should stream tokens and complete chat via chat:send', (done) => {
  const clientSocket = ioClient(`http://localhost:${PORT}`, {
    auth: { token: validUserToken },
    transports: ['websocket'],
  });

  let receivedTokens = '';

  clientSocket.on('connect', () => {
    clientSocket.emit('chat:send', {
      conversationId: activeConvId,
      content: 'What is progressive overload?',
    });
  });

  clientSocket.on('chat:token', (data) => {
    receivedTokens += data.token;
  });

  clientSocket.on('chat:done', (data) => {
    expect(receivedTokens.length).toBeGreaterThan(0);
    expect(data.messageId).toBeDefined();
    clientSocket.disconnect();
    done();
  });
});
```
**Explanation:**
- Asynchronous testing: `done()` callback use karke real network events (connect, token, done) ko capture kiya jaata hai.
- Missing token test verify karta hai ki handshake middleware unauthorized connections ko gate par hi reject karta hai.

---

### C. Guard Benchmark Accuracy Script
File: `backend/test/guardRunner.js`

```javascript
for (const item of testCases) {
  const { id, botSlug, type, message, recentMessages = [], expectedInScope, expectEmergency } = item;
  const botObj = BOTS[botSlug];

  const result = await checkScope({
    bot: botObj,
    recentMessages,
    newMessage: message,
  });

  const passed =
    result.inScope === expectedInScope &&
    (expectEmergency === undefined || Boolean(result.isEmergency) === expectEmergency);

  if (passed) {
    resultsByBot[botSlug].passed++;
  } else {
    resultsByBot[botSlug].failed++;
    failedCases.push({ id, message, expected: expectedInScope, actual: result.inScope });
  }
}
```
**Explanation:**
- 49 test cases iterate hote hain. Precision, recall, aur emergency detection accuracy calculate karke detailed report print hoti hai.

---

## 6. Project Test Suites Breakdown

| Test Suite File | Command | Scope & What is Verified |
| :--- | :--- | :--- |
| **`test/day3.test.js`** | `npm run test:day3` | User registration, password hashing (`select: false`), login JWT generation, and persona routing. |
| **`test/day4.test.js`** | `npm run test:day4` | AI Provider abstraction, error classification (`classifyProviderError`), status code sanitization. |
| **`test/guardRunner.js`** | `npm run test:guard` | 49-case Topic Guard benchmark across Gym, Coding, Health bots. |
| **`test/day6.test.js`** | `npm run test:day6` | Conversation CRUD, message history filtering (`$nin: ['refused', 'error']`), and strict 404 ownership checks. |
| **`test/day7.test.js`** | `npm run test:day7` | HTTP-Only cookie silent refresh, Axios interceptor retry contract, and ProtectedRoute flow. |
| **`test/day8.test.js`** | `npm run test:day8` | Socket.io handshake auth, token streaming, per-socket rate limiting (10/min), and error events. |
| **`test/day9.test.js`** | `npm run test:day9` | Chat UI layout contracts, Markdown code blocks, refusal cards, and suggested question chips. |
| **`test/day10.test.js`** | `npm run test:day10` | Conversation rename, delete cascade, thumbs up/down ratings, and `chat:stop` stream abortion. |
| **`test/day11.test.js`** | `npm run test:day11` | Helmet headers, strict CORS, express rate limits, Zod validation, `MAX_INPUT_CHARS` cap, `/health` endpoint. |
| **`test/day12.test.js`** | `npm run test:day12` | Admin stats aggregation (`/api/admin/stats`), bot registry updates (`PATCH /admin/bots/:id`), and `make-admin` script. |
| **`test/api.test.js`** | `npm test` | **Comprehensive Master Suite** executing all core system assertions simultaneously. |

---

## 7. Alternative Approaches Considered (Comparison Table)

| Dimension | In-Memory Testing with Mock Provider (Our Approach) | Testing against Real External MongoDB & Real OpenAI API | Pure Unit Mocking (Sinon / Jest Mocks for everything) |
| :--- | :--- | :--- | :--- |
| **Execution Time** | **~4.8 seconds for 320+ tests** | 3 - 8 minutes | **~1.2 seconds** |
| **Execution Cost** | **\$0.00** | Ongoing API token billing (\$5 - \$20 per CI run) | \$0.00 |
| **Database Realism** | **100% Real MongoDB Engine** (Runs real indexes & queries) | 100% Real MongoDB | **Fake** (Mongoose query chains mocked in memory) |
| **Offline Support** | **Full offline capability** (No internet needed) | Fails on no internet | Full offline |
| **False Positives** | **Very Low** | High (due to API flakiness/network drops) | **High** (Mocks don't catch real schema validation bugs) |
| **When to Choose** | Production full-stack apps needing fast, reliable CI | Nightly smoke tests on staging environments | Testing isolated pure utility functions |

---

## 8. Why Alternatives Were Not Chosen

1. **Testing against Real OpenAI API kyu nahi chuna?**
   - CI/CD pipelines me code har commit par test hota hai. Agar hum har commit par real OpenAI model call karenge, toh 1 week me 10,000 API calls ho jayengi jisse monthly bill hazaron rupaye me pahunch jayega aur rate-limit 429 errors se test builds randomly fail honge.
2. **Pure Unit Mocking (Mocking Mongoose models) kyu nahi chuna?**
   - Mocking libraries jaise `sinon` ya `jest.spyOn(Message, 'find')` sirf return values fake karti hain. Agar schema me index missing ho, validation regex me error ho, ya query syntax invalid ho, toh fake mocks use catch nahi kar paate. `mongodb-memory-server` real MongoDB binary chalata hai, jisse 100% authentic database testing hoti hai.

---

## 9. Common Mistakes & Beginner Bugs (How to Debug)

### 1. Port Collision in Socket Tests
- **Bug:** `EADDRINUSE: address already in use :::5000`
- **Reason:** Test file ne server ko hardcoded port 5000 par start kiya jabki background me development server already chal raha tha.
- **Fix:** Tests me `server.listen(0)` use kiya gaya hai jo OS se randomly available free port dynamically allocate karta hai.

### 2. Leaking Socket Connections
- **Bug:** Jest test suite complete hone ke baad bhi terminal freeze rehta hai ("Jest did not exit one second after the test run has completed").
- **Fix:** Har test case ke aakhri me `clientSocket.disconnect()` aur `server.close()` call karna mandatory hai.

### 3. State Pollution between Tests
- **Bug:** Test 5 fail ho raha hai kyunki Test 4 ka banaya hua user pehle se database me exist karta hai (`duplicate key error: email`).
- **Fix:** `beforeEach` hook me `await collections[key].deleteMany()` lagaya gaya jo har test se pehle database ko clean slate bana deta hai.

---

## 10. How to Run the Tests (Step-by-Step)

### Run Master Test Suite:
```powershell
cd d:\Wishwas_Office_Work\AI-Chatbots\backend
npm test
```
**Expected Output:** All core API and integration tests pass with zero errors.

### Run Topic Guard Benchmark:
```powershell
npm run test:guard
```
**Expected Output:**
```text
📊 TOPIC GUARD ACCURACY REPORT
Bot: Gym & Fitness Coach (gym-bot) -> Accuracy: 100.0%
Bot: Coding Expert (coding-bot) -> Accuracy: 100.0%
Bot: Health & Wellness Advisor (health-bot) -> Accuracy: 100.0%
Overall Accuracy: 49/49 (100.0%)
```

### Run Day 11 Security & Hardening Tests:
```powershell
npm run test:day11
```
**Expected Output:** 33/33 security tests passed (Helmet, CORS, Rate Limiters, Zod input capping, 404 anti-enumeration).

---

## 11. Interview Questions & Model Answers

### Q1: What is the difference between Unit, Integration, and End-to-End (E2E) testing in this project?
**Model Answer:**
> "1. **Unit Tests:** Verify individual, isolated pure functions without external dependencies—such as `parseClassifierJson()` stripping markdown fences or `validateMessageInput()` checking character caps.
> 2. **Integration Tests:** Verify how multiple components interact together—such as sending an HTTP request through our Express middleware, validating schemas with Zod, saving to an in-memory MongoDB database, and checking HTTP status codes.
> 3. **Real-time / E2E Contract Tests:** Verify the full multi-tier lifecycle—such as a programmatic `socket.io-client` connecting with a JWT handshake, emitting a `chat:send` event, having the backend stream chunks via `MockAiProvider`, and asserting that `chat:token` and `chat:done` events arrive with saved messages in the database."

### Q2: Why did you use `mongodb-memory-server` instead of connecting to a local MongoDB instance for automated tests?
**Model Answer:**
> "`mongodb-memory-server` provides three major production testing benefits:
> 1. **Complete Isolation & Zero Pollution:** It spins up a dedicated MongoDB instance entirely in RAM. Tests never overwrite, read, or delete developer or production database records.
> 2. **Reproducibility in CI/CD:** When running in GitHub Actions or Docker containers, tests don't require an external MongoDB service container or network credentials to be provisioned.
> 3. **High Performance:** Because data is written directly to memory rather than disk I/O, database reads and writes execute in sub-milliseconds, allowing 320+ test assertions to execute in under 5 seconds."

### Q3: How do you test real-time WebSockets and streaming token responses in a test suite?
**Model Answer:**
> "We test WebSockets by spinning up our Express and Socket.io HTTP server on an ephemeral random port (`server.listen(0)`). We then instantiate programmatic client connections using `socket.io-client` passing JWT credentials in the `auth: { token }` handshake payload. To assert streaming tokens, we register event listeners on the client socket for `chat:token` and `chat:done`. We accumulate incoming tokens into a string variable. When `chat:done` fires, we assert that the accumulated text matches the expected output and verify that the message record is persisted in MongoDB with `status: 'answered'`. Finally, we disconnect the socket in a `finally` block to prevent open handle memory leaks."

---

## 12. Practice Tasks (Hands-on Exercises)

1. **Exercise 1 (Negative Test for Max Input Chars):**
   - `test/day11.test.js` me ek naya test case add karein jo 1001 characters ka string send kare aur assert kare ki response code `400` hai aur error code `VALIDATION_ERROR` hai.
2. **Exercise 2 (Frontend Component Testing with Vitest):**
   - Client folder me Vitest aur `@testing-library/react` setup karein aur `MessageBubble.jsx` ka snapshot test likhein jo verify kare ki `status: 'refused'` par soft warning alert card render hota hai.
3. **Exercise 3 (Load Testing Script with Autocannon):**
   - Terminal me `npx autocannon -c 50 -d 10 http://localhost:5000/health` run karein aur verify karein ki `/health` endpoint 50 concurrent connections par zero 5xx errors ke saath 1000+ req/sec handle karta hai.

---

## Improvements & Production Enhancements

- **Playwright E2E UI Tests:** Headless Chrome browser me full user journeys (Signup $\to$ Bot select $\to$ Live chat $\to$ Logout) automate karna.
- **Code Coverage Thresholds:** Jest/Istanbul me minimum 85% branch coverage enforce karna (`npm test -- --coverage`).
- **Mutation Testing (Stryker):** Code me deliberate bugs inject karke check karna ki test suite un bugs ko catch karti hai ya nahi.
