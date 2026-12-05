const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

// Load environment variables
dotenv.config();

const { connectDB, getDbStatus } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { aiProvider } = require('./services/aiProvider');

// Route files
const authRoutes = require('./routes/authRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const chatRoutes = require('./routes/chatRoutes');
const aiRoutes = require('./routes/aiRoutes');
const adminRoutes = require('./routes/adminRoutes');
const Bot = require('./models/Bot');
const User = require('./models/User');
const jwt = require('jsonwebtoken');
const { listBots } = require('./controllers/aiController');
const { initChatSocket } = require('./sockets/chat.socket');




// Initialize express app and HTTP server
const app = express();
const server = http.createServer(app);

app.set('trust proxy', 1);   // <-- ye add karo

// Connect to Database
connectDB().then(() => {
  Bot.seedDefaultBots().catch((err) => console.warn('[Bot Seed] Skipped:', err.message));
});

// 1. Helmet Security Headers (Day 11 - Requirement 1)
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows flexible API clients & dev setups
    crossOriginEmbedderPolicy: false,
  })
);

// 2. Strict CORS setup (Day 11 - Requirement 1)
// Normalize CLIENT_URL by stripping trailing slash for consistent comparison
const normalizeUrl = (url) => (url ? url.replace(/\/+$/, '') : '');
const clientUrl = normalizeUrl(process.env.CLIENT_URL);

const allowedOrigins = [
  clientUrl,
  ...(process.env.NODE_ENV !== 'production'
    ? ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000']
    : []),
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser agents (Postman, curl, internal tests) without Origin header
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const corsErr = new Error(`CORS policy violation: Origin '${origin}' is not allowed`);
    corsErr.statusCode = 403;
    corsErr.code = 'CORS_FORBIDDEN';
    return callback(corsErr, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie', 'X-Requested-With', 'x-test-rate-limit'],
};

app.use(cors(corsOptions));

// 3. Rate Limiters (Day 11 - Requirement 1)
// Strict Auth Rate Limiter: max 20 requests per 15 min on /api/auth (production)
// In development, allow more requests for easier testing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  skip: (req) => process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit'],
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    error: 'Too many authentication attempts from this IP, please try again after 15 minutes',
    message: 'Too many authentication attempts from this IP, please try again after 15 minutes',
  },
});

// General API Rate Limiter: max 300 requests per 15 min on all /api routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  skip: (req) => {
    // Health checks and test runs without explicit rate limit test are skipped
    if (req.path === '/health' || req.path === '/api/health') return true;
    return process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit'];
  },
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    error: 'API rate limit exceeded, please slow down your requests',
    message: 'API rate limit exceeded, please slow down your requests',
  },
});

// Cookie parser middleware (lightweight native parser)
app.use((req, res, next) => {
  req.cookies = {};
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    cookieHeader.split(';').forEach((cookie) => {
      const parts = cookie.split('=');
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      req.cookies[key] = decodeURIComponent(val);
    });
  }
  next();
});

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HTTP Request Logger
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Socket.io setup (Initialized for real-time chat architecture)
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Socket.io Handshake Authentication Middleware (Day 8 - Section 4.6)
io.use(async (socket, next) => {
  try {
    const rawToken =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization;

    if (!rawToken) {
      const err = new Error('Authentication error: Token required in auth.token handshake');
      err.data = { code: 'NO_TOKEN' };
      return next(err);
    }

    const token = rawToken.startsWith('Bearer ') ? rawToken.slice(7) : rawToken;
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_key_change_me');

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      const err = new Error('Authentication error: User not found');
      err.data = { code: 'USER_NOT_FOUND' };
      return next(err);
    }

    // Attach authenticated user to socket
    socket.user = user;
    next();
  } catch (err) {
    const authErr = new Error(`Authentication error: ${err.message}`);
    authErr.data = { code: 'INVALID_TOKEN' };
    return next(authErr);
  }
});

// Register Day 8 Real-time Chat Socket handlers
initChatSocket(io);

// Attach io to req object so controllers can emit events if needed
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Health check endpoint handler (Day 11 - Requirement 7)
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

// Root health endpoints (/health and /api/health)
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Root API Welcome Route
app.get('/', (req, res) => {
  res.json({
    name: 'Multi-Bot AI Chat Platform API',
    version: '1.0.0',
    status: 'online',
    endpoints: {
      health: '/health',
      apiHealth: '/api/health',
      auth: '/api/auth',
      conversations: '/api/conversations',
      chat: '/api/chat',
    },
  });
});

// Mount Routers with rate limiting
app.use('/api/', apiLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);
app.get('/api/bots', listBots);

// 404 Route Not Found handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl} - Route not found`,
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`[Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

module.exports = { app, server, io };