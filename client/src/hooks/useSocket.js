import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from './useAuth';
import {
  connectSocket,
  updateSocketToken,
  disconnectSocket,
  getSocket,
} from '../services/socket';

/**
 * useSocket Hook (Day 8 - Section 4.6)
 * - Connects only when logged in with auth: { token }
 * - Reconnects with fresh token after silent refresh
 * - Disconnects on logout
 * - Exposes socket state and event subscription helpers
 */
export const useSocket = () => {
  const { accessToken, isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const previousTokenRef = useRef(null);

  // Connect / Reconnect / Disconnect based on auth state
  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectSocket();
      setIsConnected(false);
      setSocketError(null);
      previousTokenRef.current = null;
      return;
    }

    // If token refreshed, update auth token and reconnect
    if (previousTokenRef.current && previousTokenRef.current !== accessToken) {
      updateSocketToken(accessToken);
      previousTokenRef.current = accessToken;
      return;
    }

    // Connect with active access token
    const s = connectSocket(accessToken);
    previousTokenRef.current = accessToken;

    if (!s) return;

    const onConnect = () => {
      setIsConnected(true);
      setSocketError(null);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onConnectError = (err) => {
      setIsConnected(false);
      setSocketError(err?.message || 'Socket connection failed');
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);

    // Initial check if already connected
    if (s.connected) {
      setIsConnected(true);
    }

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('connect_error', onConnectError);
    };
  }, [isAuthenticated, accessToken]);

  // Helper to send a message via 'chat:send'
  const sendMessage = useCallback(({ conversationId, content }) => {
    const s = getSocket();
    if (!s || !s.connected) {
      throw new Error('Socket is not connected. Please verify authentication.');
    }
    s.emit('chat:send', { conversationId, content });
  }, []);

  // Helper to join conversation room
  const joinConversation = useCallback((conversationId) => {
    const s = getSocket();
    if (s && conversationId) {
      s.emit('join_conversation', conversationId);
    }
  }, []);

  // Helper to leave conversation room
  const leaveConversation = useCallback((conversationId) => {
    const s = getSocket();
    if (s && conversationId) {
      s.emit('leave_conversation', conversationId);
    }
  }, []);

  return {
    socket: getSocket(),
    isConnected,
    socketError,
    sendMessage,
    joinConversation,
    leaveConversation,
  };
};

export default useSocket;
