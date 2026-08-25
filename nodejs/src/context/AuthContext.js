import React, { createContext, useContext, useState, useEffect } from 'react';
import apiService from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('mpsc_token');
      if (token) {
        try {
          const response = await apiService.verifyToken();
          setUser(response.user);
        } catch (error) {
          localStorage.removeItem('mpsc_token');
          localStorage.removeItem('mpsc_user');
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await apiService.login(email, password);
      setUser(response.user);
      localStorage.setItem('mpsc_token', response.token);
      localStorage.setItem('mpsc_user', JSON.stringify(response.user));
      return response.user;
    } catch (error) {
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await apiService.register(userData);
      return response;
    } catch (error) {
      throw error;
    }
  };

  const verifyOTP = async (email, otp) => {
    try {
      const response = await apiService.verifyOTP(email, otp);
      return response;
    } catch (error) {
      throw error;
    }
  };

  const resendOTP = async (email) => {
    try {
      const response = await apiService.resendOTP(email);
      return response;
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('mpsc_token');
    localStorage.removeItem('mpsc_user');
    localStorage.removeItem('mpsc_test_session');
  };

  const value = {
    user,
    login,
    logout,
    register,
    verifyOTP,
    resendOTP,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};