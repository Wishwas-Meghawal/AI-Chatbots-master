# Multi-Bot AI Chat Platform

A full-stack conversational AI assistant platform built with Next.js, Tailwind CSS, Node.js, Express.js, MongoDB/Mongoose, and Socket.io.

## Architecture & Project Structure

Follows the strict project structure:

```
/AI-Chatbots
├── frontend (Next.js)
│   ├── pages
│   ├── components
│   ├── styles (Tailwind CSS)
│   ├── utils
│   └── services (API handlers)
│
├── backend (Node.js + Express.js)
│   ├── routes (API endpoints)
│   ├── models (MongoDB schemas)
│   ├── controllers (business logic)
│   ├── middleware (auth, validation)
│   ├── services (AI API integration)
│   └── config (env variables, DB connection)
```

## Planned API Routes & Database Schema (Day 1 & Day 2)

### Database Schemas (Mongoose)
1. **User Schema (`models/User.js`)**:
   - `name`: String, required, trimmed
   - `email`: String, required, unique, lowercase, trimmed
   - `password`: String, required (hashed with bcryptjs, excluded from queries by default)
   - `avatar`: String (optional avatar URL)
   - `preferences`: Object (theme: 'light' | 'dark', defaultBot: String)
   - `createdAt`, `updatedAt`: Timestamps

2. **Conversation / Session Schema (`models/Conversation.js`)**:
   - `userId`: ObjectId (ref: 'User'), required, indexed
   - `title`: String, default: 'New Conversation'
   - `botType`: String, default: 'assistant' (supports multi-bot switching e.g., 'assistant', 'coder', 'creative', 'tutor')
   - `lastMessage`: String
   - `createdAt`, `updatedAt`: Timestamps

3. **Message Schema (`models/Message.js`)**:
   - `conversationId`: ObjectId (ref: 'Conversation'), required, indexed
   - `sender`: String, enum: ['user', 'ai', 'system'], required
   - `content`: String, required
   - `feedback`: Object (rating: 1-5, comment: String)
   - `metadata`: Object (model: String, tokens: Number)
   - `createdAt`, `updatedAt`: Timestamps

### API Endpoints

#### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register a new user account with hashed password
- `POST /api/auth/login` - Authenticate user & return JWT token
- `GET /api/auth/me` - Fetch authenticated user profile (protected via JWT)

#### Conversations / Sessions (`/api/conversations`)
- `POST /api/conversations` - Create a new conversation session (protected)
- `GET /api/conversations` - Retrieve all conversations for the authenticated user (protected)
- `GET /api/conversations/:id` - Retrieve conversation details and metadata (protected)
- `DELETE /api/conversations/:id` - Delete a conversation and its messages (protected)
- `GET /api/conversations/:id/messages` - Retrieve chat history for a conversation (protected)
- `POST /api/conversations/:id/messages` - Store a user or assistant message (protected)

#### AI Provider Abstraction (`backend/services/aiProvider.js`)
- Standardized AI interface (`aiProvider.generateResponse(prompt, options)`)
- Multi-provider support (OpenAI, Anthropic Claude, Google Gemini, Mock/Local fallback)
- Configured via environment variables (`AI_PROVIDER`, `OPENAI_API_KEY`, etc.)
