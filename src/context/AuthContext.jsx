import React, { createContext, useEffect, useState } from 'react';
import apiClient from '../config/api';

export const AuthContext = createContext();
const clearStoredAuth = () => {
  localStorage.removeItem('skillbridge-user');
  localStorage.removeItem('skillbridge-token');
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('skillbridge-token');
    if (!token) { setLoading(false); return () => { active = false; }; }
    apiClient.get('/auth/profile')
      .then(({ data }) => {
        if (!active) return;
        const user = data?.user || null;
        if (user) {
          localStorage.setItem('skillbridge-user', JSON.stringify(user));
          setCurrentUser(user);
        } else clearStoredAuth();
      })
      .catch(() => { if (active) { clearStoredAuth(); setCurrentUser(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const signup = async (email, password, name) => {
    const { data } = await apiClient.post('/auth/signup', { email, password, name });
    if (data.token) localStorage.setItem('skillbridge-token', data.token);
    if (data.user) {
      localStorage.setItem('skillbridge-user', JSON.stringify(data.user));
      setCurrentUser(data.user);
    }
    return data;
  };

  const login = async (email, password) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    localStorage.setItem('skillbridge-token', data.token);
    localStorage.setItem('skillbridge-user', JSON.stringify(data.user));
    setCurrentUser(data.user);
    return data;
  };

  const logout = async () => {
    clearStoredAuth();
    setCurrentUser(null);
  };

  return <AuthContext.Provider value={{ currentUser, signup, login, logout, loading }}>{children}</AuthContext.Provider>;
};
