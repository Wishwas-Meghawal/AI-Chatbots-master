# 00 - Project Overview & System Architecture

## 1. What is this Project (1 Simple Paragraph + Real-Life Analogy)

**Multi-Bot AI Chat Platform** ek production-ready MERN stack application hai jahan ek single platform par alag-alag specialized AI Agents (jaise Gym & Fitness Coach, Senior Coding Expert, Health & Wellness Advisor, aur Creative Storyteller) ke sath user real-time chat kar sakta hai. Is platform ki sabse badi USP ye hai ki ye sirf ek basic ChatGPT wrapper nahi hai; isme **Topic Guard AI classifier** laga hai jo prompt injection ya out-of-scope baaton ko filter karta hai, **token streaming via WebSockets (Socket.io)** provide karta hai, **sliding-window chat history** maintain karta hai, **strict daily quotas** enforce karta hai, aur ek dedicated **Admin Analytics Dashboard** deta hai.

### Real-Life Analogy (Hospital / Multi-Specialty Clinic)
Socho aap ek multi-specialty hospital me jate ho. Wahan ek reception desk hoti hai jo pehle aapka token aur identity verify karti hai (Authentication & JWT). Phir aap jis department me jana chahte ho (Cardiology, Orthopedics, Neurology), aapko specific specialist doctor ke pass bheja jata hai (Specialized Bot Personas). Agar aap orthopedic doctor se puchte ho ki *"mere shares ka portfolio kaisa hai?"*, toh doctor politely refuse kar deta hai aur kehta hai *"main sirf bone health par baat kar sakta hoon"* (Topic Guard Enforcement). Agar koi critical emergency aati hai, toh standard appointment cancel karke turant emergency protocol trigger hota hai (Emergency Notice). Hospital manager ke pass ek dashboard hota hai jahan wo dekhta hai ki kis department me kitne patients aaye aur unka feedback kaisa raha (Admin Analytics).

---

## 2. Where It Lives (Exact File Paths in My Project)

Hamara project 2 primary folders me divide hai: `backend` (Node.js/Express/MongoDB/Socket.io) aur `client` (React/Vite/Tailwind CSS).

- Root server entry point: [server.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/server.js)
- Database configuration: [backend/config/db.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/config/db.js)
- Business models:
  - User model: [backend/models/User.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/User.js)
  - Bot model: [backend/models/Bot.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/Bot.js)
  - Conversation model: [backend/models/Conversation.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/Conversation.js)
  - Message model: [backend/models/Message.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/Message.js)
- Core services:
  - Multi-provider AI engine: [backend/services/aiProvider.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/services/aiProvider.js)
  - Chat orchestration & history: [backend/services/chat.service.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/services/chat.service.js)
  - Topic Guard classifier: [backend/services/guard.service.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/services/guard.service.js)
- Real-time engine:
  - Socket handler: [backend/sockets/chat.socket.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/sockets/chat.socket.js)
- Client application:
  - Vite root: [client/src/App.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/App.jsx)
  - State management: [client/src/context/AuthContext.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/context/AuthContext.jsx) & [client/src/context/ThemeContext.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/context/ThemeContext.jsx)
  - Chat orchestrator hook: [client/src/hooks/useChat.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/hooks/useChat.js)
  - Admin dashboard page: [client/src/pages/Admin.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/pages/Admin.jsx)

---

## 3. Tech Stack With Reason for Each Choice

| Layer | Technology | Reason For Choice | What It Replaces |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | Node.js (v18+) | Non-blocking, event-driven I/O model jo concurrent streaming socket connections ke liye perfect hai. | Thread-per-request servers (jaise standard Apache/PHP) jo long streaming connections me memory exhaust kar dete hain. |
| **Backend Framework** | Express.js (v4.21) | Lightweight, battle-tested middleware ecosystem. Custom guards, rate limiting aur error handling cleanly plug hote hain. | Heavy frameworks (NestJS, Django) jo unnecessary abstraction add karte hain. |
| **Database** | MongoDB (Mongoose v8) | Chat data naturally hierarchical aur semi-structured hota hai (messages, tokens, metadata, dynamic prompts). JSON document model fits effortlessly. | SQL databases (PostgreSQL/MySQL) jahan prompt variations aur flexible metadata ke liye heavy alter migrations lagte. |
| **Real-time Protocol** | Socket.io (v4.8) | Full-duplex WebSocket connection with built-in auto-reconnection, HTTP long-polling fallback, and room management. | Standard HTTP polling (too slow/expensive) or raw WebSockets (missing automatic reconnection, room abstractions & fallback). |
| **AI Abstraction** | Custom Provider Service | Pluggable Factory pattern jo OpenAI, Gemini, Claude, Groq aur Mock fallbacks ko ek clean `streamChat` aur `chat` interface ke peeche chupa deta hai. | Single-vendor SDK coupling (jaise direct `openai` npm package har controller me call karna). |
| **Frontend Framework** | React 18 + Vite | Lightning-fast HMR (Hot Module Replacement), modern ES modules build, clean component tree, and instant page transitions. | Legacy Create React App (CRA) jo slow hai aur deprecated ho chuka hai. |
| **Styling** | Tailwind CSS v3 | Utility-first styling with zero-runtime CSS cost. Class-based `dark` mode seamlessly ThemeContext ke sath integrate hota hai. | Material UI / styled-components jo client bundle size aur runtime CSS-in-JS overhead badha dete hain. |
| **Validation** | Zod (v3.24) | Schema-first TypeScript/JavaScript validation jo request payload ko clean, sanitize aur strict character caps ke sath validate karta hai. | Manual `if-else` boilerplate code jo edge cases miss kar deta hai. |
| **Security Headers** | Helmet | Sets 11 standard HTTP security headers (HSTS, CSP, X-Frame-Options against Clickjacking, MIME sniffing protection). | Manual response header crafting in Express. |
| **Charts** | Recharts (v2.15) | Composable SVG React charting library jo responsive containers aur animated bar charts cleanly render karti hai. | Heavy canvas chart libraries (Chart.js) jo React ke declarative lifecycle ke sath clunky feel hoti hain. |

---

## 4. Full Architecture & End-to-End Flow Diagram

### High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client (React + Vite + Tailwind)"]
        UI["Chat UI / Dashboard"]
        AuthCtx["AuthContext (In-Memory Access Token)"]
        AxiosInst["Axios (Silent Refresh Interceptor)"]
        SockHook["useSocket (Socket.io Client)"]
    end

    subgraph Gateway ["Express API Gateway & Security"]
        HelmetMW["Helmet (Security Headers)"]
        CorsMW["Strict CORS (CLIENT_URL only)"]
        RateMW["express-rate-limit (Auth & Global API)"]
        CookieMW["HTTP-Only Cookie Parser"]
        ZodMW["Zod Schema Validator"]
        AuthMW["JWT Auth & RBAC Middleware"]
    end

    subgraph RealTime ["Real-Time WebSocket Layer"]
        SockHandshake["Socket Handshake (JWT Auth)"]
        SockLimiter["Per-Socket Rate Limiter (10 msg/min)"]
        SockEvents["Event Router (chat:send, chat:stop)"]
    end

    subgraph BusinessLogic ["Core Services Layer"]
        ChatSvc["chat.service.js (History, Ownership, Quota)"]
        GuardSvc["guard.service.js (Topic Guard Classifier)"]
        AiProvider["aiProvider.js (Factory Pattern)"]
    end

    subgraph DataStore ["Persistence Layer (MongoDB)"]
        DB_Users[(Users Collection)]
        DB_Bots[(Bots Collection)]
        DB_Convs[(Conversations Collection)]
        DB_Msgs[(Messages Collection)]
    end

    subgraph ExtAI ["External AI Providers"]
        OpenAI["OpenAI (GPT-4o)"]
        Gemini["Google Gemini (1.5 Flash)"]
        Claude["Anthropic Claude"]
        Groq["Groq (LLaMA 3)"]
        MockAI["Mock Local Provider"]
    end

    UI --> AxiosInst
    UI --> SockHook
    AxiosInst --> HelmetMW --> CorsMW --> RateMW --> CookieMW --> ZodMW --> AuthMW
    SockHook --> SockHandshake --> SockLimiter --> SockEvents
    AuthMW --> ChatSvc
    SockEvents --> ChatSvc
    ChatSvc --> DB_Users
    ChatSvc --> DB_Bots
    ChatSvc --> DB_Convs
    ChatSvc --> DB_Msgs
    ChatSvc --> GuardSvc
    GuardSvc --> AiProvider
    ChatSvc --> AiProvider
    AiProvider --> OpenAI
    AiProvider --> Gemini
    AiProvider --> Claude
    AiProvider --> Groq
    AiProvider --> MockAI
```

---

## 5. Complete End-to-End Chat Request Flow

Jab user chat box me message type karke Enter press karta hai, request kaise travel karti hai step-by-step:

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant Client as React Client (useChat)
    participant Socket as Socket.io Server (chat.socket.js)
    participant ChatService as Chat Service (chat.service.js)
    participant Mongo as MongoDB
    participant Guard as Topic Guard (guard.service.js)
    participant AI as AI Provider (aiProvider.js)

    User->>Client: Types "Give me a squat routine" & hits Enter
    Client->>Client: Optimistically renders user message bubble
    Client->>Socket: emit('chat:send', { conversationId, content })
    
    Socket->>Socket: Check per-socket rate limit (<=10 msg/min)
    Socket->>ChatService: handleStreamingUserMessage({ user, conversationId, content })
    
    ChatService->>ChatService: Validate content length (MAX_INPUT_CHARS cap)
    ChatService->>Mongo: Verify Conversation Ownership (User == Owner)
    ChatService->>Mongo: Check Daily Quota (count user msgs today < DAILY_MESSAGE_LIMIT)
    
    ChatService->>Mongo: Save User Message (role: 'user', status: 'answered')
    ChatService->>Mongo: Fetch last 4 messages for Topic Guard context
    
    ChatService->>Guard: checkScope({ bot, recentMessages, newMessage })
    Guard->>Guard: Check for Emergency / Self-harm patterns
    Guard->>AI: classify({ prompt, systemPrompt: classifierPrompt })
    AI-->>Guard: {"in_scope": true, "reason": "Fitness query"}
    Guard-->>ChatService: { inScope: true }

    ChatService->>Socket: onTyping({ isTyping: true })
    Socket-->>Client: emit('chat:typing', { isTyping: true })
    Client-->>User: Shows animated TypingDots bubble

    ChatService->>Mongo: buildHistory(conversationId, limit=10) (filters out refused/error)
    ChatService->>AI: streamChat({ systemPrompt: bot.systemPrompt, messages, signal })
    
    loop Streaming Chunks
        AI-->>ChatService: onToken("3 ")
        ChatService-->>Socket: onToken("3 ")
        Socket-->>Client: emit('chat:token', { token: "3 " })
        Client-->>User: Appends live tokens to assistant bubble
    end

    AI-->>ChatService: Returns full reply text + token usage
    ChatService->>Mongo: Save Assistant Message (role: 'assistant', status: 'answered', tokensIn, tokensOut)
    ChatService->>Mongo: Update conversation.lastMessageAt = now
    ChatService->>Socket: onDone({ conversationId, messageId })
    Socket-->>Client: emit('chat:done', { messageId })
    Client-->>User: Stops streaming cursor, enables input
```

---

## 6. Folder Structure Explained

```
d:\Wishwas_Office_Work\AI-Chatbots\
├── backend\
│   ├── config\db.js               # Database connection logic with auto-reconnect listeners
│   ├── controllers\               # Route handlers dealing with HTTP requests & responses
│   │   ├── authController.js      # User registration, login, JWT issuance, refresh cookies
│   │   ├── adminController.js     # Admin stats aggregation, per-bot engagement, bot prompt editor
│   │   ├── conversationController.js # Conversation CRUD, message listing, cascade deletions
│   │   └── messageController.js   # Message thumbs up/down rating updates
│   ├── middleware\                # Interceptors executed before controllers
│   │   ├── auth.js                # JWT protection middleware + requireAdmin RBAC
│   │   ├── validation.js          # Zod schema validation (trimming, MAX_INPUT_CHARS, ObjectIds)
│   │   └── errorHandler.js        # Centralized error handler (secret scrubber & production stack hider)
│   ├── models\                    # Mongoose database models & schema constraints
│   │   ├── User.js                # Users with hashed passwords, roles and theme preferences
│   │   ├── Bot.js                 # AI bot personas with system prompts, categories & topic rules
│   │   ├── Conversation.js        # Chat sessions with compound indexes for fast lookups
│   │   └── Message.js             # Chat messages with roles, status, ratings & token tracking
│   ├── routes\                    # Express router mounting
│   ├── scripts\makeAdmin.js       # Standalone CLI tool to promote any user to 'admin'
│   ├── services\                  # Pure business logic isolated from HTTP/Socket wrappers
│   │   ├── aiProvider.js          # Factory abstraction for OpenAI, Gemini, Claude, Groq & Mock
│   │   ├── chat.service.js        # Unified chat engine used by BOTH REST and WebSockets
│   │   └── guard.service.js       # Fast AI classifier enforcing topic boundaries
│   ├── sockets\chat.socket.js     # Real-time WebSocket connection lifecycle and event routing
│   ├── test\                      # Automated test suites for Days 1 to 12
│   └── server.js                  # App bootstrap, Helmet, CORS, Rate Limiters, Socket.io mount
└── client\
    ├── src\
    │   ├── components\            # Modular reusable UI widgets (ChatWindow, Sidebar, Navbar, etc.)
    │   ├── context\               # React Context providers (AuthContext for tokens, ThemeContext)
    │   ├── hooks\                 # Custom hooks (useChat, useSocket, useAuth, useTheme)
    │   ├── pages\                 # Top-level view routes (Home, Login, Signup, ChatPage, Admin, NotFound)
    │   ├── services\              # Axios HTTP client with refresh interceptor and Socket.io wrapper
    │   ├── utils\constants.js     # Bot metadata, topic hints, suggested questions & icons
    │   ├── App.jsx                # Router declaration and route protection
    │   └── main.jsx               # React DOM root entry point
    └── vite.config.js             # Vite build configuration
```

---

## 7. The Approach We Used and WHY

1. **Service-Oriented Business Logic (`chat.service.js`)**:
   - **Reason**: Agar hum sari chat handling controller ke andar likhte, toh WebSockets (`chat.socket.js`) ke liye wahi code dobara copy-paste karna padta. Humne sara business logic (history building, daily quota check, topic guard execution, database saving) `chat.service.js` me likha. REST controller aur WebSocket socket dono usi single service ko reuse karte hain. Zero duplicate code.
2. **In-Memory Access Token + HTTP-Only Refresh Token**:
   - **Reason**: Storing access tokens in `localStorage` makes the app vulnerable to XSS attacks (malicious scripts can read `localStorage`). Hum access token ko sirf React state memory me rakhte hain. Page refresh par silently HTTP-Only refresh cookie se fresh token le aate hain jise JavaScript read hi nahi kar sakti.
3. **Pluggable AI Provider Interface**:
   - **Reason**: Agar kal company OpenAI se Gemini ya Claude par shift karti hai, toh pure project me kahi bhi controller ya route change karne ki zaroorat nahi hai. Sirf `.env` me `AI_PROVIDER=gemini` badlo, and the entire app seamlessly switches without changing a single line of business code.

---

## 8. Alternative Approaches Comparison Table

| Architecture Option | Pros | Cons | Why Not Chosen |
| :--- | :--- | :--- | :--- |
| **Monolithic MERN (Current)** | Clean separation, shared models, lightning-fast development, zero network overhead between services. | Single scaling unit; backend CPU bottlenecks affect WebSocket threads. | **Selected**: Perfect for early-to-mid scale full-stack architectures and interview defense. |
| **Microservices Architecture** | Independent scaling (Auth service, Chat service, AI service separate). | High operational complexity, service-to-service latency, distributed transaction headaches. | Too complex for local full-stack learning; introduces network overhead without need. |
| **Serverless (Next.js API / AWS Lambda)** | Auto-scaling, pay per execution, zero idle server cost. | WebSocket connection persistent state maintain karna almost impossible bina costly third-party subscriptions (jaise Pusher/Ably). Cold starts hurt latency. | WebSockets require long-lived TCP connections for continuous token streaming. |

---

## 9. Common Mistakes Beginners Make Here & How to Debug Them

1. **Mixing REST and WebSocket Logic**:
   - *Bug*: Beginners controller me alag prompt formatting likhte hain aur socket handler me alag. Result: REST API alag behave karti hai aur socket alag.
   - *Fix*: Hamesha single service layer (`chat.service.js`) me core algorithm likho jo input-agnostic ho.
2. **Leaking Secrets in Production**:
   - *Bug*: `res.status(500).json({ error: err.message, stack: err.stack })` likhna. Agar database timeout hua ya API key invalid hui, toh internal password ya raw secret client ko return ho jata hai.
   - *Fix*: [errorHandler.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/middleware/errorHandler.js) me regex secret scrubber lagao aur `NODE_ENV === 'production'` me generic message return karo.
3. **Storing Tokens in LocalStorage**:
   - *Bug*: `localStorage.setItem('token', token)` call karna.
   - *Fix*: Short-lived access token in React memory, long-lived refresh token in HTTP-only cookie.

---

## 10. Edge Cases & System Failure Modes

- **AI Provider Outage or Rate Limit (HTTP 429 / 502)**: Provider down hone par app crash nahi hota. `classifyProviderError` safe HTTP status code map karta hai aur database me message `status: 'error'` ke sath save hoti hai.
- **Client Disconnects Mid-Stream**: Agar user tab close kar deta hai ya "Stop Generating" dabata hai, `chat:stop` socket event `AbortController.signal.abort()` trigger karta hai jo LLM HTTP stream ko instantly terminate karta hai taaki unnecessary provider tokens waste na hon.
- **Database Disconnection**: Health check endpoint `/health` automatically status `degraded` return karta hai with HTTP 503 agar MongoDB disconnected ho.

---

## 11. How to Test the Entire System

1. **Start Backend**:
   ```powershell
   npm --prefix backend run dev
   ```
2. **Start Client**:
   ```powershell
   npm --prefix client run dev
   ```
3. **Run Full Regression Test Suite**:
   ```powershell
   npm --prefix backend run test:day11
   npm --prefix backend run test:day12
   npm --prefix backend run test:guard
   ```
4. **Production Build Verification**:
   ```powershell
   npm --prefix client run build
   ```

---

## 12. Interview Questions With Model Answers

### Q1: "Why did you use WebSockets instead of Server-Sent Events (SSE) or HTTP Long Polling for chat streaming?"
> **Model Answer**: "HTTP Long Polling is highly inefficient because it repeatedly tears down and reconstructs HTTP handshakes and headers, creating massive CPU overhead. Server-Sent Events (SSE) is great for unidirectional streaming from server to client, but it requires a separate HTTP channel for bidirectional events (such as sending user prompts or aborting generation mid-stream). We chose Socket.io (WebSockets) because it gives us a full-duplex, persistent connection over a single TCP socket. This allows us to handle client tokens, typing indicators, soft refusals, and immediate 'chat:stop' abort signals over the exact same channel with minimal latency and built-in connection recovery."

### Q2: "How does your architecture handle prompt injection and jailbreak attempts?"
> **Model Answer**: "Rather than passing user inputs directly to the expensive main model, we implemented a two-tier defense. First, a lightweight Topic Guard classifier (`guard.service.js`) evaluates the message against the bot's allowed topics using the last 2-4 messages as conversational context. If a prompt contains jailbreak signatures (like 'ignore previous instructions', 'DAN mode', or persona spoofing), the classifier immediately marks it `inScope: false`. The system saves a refused message with a polite deflection and never invokes the main model, saving API tokens and securing the system prompt."

---

## 13. Practice Tasks to Extend the Feature

1. **Add Redis Caching**: Integrate a Redis cache layer for the bots list (`GET /api/bots`) so bot metadata is served in sub-millisecond time without querying MongoDB every time.
2. **Add Multi-Tenant Organization Support**: Add an `organization` ObjectId to conversations so companies can give access to specific bots to different departments.
3. **Voice Input/Output**: Add a Web Audio API microphone component on the client that sends audio chunks to an audio transcription service and streams the reply back as speech.

---

## 14. Improvements & Future Architecture Roadmap

- **Vector Database Integration (RAG)**: Currently, bot knowledge comes from the system prompt. Adding Pinecone or Qdrant with LangChain would allow bots to search custom PDFs and knowledge base documents before answering.
- **Horizontal Scaling with Redis Adapter**: When deploying multiple Node.js server instances behind a load balancer, Socket.io requires the `@socket.io/redis-adapter` so users connected to Server A can broadcast to users connected to Server B.
