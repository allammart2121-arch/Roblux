import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService, getAuthToken, setAuthToken, clearAuthToken, isAdminPortal } from '../services/api';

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
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const data = await apiService.getProfile();
      if (data.success && data.user) {
        // On /admin portal, only auto-restore if the user is actually an admin
        if (isAdminPortal() && data.user.role !== 'admin') {
          clearAuthToken();
          setUser(null);
        } else {
          // Ensure token is synced to the dedicated key (migrates legacy admin tokens cleanly)
          setAuthToken(token);
          setUser(data.user);
        }
      } else {
        clearAuthToken();
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to load user profile:', err);
      // Only clear token on explicit auth rejection, never on transient network/cold-start errors
      if (err?.status === 401 || err?.status === 403) {
        clearAuthToken();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshBalance = async () => {
    const token = getAuthToken();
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

    const interval = setInterval(() => {
      if (getAuthToken()) {
        refreshBalance();
      }
    }, 10000);

    const handleFocus = () => {
      if (getAuthToken()) {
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
      setAuthToken(data.token);
      setUser(data.user);
      setAuthModal(null);
      showToast(data.message || '¡Bienvenido de nuevo!');
      return data;
    }
  };

  const register = async (userData) => {
    const data = await apiService.register(userData);
    if (data.success) {
      setAuthToken(data.token);
      setUser(data.user);
      setAuthModal(null);
      showToast(data.message || '¡Cuenta creada exitosamente!');
      return data;
    }
  };

  const logout = () => {
    clearAuthToken();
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
