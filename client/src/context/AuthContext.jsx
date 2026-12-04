import { createContext, useState, useEffect, useCallback } from 'react';
import api, { setAccessToken, setAuthFailedHandler } from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Logout function
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      setAccessToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  // Hook up api.js refresh failure callback to log user out
  useEffect(() => {
    setAuthFailedHandler(() => {
      setAccessToken(null);
      setToken(null);
      setUser(null);
    });
  }, []);

  // Silent refresh on initial page load so user stays logged in after refresh
  useEffect(() => {
    const trySilentRefresh = async () => {
      try {
        const res = await api.post('/auth/refresh');
        const accessToken = res.data.accessToken || res.data.token;
        setAccessToken(accessToken);
        setToken(accessToken);
        setUser(res.data.user);
      } catch (err) {
        // Not logged in or expired refresh token
        setAccessToken(null);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    trySilentRefresh();
  }, []);

  // Login handler
  const login = async ({ email, password }) => {
    const res = await api.post('/auth/login', { email, password });
    const accessToken = res.data.accessToken || res.data.token;
    setAccessToken(accessToken);
    setToken(accessToken);
    setUser(res.data.user);
    return res.data;
  };

  // Signup handler
  const signup = async ({ name, email, password }) => {
    const res = await api.post('/auth/register', { name, email, password });
    const accessToken = res.data.accessToken || res.data.token;
    setAccessToken(accessToken);
    setToken(accessToken);
    setUser(res.data.user);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken: token,
        loading,
        login,
        signup,
        logout,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
