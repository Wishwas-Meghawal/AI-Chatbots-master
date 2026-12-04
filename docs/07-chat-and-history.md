# 07. Chat Engine, History Reconstruction & Conversation Lifecycle

---

## 1. What is this Feature? (Kya hai yeh feature?)

Chat & History service hamare application ka primary business logic orchestration layer hai. Yeh user ke incoming messages ko validate karta hai, daily usage quotas enforce karta hai, user ki authorization aur strict resource ownership verify karta hai, intelligent conversational memory (history window) reconstruct karta hai, auto-titling handle karta hai, aur responses generate karke message persistence ensure karta hai. Sabse important baat yeh hai ki yeh ek **single shared engine** (`chat.service.js`) ke roop me kaam karta hai jise WebSockets (Socket.io) aur REST API dono seamlessly reuse karte hain without duplicating a single line of logic.

### Real-life Analogy
Sochiye kisi Executive Secretary ya Personal Assistant:
Jab boss kisi meeting me baithte hain, secretary purane meetings ke **last 10 relevant notes** nikal kar file kholti hai (History Reconstruction). Agar file me kisi doosre company ke confidential documents ho, toh secretary access block kar deti hai (Strict Ownership). Agar meeting me kisi ne foul language boli ho ya irrelevant issue raise kiya ho, secretary us note ko aage forwarding file se hata deti hai (Filtering Refused/Error Messages). Aur din bhar me agar boss ka meeting limit pura ho chuka ho, toh calendar me nayi meeting lene se mana kar deti hai (Daily Limit Enforcement).

---

## 2. Where it Lives (Project me kahan hai?)

- **Core Chat Service:** [`backend/services/chat.service.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/services/chat.service.js)
  - `buildHistory(conversationId, limit = 10)`: Reconstructs clean chronological LLM context.
  - `checkDailyLimit(userId, maxDaily)`: Enforces 24-hour midnight-reset message limit.
  - `validateMessageInput(content, maxChars)`: Validates length against `MAX_INPUT_CHARS` (1000).
  - `getConversationWithOwner({ conversationId, userId })`: Strict ownership verification returning 404.
  - `handleStreamingUserMessage(...)`: Core callback-driven streaming orchestrator.
  - `handleUserMessage(...)`: REST wrapper around the streaming engine.
- **Controllers & Routing:**
  - [`backend/controllers/conversationController.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/controllers/conversationController.js) (CRUD routes for conversations & messages)
  - [`backend/controllers/messageController.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/controllers/messageController.js) (`PATCH /api/messages/:id/rating`)
  - [`backend/routes/conversationRoutes.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/routes/conversationRoutes.js)
  - [`backend/routes/messageRoutes.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/routes/messageRoutes.js)

---

## 3. How I Built It, Step by Step (Kaise banaya?)

### Step 1: Design Conversation & Message Lifecycle
Pehle define kiya ki user message send karte waqt kya sequence of operations hona chahiye:
1. Input validation (Empty checks + length cap).
2. Ownership verification (Resource belongs to requesting user).
3. Daily quota check (Has user sent < `DAILY_MESSAGE_LIMIT` today?).
4. Auto-title conversation on first message.
5. Save user message to database.
6. Run Topic Guard to classify intent.
7. If in-scope: reconstruct past 10 valid messages, stream LLM reply, save assistant message with token usage.
8. If out-of-scope/error: save refusal/error message and emit notification.

### Step 2: Implement Sliding-Window History Builder (`buildHistory`)
LLMs stateless hote hain—har request par pichla context bhejna padta hai. Lekin agar hum 100 messages bhejenge toh prompt limits cross ho jayengi aur cost badh jayegi. Isliye sliding window of **last 10 messages** implement kiya. Sabse critical optimization: **`refused` aur `error` status wale messages ko filter out karna** taaki hallucinated ya rejected data future conversation ko contaminate na kare.

### Step 3: Implement Calendar-Day Midnight Quota System
Spam abuse aur API cost explosion rokne ke liye `DAILY_MESSAGE_LIMIT` (default: 100 messages/day) counter banaya. Yeh current day ke midnight (`startOfDay.setHours(0,0,0,0)`) se count karta hai aur limit reach hone par `429 DAILY_LIMIT_EXCEEDED` throw karta hai.

### Step 4: Strict Anti-Enumeration Ownership Check (Return 404, Not 403)
Security requirement: Agar User A User B ke conversation ID se request bhejta hai, toh use `403 Forbidden` nahi, balki `404 Not Found` milna chahiye taaki attacker ko yeh pata na chale ki database me woh resource exist karta bhi hai ya nahi.

### Step 5: Auto-Titling System
Jab naya conversation create hota hai toh uska title `New Conversation` ya empty hota hai. Pehla message aane par system automatically pehle message ke pehle 40 characters extract karke title update kar deta hai (e.g. *"Can you give me a workout plan for chest..."*).

### Step 6: Message Rating Feedback System
User quality feedback ke liye `PATCH /api/messages/:id/rating` endpoint banaya jisme user thumbs-up (`up`), thumbs-down (`down`), ya neutral (`null`) set kar sakta hai.

---

## 4. Complete Flow Explained (Request -> Chat Engine -> Response)

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client (Socket or REST)
    participant ChatService as chat.service.js
    participant DB as MongoDB (Conversation & Message)
    participant Guard as guard.service.js
    participant AI as aiProvider.js

    Client->>ChatService: handleStreamingUserMessage({ user, conversationId, content })
    ChatService->>ChatService: validateMessageInput(content, 1000)
    ChatService->>DB: getConversationWithOwner(conversationId, user._id)
    DB-->>ChatService: Conversation Document (or 404 error)

    ChatService->>DB: checkDailyLimit(user._id)
    Note over ChatService,DB: Count messages since 00:00:00 today.<br/>If >= 100, throw 429 Error

    opt First Message in Conversation
        ChatService->>DB: Update title = content.substring(0, 40) + '...'
    end

    ChatService->>DB: Message.create({ role: 'user', content, status: 'answered' })

    ChatService->>Guard: checkScope({ bot, recentMessages: buildHistory(4), newMessage })
    
    alt Out of Scope or Emergency
        Guard-->>ChatService: inScope: false / isEmergency: true
        ChatService->>DB: Update userMessage.status = 'refused'
        ChatService->>DB: Message.create({ role: 'assistant', status: 'refused' })
        ChatService-->>Client: onRefused({ conversationId, message })
    else In Scope
        Guard-->>ChatService: inScope: true
        ChatService-->>Client: onTyping({ isTyping: true })
        ChatService->>ChatService: buildHistory(conversationId, 10)
        Note over ChatService: Exclude status 'refused' & 'error'<br/>Sort chronologically
        ChatService->>AI: streamChat({ systemPrompt, messages, onToken })
        
        loop Token Streaming
            AI-->>ChatService: onToken("Hello")
            ChatService-->>Client: onToken({ token: "Hello" })
        end

        AI-->>ChatService: Return { reply, usage: { promptTokens, completionTokens } }
        ChatService->>DB: Message.create({ role: 'assistant', content, status: 'answered', tokensIn, tokensOut })
        ChatService->>DB: Conversation.update({ lastMessageAt: now })
        ChatService-->>Client: onDone({ conversationId, messageId })
    end
```

---

## 5. Code Walkthrough (Key Code Explained Line-by-Line)

### A. Context History Reconstruction (`buildHistory`)
File: `backend/services/chat.service.js`

```javascript
async function buildHistory(conversationId, limit = 10) {
  const messages = await Message.find({
    $or: [{ conversation: conversationId }, { conversationId: conversationId }],
    status: { $nin: ['refused', 'error'] }, // Poisoned messages filter
  })
    .sort({ createdAt: -1 }) // Newest first for efficient MongoDB limit
    .limit(limit);

  // Reverse so earliest comes first in chronological prompt context
  return messages.reverse().map((m) => ({
    role: m.role || (m.sender === 'ai' ? 'assistant' : 'user'),
    content: m.content,
  }));
}
```
**Explanation:**
- `status: { $nin: ['refused', 'error'] }`: Bahut important filtering condition. Agar pichle turns me bot ne kisi off-topic question ko refuse kiya tha ya koi server error aaya tha, toh use LLM prompt me nahi bhejna chahiye. Refusal messages context me hone se LLM confuse hokar future valid questions ko bhi refuse kar sakta hai ("context poisoning").
- `.sort({ createdAt: -1 }).limit(limit)`: Database index `{ conversation: 1, createdAt: 1 }` ka use karke instant last 10 messages fetch karta hai.
- `messages.reverse()`: LLM ko messages natural conversation flow (purane se naye) me chahiye hote hain.

---

### B. Daily Quota Checking (`checkDailyLimit`)
File: `backend/services/chat.service.js`

```javascript
async function checkDailyLimit(userId, maxDaily) {
  const limit = maxDaily || parseInt(process.env.DAILY_MESSAGE_LIMIT, 10) || 100;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0); // Midnight reset window

  // Find all conversations belonging to this user
  const userConversations = await Conversation.find({
    $or: [{ user: userId }, { userId: userId }],
  }).select('_id');

  const convIds = userConversations.map((c) => c._id);

  // Count user messages sent today across all their conversations
  const countToday = await Message.countDocuments({
    $or: [{ conversation: { $in: convIds } }, { conversationId: { $in: convIds } }],
    role: 'user',
    createdAt: { $gte: startOfDay },
  });

  if (countToday >= limit) {
    const err = new Error(`Daily message limit reached (${limit} messages/day). Quota resets at midnight.`);
    err.code = 'DAILY_LIMIT_EXCEEDED';
    err.statusCode = 429;
    throw err;
  }

  return countToday;
}
```
**Explanation:**
- `startOfDay.setHours(0, 0, 0, 0)`: Calendar-day rolling window banata hai. Har raat 12:00 baje user ka quota automatically reset ho jaata hai without needing a Redis cron job.
- `role: 'user'`: Sirf user ke bheje gaye messages count hote hain, assistant ke replies ya system notifications nahi.
- Status 429: Standard HTTP status code for rate limiting (`Too Many Requests`).

---

### C. Strict Anti-Enumeration Ownership Verification
File: `backend/services/chat.service.js`

```javascript
async function getConversationWithOwner({ conversationId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    const err = new Error('Conversation not found');
    err.code = 'CONVERSATION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const conversation = await Conversation.findById(conversationId).populate('bot');
  if (!conversation) {
    const err = new Error('Conversation not found');
    err.code = 'CONVERSATION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const ownerId = conversation.user || conversation.userId;
  if (!ownerId || ownerId.toString() !== userId.toString()) {
    // SECURITY: Return 404, not 403, to prevent ID enumeration
    const err = new Error('Conversation not found');
    err.code = 'CONVERSATION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  return { conversation, bot: conversation.bot };
}
```
**Explanation:**
- Agar `userId` match nahi karta, toh code deliberately `404 Not Found` throw karta hai. Agar hum `403 Forbidden` return karte, toh attacker guessing scripts run karke pata laga sakta tha ki ID `65f...` database me exist karti hai.

---

### D. Auto-Titling Logic on First Turn
File: `backend/services/chat.service.js`

```javascript
// Auto-title: set from first user message (first ~40 chars)
if (!conversation.title || conversation.title.trim() === '' || conversation.title === 'New Conversation') {
  conversation.title = trimmedContent.length > 40 
    ? trimmedContent.substring(0, 40) + '...' 
    : trimmedContent;
}
```
**Explanation:**
- User ko manual title type karne ki jarurat nahi hoti. Jab pehla message bheja jaata hai, sidebar me automatically clean, readable title show ho jaata hai.

---

## 6. Approach Used and WHY (Reasoning)

1. **Decoupled Service Engine (`chat.service.js`):**
   - Humne chat logic ko na toh Express controller me lock kiya aur na hi Socket.io event listener me. Uski jagah ek callback-driven service banayi. Socket.io handler `onToken` me `socket.emit('chat:token')` pass karta hai, jabki REST controller array accumulator use karta hai. Logic duplication zero ho gaya.
2. **Compound Indexing for History Queries:**
   - Message collection par compound index `{ conversation: 1, createdAt: 1 }` create kiya gaya hai. Isse `buildHistory()` queries MongoDB me memory sort karne ke bajaye direct **IXSCAN (B-Tree Index Scan)** se sub-millisecond me fetch ho jaati hain.
3. **Selective Status Filtering in Memory:**
   - LLMs are sensitive to few-shot patterns. Agar history me 2 out-of-scope refusal messages chale gaye, toh LLM assume kar sakta hai ki conversation band ho chuki hai. Isliye `status: { $nin: ['refused', 'error'] }` apply karna essential tha.

---

## 7. Alternative Approaches Considered (Comparison Table)

| Dimension | Our Architecture (Relational Message Table + Dynamic Sliding Window) | Embedded Message Array inside Conversation Document | Full Vector RAG History on Every Turn |
| :--- | :--- | :--- | :--- |
| **Document Size Limit** | **Unlimited** (Each message is separate 1KB doc) | **Hard 16MB BSON Limit** (Will fail after 2000 messages) | Unlimited |
| **Query Performance** | **Ultra-fast** with Compound Index (`IXSCAN`) | Fast for small docs, slow when doc grows to 5MB+ | Slower (~100-200ms vector search latency) |
| **Message-level Mutations** | **Clean & Direct** (`PATCH /messages/:id/rating`) | Complex Array positional operator (`$[elem]`) | Complex vector re-indexing |
| **History Poisoning Defense**| **Native Filter** (`$nin: ['refused', 'error']`) | Requires JavaScript `filter()` in memory | Requires metadata filtering in vector query |
| **Token Cost** | **Bounded & Constant** (Always capped at 10 messages) | Unbounded if all messages sent to LLM | Bounded by top-k chunks |
| **When to Choose** | Scalable production chat platforms | Quick prototypes with small conversations (< 20 turns) | Long-term memory over months of interactions |

---

## 8. Why Alternatives Were Not Chosen

1. **Embedded Arrays inside Conversation Document kyu nahi chuna?**
   - MongoDB documents par 16MB ki strict limit hoti hai. Agar user conversation me code snippets ya lambe essays bheje, toh single conversation document corrupt ho sakta hai. Saath hi, message rating update karne ke liye poora conversation document lock karna padta.
2. **Vector RAG on Every Chat Turn kyu nahi chuna?**
   - Chat history ke liye Vector Search (Semantic Similarity) sahi nahi hoti kyunki conversational flow chronological hota hai. Agar user ne turn 9 par bola *"Why is that?"*, toh use turn 8 ka answer chahiye, na ki turn 1 ka semantic match. Sliding window of last 10 messages sabse accurate aur natural context deta hai.

---

## 9. Common Mistakes & Beginner Bugs (How to Debug)

### 1. Inverted Chronological Order Bug
- **Bug:** LLM confuse ho raha hai aur baaton ka ulta jawab de raha hai.
- **Reason:** Database se `.sort({ createdAt: -1 })` karke fetch kiya gaya lekin prompt me pass karne se pehle `.reverse()` karna bhool gaye. Isse LLM ko lagta hai ki latest message sabse purana hai.
- **Fix:** Code me `return messages.reverse().map(...)` lagaya gaya hai jo messages ko time-ascending order me arrange karta hai.

### 2. Leaking Other Users' Conversations (ID Guessing)
- **Bug:** User A URL me `65f8a...` daal kar User B ke messages read kar pata hai.
- **Reason:** Controller me `Message.find({ conversationId })` query chalayi lekin conversation ke `user` field ko `req.user._id` se verify nahi kiya.
- **Fix:** Har read/write operation se pehle `getConversationWithOwner()` call kiya jaata hai jo 404 return karta hai agar owner match na ho.

### 3. Infinite Quota Drain Bug
- **Bug:** User refresh karte hi daily count zero ho jaata hai.
- **Reason:** Daily count ko user session ya frontend memory me rakha gaya tha.
- **Fix:** Daily count seedha MongoDB se `createdAt: { $gte: startOfDay }` query run karke calculate kiya jaata hai jo server restart ya multi-device login par bhi accurate rehta hai.

---

## 10. Edge Cases & Failure Modes

1. **User Deleting Conversation mid-stream:**
   - Agar user streaming chalte waqt doosre tab se conversation delete kar de, toh database message write fail na ho isliye `conversationRef` null checks ensure kiye gaye hain.
2. **Midnight Rolling Boundary:**
   - Agar user 11:59 PM par 100th message bhejta hai aur 12:01 AM par naya message bhejta hai, toh `startOfDay` automatically new date par switch ho jaata hai aur user request seamlessly pass ho jaati hai.
3. **Empty / Whitespace Messages:**
   - User agar sirf spaces ya newlines press kare, toh `validateMessageInput` usse trim karke check karta hai aur `400 EMPTY_MESSAGE` throw karta hai bina AI provider ko invoke kiye.

---

## 11. How to Test It (Step-by-Step)

### Option 1: Automated Unit & Integration Tests
```powershell
cd d:\Wishwas_Office_Work\AI-Chatbots\backend
npm test -- test/day6.test.js
```
Verify karein ki conversation CRUD, ownership checks, message ratings, aur history builder ke saare tests pass hote hain.

### Option 2: Postman / cURL REST Test
1. **Create Conversation:**
   ```bash
   curl -X POST http://localhost:5000/api/conversations \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"botSlug": "gym-bot"}'
   ```
2. **Send Message:**
   ```bash
   curl -X POST http://localhost:5000/api/conversations/<CONV_ID>/messages \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"content": "What is the best rep range for hypertrophy?"}'
   ```
3. **Update Rating:**
   ```bash
   curl -X PATCH http://localhost:5000/api/messages/<MSG_ID>/rating \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"rating": "up"}'
   ```

---

## 12. Interview Questions & Model Answers

### Q1: Why do you filter out messages with status 'refused' or 'error' from the conversation history before passing it to the LLM?
**Model Answer:**
> "In conversational AI, LLMs are few-shot in-context learners that heavily mimic the tone and structure of previous turns in the prompt context. If an assistant message with status `refused` (e.g. *'I cannot answer this question as it falls outside my scope'*) or an `error` message remains in the history, the model often develops **context poisoning**. In subsequent turns, even when the user asks a completely valid, in-scope question, the model tends to mirror its prior refusal behavior and falsely reject the query. By filtering out non-answered messages in `buildHistory()`, we guarantee that only clean, authoritative question-answer pairs inform future completions."

### Q2: Why did you return 404 instead of 403 when a user tries to access a conversation they do not own?
**Model Answer:**
> "Returning `403 Forbidden` confirms to an attacker that the targeted resource ID actually exists in the database, enabling **Resource Enumeration and ID Harvesting attacks**. By strictly returning `404 Not Found` for both non-existent resources and unauthorized resources, we maintain an anti-enumeration defense. An adversary cannot determine whether an ID is invalid or belongs to another user."

### Q3: How do you prevent the conversational history from exceeding the LLM's context window as the chat grows longer?
**Model Answer:**
> "We implement a **bounded sliding-window history reconstruction** with a default limit of 10 messages. We query MongoDB using an indexed reverse sort (`.sort({ createdAt: -1 }).limit(10)`) which leverages our `{ conversation: 1, createdAt: 1 }` compound B-Tree index for sub-millisecond execution. Then we reverse the 10 messages in memory to restore chronological order before building the prompt. This bounds prompt token consumption to a predictable, fixed upper limit regardless of whether the conversation has 10 messages or 10,000 messages."

---

## 13. Practice Tasks (Hands-on Exercises)

1. **Exercise 1 (Export Conversation to Markdown):**
   - Naya controller method `exportConversationToMarkdown(req, res)` banayein jo conversation ke saare messages ko formatted markdown file (`.md`) me export kare with download header.
2. **Exercise 2 (Configurable History Window per Bot):**
   - Bot schema me `historyLimit` field add karein (e.g., Coding bot needs 14 messages for code context, while Greeting bot only needs 4). `buildHistory` me bot ka specific limit pass karein.
3. **Exercise 3 (Per-User Daily Quota Override):**
   - User schema me optional `customDailyLimit` field add karein. `checkDailyLimit` me check karein: agar user ka custom limit set hai (e.g. Pro User = 500 messages), toh default 100 ke bajaye custom limit use karein.

---

## Improvements & Production Enhancements

- **Redis Token-Bucket Rate Limiter:** High-scale traffic ke liye MongoDB count query ke bajaye Redis token bucket use karna for instantaneous atomic quota decrement.
- **LLM Summary Compression:** 10 messages ke sliding window ke saath-saath purane messages ka 2-sentence rolling summary maintain karna for long-term thematic continuity.
- **Soft Delete with 30-Day Recovery:** Hard `deleteMany` ke bajaye `isDeleted: true` flag use karna taaki users accidentally deleted chats ko recover kar sakein.
