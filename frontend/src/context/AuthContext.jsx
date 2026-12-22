import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('thrifty_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed.user);
        setToken(parsed.token);
      } catch (err) {
        localStorage.removeItem('thrifty_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('thrifty_user', JSON.stringify({ user: data.user, token: data.token }));
      return { success: true, user: data.user };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please check your credentials.',
      };
    }
  };

  const register = async (name, email, password, role = 'buyer') => {
    try {
      const { data } = await api.post('/auth/register', { name, email, password, role });
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('thrifty_user', JSON.stringify({ user: data.user, token: data.token }));
      return { success: true, user: data.user };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed. Try a different email.',
      };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('thrifty_user');
  };

  const updateProfile = async (updatedData) => {
    try {
      const { data } = await api.put('/users/profile', updatedData);
      const updatedUser = { 
        ...user, 
        ...data.user,
        avatar: updatedData.avatar !== undefined ? updatedData.avatar : (data.user?.avatar || ''),
      };
      setUser(updatedUser);
      localStorage.setItem('thrifty_user', JSON.stringify({ user: updatedUser, token }));
      return { success: true, user: updatedUser };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update profile',
      };
    }
  };

  const deleteAccount = async () => {
    try {
      await api.delete('/users/profile');
      logout();
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to delete account',
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token,
        login,
        register,
        logout,
        updateProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

