# 01 - Setup, Environment & Configuration Architecture

## 1. What is this Feature (1 Simple Paragraph + Real-Life Analogy)

**Environment & Setup Architecture** kisi bhi modern full-stack web application ki foundation hoti hai, jo environment-specific configurations (jaise database connection URIs, JWT signing secrets, API keys, allowed CORS origins aur AI model names) ko secure tarike se manage karti hai bina kisi sensitive code ko hardcode kiye. Hamara project Twelve-Factor App methodology follow karta hai: configuration source code se strictly alag rehti hai, `.env.example` ke zariye clear contract provide karti hai, aur runtime par dynamic fallback defaults ke sath gracefully initialize hoti hai.

### Real-Life Analogy (Electrical Socket & Adapters)
Socho aap ek universal international travel adapter use kar rahe ho. Aapka laptop charger (hamara source code) same rehta hai, lekin aap jis country me travel karte ho (Development, Staging, ya Production environment), aap wahan ka specific plug adapter (environment variables) lagate ho. Agar aap switchboard me direct wire jod doge (hardcoding API keys in code), toh aag lagne ka khatra hota hai (security breach). Isliye environment file ek safe adapter ki tarah kaam karti hai.

---

## 2. Where It Lives (Exact File Paths in My Project)

- Backend environment template: [backend/.env.example](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/.env.example)
- Backend local variables: [backend/.env](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/.env)
- Backend database configuration: [backend/config/db.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/config/db.js)
- Backend dependencies & scripts: [backend/package.json](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/package.json)
- Client environment template: [client/.env.example](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/.env.example)
- Client Vite configuration: [client/vite.config.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/vite.config.js)
- Client Tailwind styling: [client/tailwind.config.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/tailwind.config.js)

---

## 3. How I Built It, Step by Step

### Step 1: Initialize Backend & Install Dependencies
Backend root directory me `npm init -y` ke baad required runtime dependencies install ki:
```powershell
npm --prefix backend install express mongoose dotenv cors helmet express-rate-limit bcryptjs jsonwebtoken morgan socket.io zod
npm --prefix backend install -D mongodb-memory-server socket.io-client
```

### Step 2: Define Environment Variables in `.env.example`
Har sensitive parameter ko categorize karke `.env.example` me document kiya:
```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/chatbot_db

# Auth & Secrets
JWT_SECRET=super_secret_jwt_key_min32chars
JWT_EXPIRE=7d
REFRESH_TOKEN_SECRET=super_secret_refresh_key_min32chars

# CORS
CLIENT_URL=http://localhost:3000

# Quota & Guard
DAILY_MESSAGE_LIMIT=100
MAX_INPUT_CHARS=1000

# AI Provider Configuration
AI_PROVIDER=mock
AI_API_KEY=your_key_here
AI_MAIN_MODEL=gpt-4o-mini
AI_CLASSIFIER_MODEL=gpt-4o-mini
MAX_OUTPUT_TOKENS=1024
```

### Step 3: Implement Database Connection with Event Listeners
[backend/config/db.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/config/db.js) me Mongoose connection function banaya jo auto-retry aur connection state monitoring (`isConnected`, `readyState`) provide karta hai.

### Step 4: Setup Client with Vite & Tailwind CSS
Client folder me React Vite setup kiya aur Tailwind CSS ko class-based dark mode ke sath configure kiya:
```powershell
npm --prefix client install react react-dom react-router-dom axios lucide-react recharts react-markdown remark-gfm
npm --prefix client install -D tailwindcss postcss autoprefixer
```

---

## 4. Complete Configuration & Startup Flow

```mermaid
flowchart TD
    Start([Server Process Starts]) --> Dotenv[dotenv.config loads backend/.env]
    Dotenv --> EnvCheck{Are critical envs present?}
    EnvCheck -- Fallback Used --> Defaults[Apply Safe Defaults e.g. Port 5000, Mock AI]
    EnvCheck -- Defined --> ConnectDB[connectDB called with MONGO_URI]
    
    ConnectDB --> MongoState{MongoDB Connected?}
    MongoState -- Yes --> SeedBots[Bot.seedDefaultBots seeds Gym, Code, Health]
    MongoState -- No --> LogWarn[Log warning & keep server alive for healthcheck]
    
    SeedBots --> MountMW[Mount Helmet, CORS CLIENT_URL, RateLimiters]
    LogWarn --> MountMW
    MountMW --> SocketInit[Initialize Socket.io with allowed origins]
    SocketInit --> Listen[server.listen on PORT]
    
    subgraph ClientBoot ["Client (Vite Boot)"]
        ViteStart[Vite reads import.meta.env] --> AxiosBase[Axios sets baseURL from VITE_API_URL]
        AxiosBase --> RenderApp[React renders AuthProvider & ThemeProvider]
    end
```

---

## 5. Code Walkthrough: Key Configuration Code

### Database Connection & Status Tracker (`backend/config/db.js`)
```javascript
// backend/config/db.js
const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async (uri) => {
  // Safe fallback to local MongoDB if environment variable is not passed
  const mongoUri = uri || process.env.MONGO_URI || 'mongodb://localhost:27017/chatbot_db';

  if (isConnected) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000, // Fails fast in 5s if DB is unreachable
    });

    isConnected = conn.connections[0].readyState === 1;
    console.log(`[DB] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn.connection;
  } catch (error) {
    console.error(`[DB] MongoDB Connection Error: ${error.message}`);
    // In production, exit on initial database failure.
    // In dev, keep process alive so health check reports degraded status.
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    return null;
  }
};

// Real-time lifecycle event listeners
mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[DB] MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  isConnected = true;
  console.log('[DB] MongoDB reconnected');
});

const getDbStatus = () => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const stateCode = mongoose.connection.readyState;
  const isConn = stateCode === 1;
  return {
    state: states[stateCode] || 'unknown',
    isConnected: isConn,
    connected: isConn,
    readyState: stateCode,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};

module.exports = { connectDB, getDbStatus };
```

#### Line-by-Line Explanation:
- `serverSelectionTimeoutMS: 5000`: Mongoose default timeout 30 seconds hota hai jo server ko hang kar deta hai agar DB down ho. 5 seconds timeout ensures server fails fast.
- `readyState === 1`: MongoDB connection state integer 1 ka matlab active and connected hota hai (0 = disconnected, 2 = connecting, 3 = disconnecting).
- `mongoose.connection.on('disconnected')`: Agar network issue se connection drop ho jaye, flag automatically `false` ho jata hai jo `/health` endpoint ko real-time me reflect karta hai.

---

## 6. The Approach We Used and WHY

1. **`serverSelectionTimeoutMS` Fast Failover**:
   - Agar hum standard connection timeout chhod dete, toh database down hone par har user request 30 seconds tak block rehti. 5 seconds timeout hone par Express server turant structured 503 response de deta hai.
2. **In-Memory MongoDB for Automated Tests (`mongodb-memory-server`)**:
   - Unit aur integration tests chalane ke liye kisi developer ko alag se MongoDB install ya cloud cluster configure karne ki zaroorat nahi hai. Test runner memory me temporary engine spawn karta hai, tests run karta hai, aur instantly destroy kar deta hai.
3. **Prefix Variable Convention (`VITE_`) in Client**:
   - Vite sirf un environment variables ko client bundle me expose karta hai jinke aage `VITE_` prefix hota hai (jaise `VITE_API_URL`). Isse backend ke confidential keys (jaise `JWT_SECRET` ya `AI_API_KEY`) galti se bhi browser code me leak nahi hote.

---

## 7. Alternative Approaches Comparison Table

| Approach | Pros | Cons | When to Choose |
| :--- | :--- | :--- | :--- |
| **`dotenv` + `.env.example` (Current)** | Simple, standard across Node.js community, zero extra cloud cost, works offline. | Manual synchronization between machines; secrets must be copied via secure channels. | **Selected**: Ideal for developer local setup, test automation, and direct containerization. |
| **Cloud Secret Managers (AWS Secrets / Vault)** | Centralized secret rotation, fine-grained IAM permissions, audit logging. | Heavy SDK dependencies, network latency on startup, cost for small apps, requires cloud credentials. | Large enterprise microservices running on AWS/GCP with automated compliance audits. |
| **Hardcoding Defaults in Source Code** | No configuration needed; runs out of the box. | Critical security vulnerability! Secrets get committed to Git history permanently. | Never in production. |

---

## 8. Why Alternatives Were Not Chosen

- **HashiCorp Vault / AWS Parameter Store** is project ke liye overkill hai kyunki local development aur interview evaluation me user ko complex cloud credentials setup karne padte.
- **Hardcoding values** violates Rule 6 of the project ("Never hardcode secrets; use .env and give me a .env.example").

---

## 9. Common Mistakes Beginners Make & How to Debug Them

1. **Committing `.env` to Git**:
   - *Mistake*: Git repo push karne par `.env` file GitHub par public ho jati hai aur bots API keys scrape kar lete hain.
   - *Fix*: Hamesha root `.gitignore` me `.env`, `.env.local`, aur `node_modules` mention karo. Sirf `.env.example` commit karo jisme dummy placeholders hon.
2. **Reading Env Variables Before `dotenv.config()`**:
   - *Mistake*: File ke top par variable initialize karna aur `dotenv.config()` baad me call karna. Result: `process.env.VARIABLE` hamesha `undefined` aata hai.
   - *Fix*: `server.js` ke line 1-5 par sabse pehle `dotenv.config()` call hona chahiye.
3. **CORS Origin Trailing Slash Mismatch**:
   - *Mistake*: `.env` me `CLIENT_URL=http://localhost:3000/` likhna (with trailing slash) jabki browser `Origin: http://localhost:3000` bhejta hai. Result: CORS error block ho jata hai.
   - *Fix*: Hamesha origin ko without trailing slash store karo aur normalization check lagao.

---

## 10. Edge Cases & Failure Modes

- **Missing `MONGO_URI`**: `connectDB` falls back to `mongodb://localhost:27017/chatbot_db`. Agar local MongoDB bhi nahi chal raha, toh app crash nahi hoti (development mode me), balki health check `degraded` return karta hai.
- **Port Conflict (EADDRINUSE)**: Agar port 5000 already occupied hai, `.env` me `PORT=5001` change karke server cleanly start ho sakta hai.
- **AI Keys Not Provided**: Agar user `.env` me koi API key nahi dalta, system automatically `AI_PROVIDER=mock` par switch ho jata hai aur local canned responses ke sath 100% functionality maintain karta hai bina paid keys ke.

---

## 11. How to Test It

1. **Verify Database Health via REST**:
   ```bash
   curl http://localhost:5000/health
   ```
   *Expected Response:*
   ```json
   {
     "status": "healthy",
     "uptime": 120,
     "database": {
       "state": "connected",
       "connected": true
     },
     "aiProvider": {
       "active": "mock",
       "configured": true
     }
   }
   ```
2. **Verify Port Override**:
   Set `PORT=5050` in `backend/.env` and restart. Terminal should output:
   `[Server] Running in development mode on port 5050`.

---

## 12. Interview Questions With Model Answers

### Q1: "What is the Twelve-Factor App recommendation for configuration, and how did you implement it?"
> **Model Answer**: "The third factor of the Twelve-Factor App methodology mandates strict separation of config from code because config varies across deploys (dev, test, prod), but code does not. We implemented this by externalizing all database URIs, signing secrets, rate limits, and model parameters into environment variables loaded via `dotenv`. We provide a tracked `.env.example` as a template while keeping the actual `.env` strictly ignored by Git. On the client, Vite ensures that only variables prefixed with `VITE_` are exposed to the client bundle, preventing backend secret leaks."

### Q2: "How do your automated tests run without requiring a live MongoDB server installed on the machine?"
> **Model Answer**: "We used `mongodb-memory-server` in our test setup (`day1.test.js`, `day11.test.js`, etc.). When a test script runs, it downloads and starts a transient binary of MongoDB running purely in RAM, connects Mongoose to its ephemeral URI, executes all tests against real MongoDB database queries, and shuts it down upon completion. This guarantees reproducible, isolated test runs in CI/CD without polluting a real database."

---

## 13. Practice Tasks

1. **Task 1 - Add Runtime Env Schema Validation**: Use Zod to validate `process.env` at server startup (e.g., ensuring `JWT_SECRET` is at least 32 characters long, otherwise exiting immediately with a friendly error).
2. **Task 2 - Dynamic Port Discovery**: Modify `server.js` so that if `PORT` is busy, it automatically tries `PORT + 1` and logs the new port.
3. **Task 3 - Add Staging Config**: Create a `.env.staging` configuration and add a script `"start:staging": "node --env-file=.env.staging server.js"` in `package.json`.

---

## 14. Improvements

- **Zod Environment Validator**: Add a `backend/config/env.js` file that parses `process.env` through a Zod schema so invalid or missing configuration fails fast with a clean error message before any route or database connection is initialized.
