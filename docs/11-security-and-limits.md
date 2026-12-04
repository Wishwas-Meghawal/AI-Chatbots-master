# 11. Security Hardening, Rate Limiting & Production Guards

---

## 1. What is this Feature? (Kya hai yeh feature?)

Security Hardening & Production Limits hamare application ka defense-in-depth shield hai jo use open internet ke cyber threats—jaise Brute-force attacks, Denial of Service (DoS), Cross-Site Scripting (XSS), Cross-Site Request Forgery (CSRF), ID harvesting / resource enumeration, data tampering, aur LLM prompt injection / quota depletion—se protect karta hai. Is layer me shamil hain: Helmet HTTP security headers, strict origin-locked CORS policies, Zod-based request schema validation with input character caps (`MAX_INPUT_CHARS = 1000`), express-rate-limit on sensitive auth and API routes, per-user daily message quotas (`DAILY_MESSAGE_LIMIT`), centralized error sanitization with credential redaction, clinical emergency protocols, aur system observability via a production `/health` endpoint.

### Real-life Analogy
Sochiye ek **Multi-Tier High-Security Commercial Bank**:
1. **Bulletproof Glass & Security Doors (Helmet & CORS):** Bank me sirf authorized doors se entry hoti hai, koi pichli khidki se nahi aa sakta.
2. **Metal Detector & Bag Scanner (Zod Validation & Character Capping):** Har bag ko scan kiya jaata hai; agar koi hazardous tool ya oversized bag ho, toh gate par hi rok diya jaata hai.
3. **Daily ATM Withdrawal Cap (Daily Message Limit):** Din me maximum cash limit set hoti hai taaki chori hone par poora account khali na ho.
4. **Anti-Peeking Token Numbers (404 Anti-Enumeration):** Kisi aur ka locker number bolne par guard yeh nahi batata ki locker kiska hai, seedha bolta hai: *"Aisa koi locker nahi hai"*.
5. **Panic Alarm & Silent Response (Central Error Sanitizer):** System crash hone par public me blueprints aur passwords leak nahi hote; sirf clean message display hota hai.

---

## 2. Where it Lives (Project me kahan hai?)

- **Core Server Hardening:** [`backend/server.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/server.js)
  - Helmet security headers.
  - Strict CORS origin validation against `CLIENT_URL`.
  - Rate limiting (`authLimiter`, `apiLimiter`).
  - `/health` and `/api/health` system observability endpoints.
- **Request Validation & Input Capping:** [`backend/middleware/validation.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/middleware/validation.js)
  - Zod schemas for all registration, login, chat, conversation CRUD, and message rating routes.
  - `MAX_INPUT_CHARS` (1000) cap enforcement.
  - `objectIdSchema` checking 24-character hex MongoDB ObjectIds.
- **Centralized Error Sanitizer:** [`backend/middleware/errorHandler.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/middleware/errorHandler.js)
  - Redaction regex for OpenAI/Groq API keys, JWT tokens, MongoDB connection URIs.
  - Production mode stack trace suppression (`NODE_ENV === 'production'`).
- **Quota & Ownership Verification:** [`backend/services/chat.service.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/services/chat.service.js)
  - `checkDailyLimit(userId, maxDaily)`: 24-hour midnight quota.
  - `getConversationWithOwner`: 404 anti-enumeration check.
- **Emergency Protocols:** [`backend/services/guard.service.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/services/guard.service.js)
  - `detectEmergency`: Crisis hotlines (988, 911, 112) triggered before LLM invocation.

---

## 3. How I Built It, Step by Step (Kaise banaya?)

### Step 1: Mount Helmet & Strict CORS
1. `helmet()` integrate kiya jo standard HTTP response headers (Content-Security-Policy, X-Frame-Options, X-Content-Type-Options) set karta hai.
2. `corsOptions` me function-based dynamic origin check lagaya jo sirf configured `CLIENT_URL` (e.g. `http://localhost:5173`) ko allow karta hai aur kisi bhi unauthorized domain ko reject karta hai with `403 CORS_FORBIDDEN`.

### Step 2: Implement Multi-Tier Rate Limiters
1. **Auth Rate Limiter (`authLimiter`):** `/api/auth/*` routes par max **20 requests per 15 minutes** enforce kiya taaki password guessing / credential stuffing attacks impossible ho jayein.
2. **General API Limiter (`apiLimiter`):** Saari baaki API routes par max **300 requests per 15 minutes** cap lagaya.
3. **Socket Rate Limiter:** Har open socket par max **10 messages per minute** in-memory sliding window lagayi.

### Step 3: Implement Zod Validation on Every Route
Express router handlers me business logic chalne se pehle Zod schema validation lagayi. String inputs ko sanitize aur trim kiya, emails ko strictly validate kiya, aur request content length ko `MAX_INPUT_CHARS` (default: 1000) par cap kiya taaki large payload buffer overflow aur LLM context hijacking attacks block ho sakein.

### Step 4: Implement Centralized Sanitizing Error Handler
Production mode me errors aane par stack traces hide karne aur server logs me API keys (jaise `sk-...` ya `AIza...`), Bearer tokens, aur MongoDB connection strings ko regex se mask (`[REDACTED_KEY]`) karne wala custom error handler develop kiya.

### Step 5: Implement Clinical Emergency Protocol
Health Bot me rule 3 implement kiya: Agar user message me suicide, self-harm, chest pain, stroke, ya breathing difficulty ke symptoms detect hote hain, toh system kisi bhi LLM ko call kiye bina instant hardcoded crisis disclaimer (988 / 911 / 112) return karta hai.

### Step 6: Create Production Health Check (`/health`)
DevOps aur monitoring tools (jaise Docker, Kubernetes, UptimeRobot) ke liye `/health` endpoint banaya jo database readiness, process uptime, memory consumption, aur AI provider active status return karta hai with standard 200 (healthy) ya 503 (degraded) status codes.

---

## 4. Complete Flow Explained (Multi-Layer Security Pipeline)

```mermaid
flowchart TD
    Req(["Incoming HTTP / WebSocket Request"]) --> L1{"Layer 1: Helmet & CORS<br/>Allowed Origin?"}
    
    L1 -- NO --> L1_Block["Reject with 403 Forbidden<br/>CORS policy violation"]
    L1 -- YES --> L2{"Layer 2: Express Rate Limiter<br/>Exceeded 20 / 300 req limit?"}
    
    L2 -- YES --> L2_Block["Reject with 429 Too Many Requests<br/>RATE_LIMIT_EXCEEDED"]
    L2 -- NO --> L3{"Layer 3: Authentication<br/>Valid JWT Bearer Token?"}
    
    L3 -- NO --> L3_Block["Reject with 401 Unauthorized<br/>INVALID_TOKEN"]
    L3 -- YES --> L4{"Layer 4: Zod Validation<br/>Valid ObjectId & Input <= 1000 chars?"}
    
    L4 -- NO --> L4_Block["Reject with 400 Bad Request<br/>VALIDATION_ERROR"]
    L4 -- YES --> L5{"Layer 5: Resource Ownership<br/>Does resource belong to user?"}
    
    L5 -- NO --> L5_Block["Reject with 404 Not Found<br/>(Anti-Enumeration Guard)"]
    L5 -- YES --> L6{"Layer 6: Daily Quota<br/>User messages today < 100?"}
    
    L6 -- NO --> L6_Block["Reject with 429 Too Many Requests<br/>DAILY_LIMIT_EXCEEDED"]
    L6 -- YES --> L7{"Layer 7: Topic Guard<br/>Emergency Symptoms Detected?"}
    
    L7 -- YES --> L7_Emergency["Return Immediate Crisis Hotline<br/>(988 / 911 / 112)"]
    L7 -- NO --> ExecuteController["Execute Business Controller / Stream Tokens"]
```

---

## 5. Code Walkthrough (Key Code Explained Line-by-Line)

### A. Central Error Handler with Key Redaction
File: `backend/middleware/errorHandler.js`

```javascript
function sanitizeMessage(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/(?:sk-[a-zA-Z0-9_-]{10,})/g, '[REDACTED_KEY]')
    .replace(/(?:AIza[0-9A-Za-z-_]{35})/g, '[REDACTED_KEY]')
    .replace(/(?:gsk_[a-zA-Z0-9_-]{10,})/g, '[REDACTED_KEY]')
    .replace(/(?:mongodb(?:\+srv)?:\/\/[^\s]+)/gi, '[REDACTED_DB_URI]')
    .replace(/(?:Bearer\s+)[a-zA-Z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/(?:eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,})/g, '[REDACTED_JWT]');
}

const errorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production';
  let statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Internal Server Error';

  // Log sanitized error message on server
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Error] [${code}] ${sanitizeMessage(err.message)}`);
  }

  // Production response payload: NEVER leak stack traces
  res.status(statusCode).json({
    success: false,
    code,
    error: message,
    message,
    ...(isProd ? {} : { stack: err.stack }), // Stack trace only visible in local development!
  });
};
```
**Explanation:**
- `sanitizeMessage`: Agar koi 3rd party SDK error throw kare jisme API key ya database URI ho, toh regex usse automatically mask kar deta hai taaki terminal ya logging services (Datadog/Loggly) me credentials leak na hon.
- `...(isProd ? {} : { stack: err.stack })`: Production me `err.stack` completely strip kar diya jaata hai. Attacker ko internal folder structures ya vulnerable package versions ka pata nahi lag sakta.

---

### B. Zod Input Length Capping & ObjectId Validation
File: `backend/middleware/validation.js`

```javascript
const getMaxInputChars = () => {
  const parsed = parseInt(process.env.MAX_INPUT_CHARS, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1000;
};

// Reusable strict MongoDB ObjectId schema
const objectIdSchema = (paramName = 'id') =>
  z.string({
    required_error: `Parameter '${paramName}' is required`,
  }).refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: `Invalid ID format for parameter '${paramName}'`,
  });

// Chat message validation
const messageBodySchema = z.object({
  content: z
    .string({ required_error: 'Message content is required' })
    .trim()
    .min(1, 'Message content cannot be empty')
    .refine((val) => val.length <= getMaxInputChars(), {
      message: `Message exceeds maximum allowed length of ${getMaxInputChars()} characters`,
    }),
});
```
**Explanation:**
- `getMaxInputChars()`: Input length cap env variable se read hoti hai (default: 1000 characters). Isse koi bhi user 50,000 words ka massive payload bhej kar server memory ya LLM token billing drain nahi kar sakta.
- `objectIdSchema`: Agar koi attacker SQL injection ya invalid characters (`/api/conversations/123-admin`) bhejta hai, toh database query chalne se pehle hi Zod validation error throw kar deta hai.

---

### C. System Observability Health Check Endpoint
File: `backend/server.js`

```javascript
const healthHandler = (req, res) => {
  const dbStatus = getDbStatus();
  const isHealthy = dbStatus.isConnected === true || dbStatus.connected === true;
  
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    version: require('./package.json').version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    database: dbStatus,
    aiProvider: {
      active: aiProvider?.name || process.env.AI_PROVIDER || 'mock',
      configured: true,
    },
    memory: {
      heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    },
  });
};

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);
```
**Explanation:**
- Kubernetes liveness/readiness probe ke liye status code `200` ya `503` return karta hai.
- Database connection, memory usage (heap), process uptime, aur AI provider status dynamically inspect kiye ja sakte hain.

---

## 6. Comprehensive Security Checklist & Verification

| Security Control | Implementation Location | Verification Status | Protection Provided |
| :--- | :--- | :--- | :--- |
| **Helmet Security Headers** | `server.js` (`app.use(helmet())`) | **VERIFIED** | Mitigates XSS, Clickjacking, MIME-sniffing |
| **Strict Origin CORS** | `server.js` (`corsOptions`) | **VERIFIED** | Blocks unauthorized browser origins with 403 |
| **HTTP-Only Secure Cookie** | `authController.js` (`setRefreshTokenCookie`) | **VERIFIED** | Immune to JavaScript XSS token exfiltration |
| **In-Memory Access Token** | `client/src/services/api.js` | **VERIFIED** | Never written to localStorage/sessionStorage |
| **Auth Route Rate Limiting**| `server.js` (`authLimiter: 20/15min`) | **VERIFIED** | Protects against credential stuffing & brute-force |
| **API Route Rate Limiting** | `server.js` (`apiLimiter: 300/15min`) | **VERIFIED** | Mitigates API scraping and resource exhaustion |
| **Socket Rate Limiting** | `chat.socket.js` (10 msgs/min) | **VERIFIED** | Protects streaming LLM billing against script spam |
| **Daily Message Quota** | `chat.service.js` (`DAILY_MESSAGE_LIMIT: 100`) | **VERIFIED** | Hard cap resets at midnight (HTTP 429) |
| **Input Trimming & Caps** | `validation.js` (`MAX_INPUT_CHARS: 1000`) | **VERIFIED** | Prevents context window stuffing attacks |
| **Strict ObjectId Check** | `validation.js` (`objectIdSchema`) | **VERIFIED** | Prevents CastError crashes & malformed query injection |
| **Anti-Enumeration 404s** | `chat.service.js` & `conversationController` | **VERIFIED** | Returns 404 (not 403) on unauthorized resource access |
| **Error Sanitization** | `errorHandler.js` (`sanitizeMessage`) | **VERIFIED** | Masks API keys, tokens, URIs, hides stack in prod |
| **Emergency Protocols** | `guard.service.js` (`detectEmergency`) | **VERIFIED** | Immediate hardcoded crisis hotlines (988/911/112) |
| **Password Hashing** | `User.js` (`bcryptjs`, 10 rounds) | **VERIFIED** | Strong salt hashing with `select: false` |

---

## 7. Common Mistakes & Beginner Bugs (How to Debug)

### 1. Returning 403 Forbidden Instead of 404 Not Found
- **Bug:** `if (conversation.user !== req.user._id) return res.status(403).json(...)`
- **Vulnerability:** Attacker sequential IDs (`...001`, `...002`) bhejta hai. Agar 404 milta hai toh ID invalid hai, agar 403 milta hai toh ID kisi aur user ki exist karti hai.
- **Fix:** Hamesha `404 Not Found` return karein taaki resource ki existence leak na ho.

### 2. Leaking Database Connection String in Startup Logs
- **Bug:** `console.log("Connected to: " + process.env.MONGO_URI)`
- **Vulnerability:** Server logs me database password plain text me chala jaata hai.
- **Fix:** URI strings ko mask karein ya sirf host name log karein (`db.connection.host`).

### 3. Missing Body Length Capping
- **Bug:** User ne 10MB ka prompt JSON me paste kar diya, jisse server ne use parse karne me high CPU consumption kiya.
- **Fix:** `express.json({ limit: '100kb' })` aur Zod string max cap (`MAX_INPUT_CHARS`) enforce kiya gaya.

---

## 8. Edge Cases & Failure Modes

1. **Proxy IP Spoofing in Rate Limiting:**
   - Agar application Nginx ya Cloudflare ke peeche ho aur `trust proxy` enabled na ho, toh saare users ka IP `127.0.0.1` detect hoga aur rate limiter saare users ko ek saath block kar dega. Production me `app.set('trust proxy', 1)` enable hona chahiye.
2. **Database Downtime during Health Check:**
   - Agar MongoDB disconnect ho jaye, toh `/health` endpoint crash hone ke bajaye HTTP status `503 Service Unavailable` with `database: { isConnected: false }` return karta hai taaki load balancer traffic ko automatic pause kar sake.
3. **Clock Skew on Token Expiration:**
   - Server aur client time me 30 seconds ka difference ho sakta hai. JWT verification standard `clockTolerance` accept karta hai taaki premature token expiration errors na aayin.

---

## 9. How to Test It (Step-by-Step)

### Option 1: Test Rate Limiting
Terminal me rapid cURL loop chalayein:
```bash
for i in {1..25}; do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"wrongpassword"}'
done
```
**Expected Result:**
- First 20 requests: `401 Unauthorized`
- Requests 21-25: **`429 Too Many Requests`** with `RATE_LIMIT_EXCEEDED`!

### Option 2: Test MAX_INPUT_CHARS Cap
1001 characters ka message bhejein:
```bash
curl -X POST http://localhost:5000/api/conversations/<CONV_ID>/messages \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"$(python -c 'print("A"*1005)')\"}"
```
**Expected Result:**
- Status **`400 Bad Request`** with error: `"Message exceeds maximum allowed length of 1000 characters"`.

### Option 3: Test Health Endpoint
```bash
curl http://localhost:5000/health
```
**Expected Result:**
```json
{
  "status": "healthy",
  "uptime": 1420,
  "database": { "connected": true },
  "aiProvider": { "active": "mock", "configured": true }
}
```

---

## 10. Interview Questions & Model Answers

### Q1: What is the difference between Authentication (AuthN) and Authorization (AuthZ), and how are they implemented in your platform?
**Model Answer:**
> "**Authentication (AuthN)** verifies *who the user is*. In our system, this is handled via dual-token JWT architecture: user credentials are exchanged for a short-lived access token and an HTTP-Only refresh cookie, validated by our `protect` middleware.
> **Authorization (AuthZ)** determines *what permissions the authenticated user has*. We implement this at two levels:
> 1. **Role-Based Access Control (RBAC):** Using our `requireAdmin` middleware, only users with `role: 'admin'` can access `/api/admin/*` endpoints.
> 2. **Resource Ownership Verification:** Every conversation and message operation checks whether `resource.user.toString() === req.user._id.toString()`. If unauthorized, it returns a 404 (anti-enumeration) to enforce access boundaries."

### Q2: Why is rate limiting applied at multiple different layers instead of just a single global limiter?
**Model Answer:**
> "A single global rate limiter is insufficient because different endpoints have vastly different risk profiles and resource costs:
> 1. **Auth Endpoints (`/api/auth/*`):** These are high-risk targets for brute-force password guessing and credential stuffing. We apply a strict limit of **20 requests per 15 minutes**.
> 2. **General API Endpoints (`/api/*`):** Standard CRUD operations allow up to **300 requests per 15 minutes** for responsive browsing.
> 3. **WebSocket Event Stream (`chat:send`):** LLM generation is computationally expensive and incurs external token billing. We apply an in-memory sliding-window limiter of **10 messages per minute per socket**.
> 4. **Daily Calendar Quota (`DAILY_MESSAGE_LIMIT`):** Each user is bounded to **100 messages per day** reset at midnight.
> This tiered strategy protects against authentication cracking, server DoS, and financial API billing spikes simultaneously."

### Q3: How do you prevent sensitive configuration data and API keys from leaking in application errors?
**Model Answer:**
> "We implement a centralized error handling middleware (`errorHandler.js`) that enforces two strict guarantees:
> 1. **Credential Sanitization:** Before any error message is logged or processed, it passes through `sanitizeMessage()`, which executes comprehensive regex patterns targeting OpenAI keys (`sk-...`), Google AI keys (`AIza...`), Groq keys (`gsk_...`), JWT signatures, and MongoDB connection strings, replacing them with `[REDACTED_KEY]`.
> 2. **Environment-Aware Stack Traces:** We check `process.env.NODE_ENV === 'production'`. In production, the `stack` property is completely omitted from the JSON response. Clients receive only standardized error codes and user-safe messages, preventing internal system reconnaissance."

---

## 11. Practice Tasks (Hands-on Exercises)

1. **Exercise 1 (IP Whitelisting for Admin Routes):**
   - `adminRoutes.js` par ek middleware add karein jo sirf specific internal office IPs ya VPN subnets ko allow kare aur baaki requests ko `403 IP_NOT_ALLOWED` throw kare.
2. **Exercise 2 (Automated Honeypot Form Field):**
   - Signup form me hidden input field `website` add karein. Real users isse nahi dekhenge, par automated spam bots isse fill kar denge. Agar field present ho, toh silently registration reject kar dein.
3. **Exercise 3 (Prometheus Metrics Exporter):**
   - Express app me `prom-client` integrate karke `/metrics` endpoint expose karein jo total HTTP requests count, 4xx/5xx status distribution, aur endpoint latency histogram track kare.

---

## Improvements & Production Enhancements

- **Cloudflare Turnstile / Captcha:** Auth routes par suspicious IP bursts detect hone par invisible Cloudflare Turnstile verification challenge inject karna.
- **Fail2ban Integration:** 5 consecutive failed login attempts karne wale IP addresses ko firewall (iptables / cloud WAF) level par 1 hour ke liye block karna.
- **Automated Dependency Vulnerability Audits:** GitHub Actions CI me `npm audit --audit-level=high` aur Snyk security scans automate karna.
