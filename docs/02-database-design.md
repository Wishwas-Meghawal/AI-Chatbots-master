# 02 - Database Design & Schema Architecture

## 1. What is this Feature (1 Simple Paragraph + Real-Life Analogy)

**Database Design & Schema Architecture** hamare multi-bot chat platform ka structural skeleton hai, jo users, AI bot personas, chat sessions (conversations), aur individual messages ke beech relationship aur indexing rules define karta hai. MongoDB aur Mongoose use karte hue humne **relational integrity** (User -> Conversation -> Message) enforce ki hai, fast sliding-window message lookups ke liye **compound indexes** banaye hain, aur strict cascading rules implement kiye hain jisse conversation delete hone par uske messages orphan na banein.

### Real-Life Analogy (Filing Cabinet System)
Socho ek central office ka filing cabinet system hai:
1. **User**: Client jiska ek unique account number aur role card hai.
2. **Bot**: Alag-alag departmental folders (Fitness, Coding, Medical).
3. **Conversation**: Ek specific case file jo ek client aur ek department ke beech khuli hai. Har file par client ID, department ID, aur last activity date ka sticker laga hai (Compound Index).
4. **Message**: Case file ke andar lage hue dated pages (user queries aur doctor replies). Agar client file dustbin me fek deta hai, toh us file ke sare pages automatically shred ho jate hain (Cascade Deletion).

---

## 2. Where It Lives (Exact File Paths in My Project)

- User schema & bcrypt hook: [backend/models/User.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/User.js)
- Bot schema & static seeders: [backend/models/Bot.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/Bot.js)
- Conversation schema & compound index: [backend/models/Conversation.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/Conversation.js)
- Message schema & indexing: [backend/models/Message.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/Message.js)
- Cascade deletion implementation: [backend/controllers/conversationController.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/controllers/conversationController.js)

---

## 3. How I Built It, Step by Step

### Step 1: Install Mongoose & Configure Models Folder
```powershell
npm --prefix backend install mongoose bcryptjs
```

### Step 2: Build `User` Model
Defined name, unique email regex, password with `select: false` (taaki accidental queries me password leak na ho), role (`user` | `admin`), aur preferences (`theme`, `defaultBot`). Added bcrypt password hashing in `pre('save')` hook.

### Step 3: Build `Bot` Model & Static Seed Function
Defined bot persona attributes: `name`, unique lowercase `slug` (indexed), `systemPrompt`, `allowedTopics` array, `refusalMessage`, and `isActive` toggle. Added `BotSchema.statics.seedDefaultBots()` jo app boot hone par automatic Gym, Coding, Health aur Creative bots database me seed kar deta hai.

### Step 4: Build `Conversation` Model with Compound Index
Defined references to `user` (`ref: 'User'`) and `bot` (`ref: 'Bot'`), auto-titled `title`, and `lastMessageAt`.
Created compound index:
```javascript
ConversationSchema.index({ user: 1, bot: 1, lastMessageAt: -1 });
```

### Step 5: Build `Message` Model with Sorting Index
Defined reference to `conversation`, `role` (`'user' | 'assistant'`), `content`, `status` (`'answered' | 'refused' | 'error'`), `rating` (`'up' | 'down' | null`), `tokensIn` and `tokensOut`.
Created chronological index:
```javascript
MessageSchema.index({ conversation: 1, createdAt: 1 });
```

---

## 4. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o{ CONVERSATION : "owns"
    BOT ||--o{ CONVERSATION : "participates_in"
    CONVERSATION ||--|{ MESSAGE : "contains (cascading)"

    USER {
        ObjectId _id PK
        string name
        string email UK "Indexed, Lowercase"
        string password "Hashed (Bcrypt), Select False"
        string role "user | admin (Indexed)"
        object preferences "theme, defaultBot"
        date createdAt
        date updatedAt
    }

    BOT {
        ObjectId _id PK
        string name
        string slug UK "Indexed, Lowercase"
        string category
        string description
        string systemPrompt "Immutable Context"
        string[] allowedTopics "Topic Guard Hints"
        string refusalMessage
        boolean isActive "Indexed"
        date createdAt
        date updatedAt
    }

    CONVERSATION {
        ObjectId _id PK
        ObjectId user FK "Indexed"
        ObjectId bot FK "Indexed"
        string title "Nullable, auto-titled from 1st msg"
        date lastMessageAt "Indexed (Descending)"
        boolean isArchived
        date createdAt
        date updatedAt
    }

    MESSAGE {
        ObjectId _id PK
        ObjectId conversation FK "Indexed"
        string role "user | assistant"
        string content "Capped by MAX_INPUT_CHARS"
        string status "answered | refused | error"
        string rating "up | down | null"
        number tokensIn
        number tokensOut
        date createdAt "Indexed (Ascending)"
        date updatedAt
    }
```

---

## 5. Code Walkthrough: Schemas & Indexing Logic

### 1. Conversation Schema & Compound Index (`backend/models/Conversation.js`)
```javascript
// backend/models/Conversation.js
const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    bot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bot',
      required: [true, 'Bot reference is required'],
      index: true,
    },
    title: {
      type: String,
      default: null,
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// High-Performance Compound Index (PDF Section 4.4 Requirement)
ConversationSchema.index({ user: 1, bot: 1, lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', ConversationSchema);
```

#### Why this Compound Index is Critical:
Jab user kisi specific bot (e.g., Gym Bot) par click karta hai, UI query chalti hai:
`Conversation.find({ user: req.user._id, bot: botId }).sort({ lastMessageAt: -1 })`.
Bina compound index ke, MongoDB ko memory me pura collection scan karke sort karna padta (**COLLSCAN**). Is compound index ke sath, database B-Tree index se **single lookup** me latest conversations instantly fetch kar leta hai (**IXSCAN**), jo O(1) ya O(log N) complexity deta hai.

---

### 2. Message Schema & Chronological Index (`backend/models/Message.js`)
```javascript
// backend/models/Message.js
const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Conversation reference is required'],
      index: true,
    },
    role: {
      type: String,
      enum: {
        values: ['user', 'assistant'],
        message: '{VALUE} is not a valid message role',
      },
      required: [true, 'Message role is required'],
    },
    content: {
      type: String,
      required: [true, 'Message content cannot be empty'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['answered', 'refused', 'error'],
      default: 'answered',
      index: true,
    },
    rating: {
      type: String,
      enum: ['up', 'down', null],
      default: null,
    },
    tokensIn: { type: Number, default: 0 },
    tokensOut: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Chronological message lookup index
MessageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model('Message', MessageSchema);
```

---

### 3. Cascade Deletion Logic (`backend/controllers/conversationController.js`)
```javascript
// backend/controllers/conversationController.js
const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    // Strict Ownership Check: Must return 404 (not 403) to prevent resource probing
    const ownerId = conversation.user || conversation.userId;
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    // 1. Delete all associated messages first (Cascade cleanup)
    const deleteResult = await Message.deleteMany({
      $or: [{ conversation: conversation._id }, { conversationId: conversation._id }],
    });

    // 2. Delete the conversation session
    await conversation.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Conversation and all associated messages deleted successfully',
      deletedMessagesCount: deleteResult.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};
```

---

## 6. The Approach We Used and WHY

1. **Normalized Message Collection vs Embedded Array**:
   - Humne messages ko Conversation document ke andar embedded array (`messages: []`) me nahi rakha, balki separate `Message` collection banaya.
   - **Reason**: MongoDB me document size limit **16 MB** hoti hai. Agar koi user lambi conversation karta hai aur pure assistant markdown replies ek hi array me push hote rahein, toh document size limit exceed ho sakti hai aur query performance dramatically slow ho jati hai. Separate collection hone se pagination, sliding-window `limit(10)`, aur message ratings scale karte hain.
2. **`status: 'refused'` vs Hard Delete**:
   - Jab Topic Guard kisi query ko reject karta hai, hum use discard nahi karte, balki `status: 'refused'` mark karke save karte hain.
   - **Reason**: Isse user ko UI me refusal ka soft warning card dikhta hai, admin analytics me blocked jailbreaks count hote hain, aur LLM prompt history banate waqt `status: { $nin: ['refused', 'error'] }` filter use karke safe context pass hota hai.

---

## 7. Alternative Approaches Comparison Table

| Approach | Pros | Cons | Decision |
| :--- | :--- | :--- | :--- |
| **Separated Collections + Compound Index (Our Choice)** | Unlimited message capacity, lightning-fast sorted queries, independent message rating updates. | Requires explicit cascade deletion in controller. | **Selected**: Best for production AI chat platforms. |
| **Embedded Messages Array inside Conversation** | Single read retrieves everything; atomic updates. | Subject to 16MB document limit; heavy network payload even when only fetching conversation titles. | Rejected: Doesn't scale for long chat sessions. |
| **PostgreSQL / SQL Relational Schema** | Native foreign key cascading (`ON DELETE CASCADE`), strict relational schemas. | Rigid schema migrations when adding dynamic AI metadata or custom bot configuration. | Rejected: MERN stack requirements and flexible prompt structures. |

---

## 8. Why Alternatives Were Not Chosen

- **Embedded Arrays** create severe memory overhead on the sidebar query `GET /api/conversations` because fetching 20 conversation titles would load hundreds of heavy markdown messages unnecessarily over the wire.
- **Manual Soft Deletion (`isDeleted: true`) on Messages** leaves dead storage space and complicates index cardinality without tangible user benefit.

---

## 9. Common Mistakes Beginners Make & How to Debug Them

1. **Index Direction Mismatch**:
   - *Mistake*: Querying `.sort({ lastMessageAt: -1 })` jab index sirf `{ lastMessageAt: 1 }` (ascending) par bana ho.
   - *Fix*: MongoDB index build karte waqt sort order match karo: `{ user: 1, bot: 1, lastMessageAt: -1 }`.
2. **Returning 403 Forbidden Instead of 404 on Resource Theft**:
   - *Mistake*: Agar User B kisi unknown ID `/api/conversations/123` par request kare aur server 403 de, toh attacker ko pata chal jata hai ki ID 123 exist karti hai.
   - *Fix*: Hamesha 404 return karo taaki information leak na ho (Per Day 6 Security Rules).
3. **Mongoose `CastError` Crashing the Server**:
   - *Mistake*: Invalid MongoDB ID (e.g. `/api/conversations/abc-123`) pass hone par server 500 error throw kare.
   - *Fix*: [validation.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/middleware/validation.js) me Zod regex `^[0-9a-fA-F]{24}$` lagao jo 400 Bad Request return kare.

---

## 10. Edge Cases & Failure Modes

- **Orphan Messages**: Agar conversation delete karte waqt server crash ho jaye, toh transaction ya cascade `deleteMany` ensure karta hai ki messages clean up ho jayein.
- **Duplicate User Email**: `email` field par `unique: true` constraint hai. MongoDB error code `11000` catch karke `errorHandler.js` clean 400 message deta hai: *"A record with this email already exists"*.
- **Missing Bot Seed Data**: Agar fresh database me bots seed nahi hue hain, `Bot.seedDefaultBots()` app startup par automatically Gym, Coding, Health aur Creative bots create kar deta hai.

---

## 11. How to Test It

1. **Test Cascade Deletion via Automated Test**:
   ```powershell
   npm --prefix backend run test:day6
   ```
   *Verifies:* Conversation deletion completely removes all associated messages (count = 0).
2. **Verify Database Indexes via Mongo Shell**:
   ```javascript
   db.conversations.getIndexes()
   // Should list: { user: 1, bot: 1, lastMessageAt: -1 }
   db.messages.getIndexes()
   // Should list: { conversation: 1, createdAt: 1 }
   ```

---

## 12. Interview Questions With Model Answers

### Q1: "Why did you use a compound index on the Conversation collection instead of multiple single-field indexes?"
> **Model Answer**: "In MongoDB, a query that filters on multiple fields (like `user` and `bot`) and sorts on another (like `lastMessageAt: -1`) cannot be fully satisfied by single-field indexes without an index intersection step and an in-memory sort. By creating a compound index on `{ user: 1, bot: 1, lastMessageAt: -1 }`, the B-Tree index satisfies both the equality filter and the range sort in a single index scan (`IXSCAN`). This completely eliminates in-memory sorting, keeping latency under 5ms even with millions of conversations."

### Q2: "How do you handle data privacy and resource enumeration attacks in your database layer?"
> **Model Answer**: "We implement strict resource ownership validation in both our controller layer and our `getConversationWithOwner` helper. When a user requests, renames, deletes, or rates a conversation or message, we verify that `conversation.user.toString() === req.user._id.toString()`. Crucially, if the resource belongs to another user, we return HTTP `404 Not Found` rather than `403 Forbidden`. This prevents attackers from guessing valid ObjectId strings to map which conversations exist in the database."

---

## 13. Practice Tasks

1. **Task 1 - Add Message Search Index**: Create a text index on `MessageSchema` (`{ content: 'text' }`) to enable full-text keyword search across a user's chat history.
2. **Task 2 - Implement Conversation Pinning**: Add `isPinned: { type: Boolean, default: false }` to `ConversationSchema` and update the compound index to `{ user: 1, isPinned: -1, lastMessageAt: -1 }` so pinned chats stay on top.
3. **Task 3 - TTL Auto-Archival**: Add a MongoDB TTL (Time-To-Live) index on temporary guest conversations so unauthenticated demo chats automatically expire after 7 days.

---

## 14. Improvements

- **MongoDB Multi-Document Transactions**: For high-concurrency environments, wrap `Conversation.deleteOne()` and `Message.deleteMany()` inside an explicit `mongoose.startSession()` transaction session so that if message deletion fails, conversation deletion is rolled back atomically.
