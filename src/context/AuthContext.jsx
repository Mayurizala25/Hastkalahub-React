import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api, { authAPI, clearAuthStorage, getAuthSession, isTokenExpired, saveAuthSession } from '../api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(getAuthSession().token);

  useEffect(() => {
    const restore = async () => {
      const session = getAuthSession();
      if (!session.token || isTokenExpired(session.token)) {
        logout(false);
        setLoading(false);
        return;
      }

      api.defaults.headers.common.Authorization = `Bearer ${session.token}`;
      setToken(session.token);

      if (session.user) {
        setUser(session.user);
      }

      try {
        const res = await authAPI.getProfile();
        const profile = res.data?.data || res.data?.user;
        if (!profile) throw new Error('Missing profile');
        saveAuthSession(session.token, profile);
        setUser(profile);
      } catch {
        logout(false);
      } finally {
        setLoading(false);
      }
    };

    restore();
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { token: newToken, user: userData } = res.data;
    saveAuthSession(newToken, userData);
    api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    return res.data;
  };

  const logout = (showToast = true) => {
    clearAuthStorage();
    delete api.defaults.headers.common.Authorization;
    delete api.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
    if (showToast) toast.success('Logged out successfully');
  };

  const updateProfile = async (data) => {
    const res = await authAPI.updateProfile(data);
    const profile = res.data?.user || res.data?.data;
    if (profile) {
      setUser(profile);
      if (token) saveAuthSession(token, profile);
    }
    return profile;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
