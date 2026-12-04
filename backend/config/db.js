const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the provided MONGO_URI.
 * Supports auto-retry and connection state tracking.
 */
const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGO_URI || 'mongodb://localhost:27017/chatbot_db';

  // Check actual mongoose connection state instead of local variable
  if (mongoose.connection.readyState === 1) {
    console.log('[DB] Using existing MongoDB connection');
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`[DB] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn.connection;
  } catch (error) {
    console.error(`[DB] MongoDB Connection Error: ${error.message}`);
    // Do not crash the entire process immediately in development so health endpoints remain responsive
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    return null;
  }
};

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

module.exports = {
  connectDB,
  getDbStatus,
};
