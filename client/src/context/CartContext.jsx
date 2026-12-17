import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { apiService } from '../services/api';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { showToast } = useAuth();
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('roblox_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  const syncCartWithSettings = useCallback((settings) => {
    if (!settings) return;
    const unitPrice = typeof settings.robuxUnitPrice === 'number' ? settings.robuxUnitPrice : 0.01;
    const extraFee = typeof settings.robuxExtraFee === 'number' ? settings.robuxExtraFee : 0.60;

    setCartItems(prev => {
      let changed = false;
      const updated = prev.map(item => {
        if (item.product?.id && item.product.id.startsWith('robux-custom-')) {
          const robuxAmt = parseInt(item.product.id.replace('robux-custom-', ''), 10) || 50;
          const exactPrice = Number(((robuxAmt * unitPrice) + extraFee).toFixed(2));
          if (item.product.price !== exactPrice) {
            changed = true;
            return { ...item, product: { ...item.product, price: exactPrice } };
          }
        }
        return item;
      });
      return changed ? updated : prev;
    });
  }, []);

  useEffect(() => {
    apiService.getSettings()
      .then(res => {
        if (res.success && res.settings) {
          syncCartWithSettings(res.settings);
        }
      })
      .catch(() => {});
  }, [syncCartWithSettings]);

  useEffect(() => {
    localStorage.setItem('roblox_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product, quantity = 1) => {
    setCartItems(prev => {
      const existingIndex = prev.findIndex(item => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + quantity;
        if (newQty > product.stock) {
          showToast(`No hay más stock disponible para ${product.title}`, 'error');
          return prev;
        }
        updated[existingIndex] = {
          ...updated[existingIndex],
          product,
          quantity: newQty
        };
        showToast(`Cantidad actualizada en el carrito (${newQty})`);
        return updated;
      } else {
        if (quantity > product.stock) {
          showToast(`Stock insuficiente para ${product.title}`, 'error');
          return prev;
        }
        showToast(`¡${product.title} añadido al carrito!`);
        return [...prev, { product, quantity }];
      }
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId) => {
    setCartItems(prev => prev.filter(item => item.product.id !== productId));
    showToast('Producto eliminado del carrito.', 'success');
  };

  const updateQuantity = (productId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          if (newQty > item.product.stock) {
            showToast(`Máximo stock alcanzado (${item.product.stock})`, 'error');
            return item;
          }
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = cartItems.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      syncCartWithSettings,
      totalItems,
      totalAmount,
      isCartOpen,
      setIsCartOpen
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
