# CLAUDE.md - Multi-Bot AI Chat Platform Quick Reference

## Stack
- **Backend:** Node.js 18+, Express 4.21, MongoDB/Mongoose 8, Socket.io 4.8
- **Frontend:** React 18, Vite 5, Tailwind CSS 3, shadcn/ui (Radix), Framer Motion
- **AI:** Multi-provider (OpenAI, Gemini, Claude, Groq, Mock) via factory pattern
- **Auth:** JWT (7d) in memory + HTTP-only refresh cookie (7d)
- **Real-time:** Socket.io with handshake JWT auth, per-socket rate limit (10/min)

## Active Folders
```
backend/           # Express API + Socket.io
  config/db.js     # MongoDB connection
  controllers/     # Route handlers (auth, chat, conversation, message, admin, ai)
  middleware/      # auth.js, validation.js (Zod), errorHandler.js
  models/          # User, Bot, Conversation, Message
  routes/          # Express routers
  services/        # aiProvider.js, chat.service.js, guard.service.js
  sockets/         # chat.socket.js (real-time handlers)
  test/            # Test suites (api.test.js, guardRunner.js, day3-12)
client/            # React/Vite app
  src/
    components/    # UI + chat components (ChatWindow, ChatInput, MessageBubble...)
    context/       # AuthContext, ThemeContext
    hooks/         # useAuth, useChat, useSocket, useTheme
    pages/         # Home, Login, Signup, ChatPage, Admin, NotFound
    services/      # api.js (axios + refresh), socket.js, botService.js
    utils/constants.js  # Bot metadata, icons, suggested questions
docs/              # 16 detailed markdown docs
```

## How to Run
```bash
# Backend (port 5000)
cd backend && npm run dev

# Frontend (port 5173)
cd client && npm run dev

# Tests
npm --prefix backend test           # API tests
npm --prefix backend run test:guard # Topic Guard evaluation (currently broken)
```

## Key Rules (NEVER VIOLATE)
1. **Socket event names are fixed** — `chat:send`, `chat:token`, `chat:done`, `chat:refused`, `chat:error`, `chat:stop`, `chat:typing`, `join_conversation`, `leave_conversation`
2. **UI-only changes must NOT touch hooks/services** — `useChat`, `useSocket`, `api.js`, `socket.js` are business logic
3. **Classifier model comes from `AI_CLASSIFIER_MODEL`** — Used in `guard.service.js:124` and `aiProvider.js:120`
4. **System prompts are DB-only** — Never accept from client (`aiController.testAiBot` loads from Bot collection)
5. **Access token in memory only** — `AuthContext` stores in React state, NOT localStorage
6. **Ownership checks return 404, not 403** — Conversation/message routes hide existence
7. **Daily quota is calendar-day** — Resets at midnight (`chat.service.js:74`)

## Coding Conventions
- **Files:** PascalCase components, camelCase hooks/services, kebab-case routes
- **Response:** `{ success: true, data }` or `{ success: false, code, message, error }`
- **Validation:** Zod schemas in `middleware/validation.js` — trim, max chars (MAX_INPUT_CHARS), ObjectId
- **Errors:** `errorHandler.js` scrubs secrets (API keys, JWTs, MongoDB URIs) in production
- **Socket events:** Prefix `chat:`, payloads include `conversationId`

## Key Entry Points
- **REST Chat:** `POST /api/chat` → `chatController.sendQuery` → `chat.service.handleStreamingUserMessage`
- **WS Chat:** `chat:send` → `chat.socket.js` → `chat.service.handleStreamingUserMessage` (SAME service)
- **Topic Guard:** `guard.service.checkScope()` → calls `aiProvider.classify()` with `AI_CLASSIFIER_MODEL`
- **Streaming:** `aiProvider.streamChat()` → provider-specific SSE → `onToken` callbacks

## Environment Variables (Critical)
| Variable | Purpose |
|----------|---------|
| `AI_PROVIDER` | openai \| gemini \| claude \| groq \| mock |
| `AI_API_KEY` | Active provider API key |
| `AI_MAIN_MODEL` | Generation model (e.g., gemini-2.5-flash) |
| `AI_CLASSIFIER_MODEL` | Fast classifier model (e.g., gemini-2.5-flash-lite) |
| `JWT_SECRET` / `REFRESH_TOKEN_SECRET` | Token signing |
| `DAILY_MESSAGE_LIMIT` | Per-user daily quota (default 100) |
| `MAX_INPUT_CHARS` | Message length cap (default 1000) |

## Known Issues
1. **Real API key in backend/.env** — Remove immediately
2. **guard.testset.json broken** — Points to non-existent `server/tests/`
3. **Root scripts reference `frontend`** — Should be `client`
4. **API test fails** — Conversation creation title assertion

## Full Documentation
See `docs/PROJECT_CONTEXT.md` for complete architecture, API tables, database schemas, chat flow diagrams, security audit, and 21 open questions.