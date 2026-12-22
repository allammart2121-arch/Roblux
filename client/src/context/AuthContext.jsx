import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService, getAuthTokenKey } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModal, setAuthModal] = useState(null); // 'login' | 'register' | null
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadUser = async () => {
    const tokenKey = getAuthTokenKey();
    const token = localStorage.getItem(tokenKey);
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const data = await apiService.getProfile();
      if (data.success) {
        setUser(data.user);
      } else {
        localStorage.removeItem(tokenKey);
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to load user profile:', err);
      localStorage.removeItem(tokenKey);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const refreshBalance = async () => {
    const token = localStorage.getItem(getAuthTokenKey());
    if (!token) return;
    try {
      const data = await apiService.getWalletBalance();
      if (data && data.success && typeof data.walletBalance === 'number') {
        setUser(prev => {
          if (!prev) return prev;
          if (prev.walletBalance !== data.walletBalance) {
            return { ...prev, walletBalance: data.walletBalance };
          }
          return prev;
        });
      }
    } catch (err) {
      console.error('Error refreshing balance:', err);
    }
  };

  useEffect(() => {
    loadUser();

    // Auto-refresh balance every 10 seconds without freezing
    const interval = setInterval(() => {
      const token = localStorage.getItem(getAuthTokenKey());
      if (token) {
        refreshBalance();
      }
    }, 10000);

    const handleFocus = () => {
      const token = localStorage.getItem(getAuthTokenKey());
      if (token) {
        refreshBalance();
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const login = async (credentials) => {
    const data = await apiService.login(credentials);
    if (data.success) {
      localStorage.setItem(getAuthTokenKey(), data.token);
      setUser(data.user);
      setAuthModal(null);
      showToast(data.message || '¡Bienvenido de nuevo!');
      return data;
    }
  };

  const register = async (userData) => {
    const data = await apiService.register(userData);
    if (data.success) {
      localStorage.setItem(getAuthTokenKey(), data.token);
      setUser(data.user);
      setAuthModal(null);
      showToast(data.message || '¡Cuenta creada exitosamente!');
      return data;
    }
  };

  const logout = () => {
    localStorage.removeItem(getAuthTokenKey());
    setUser(null);
    showToast('Has cerrado sesión correctamente.', 'success');
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      refreshBalance,
      authModal,
      setAuthModal,
      walletModalOpen,
      setWalletModalOpen,
      toast,
      showToast
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
