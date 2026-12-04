import { io } from 'socket.io-client';
import { API_URL } from '../utils/constants';

// Derive Socket server origin from API URL (e.g. http://localhost:5000)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api\/?$/, '');

let socket = null;

/**
 * Initializes and returns the active Socket.io instance with authentication
 */
export const connectSocket = (token) => {
  if (!token) {
    disconnectSocket();
    return null;
  }

  // If socket exists, update token and reconnect if needed
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  // Initialize new socket instance
  socket = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    autoConnect: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected successfully with ID:', socket.id);
  });

  socket.on('connect_error', (err) => {
    console.warn('[Socket] Connection authentication error:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  return socket;
};

/**
 * Updates the authentication token on the active socket (used after silent refresh)
 */
export const updateSocketToken = (newToken) => {
  if (socket) {
    socket.auth = { token: newToken };
    if (socket.connected) {
      // Re-handshake with the newly refreshed access token
      socket.disconnect().connect();
    }
  }
};

/**
 * Disconnects and destroys the active socket instance (used on logout)
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    console.log('[Socket] Disconnected and socket instance cleared');
  }
};

/**
 * Returns the current socket instance
 */
export const getSocket = () => socket;

/**
 * Helper to emit 'chat:send' payload { conversationId, content }
 */
export const sendChatMessage = ({ conversationId, content }) => {
  if (!socket || !socket.connected) {
    throw new Error('Socket is not connected to the chat server');
  }
  socket.emit('chat:send', { conversationId, content });
};

export default {
  connectSocket,
  updateSocketToken,
  disconnectSocket,
  getSocket,
  sendChatMessage,
};
