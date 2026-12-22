import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const isOwnListing = (product, user) => {
  const userId = user?._id || user?.id;
  const sellerId = product?.seller?._id || product?.seller;
  return Boolean(userId && sellerId && String(sellerId) === String(userId));
};

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState(() => {
    const saved = localStorage.getItem('thrifty_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('thrifty_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product) => {
    if (isOwnListing(product, user)) return;

    setCartItems((prev) => {
      // Thrift items are unique pre-loved pieces, so if already in cart, don't duplicate
      const exists = prev.find((item) => item._id === product._id);
      if (exists) return prev;
      return [...prev, product];
    });
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item._id !== productId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const isInCart = (productId) => {
    return cartItems.some((item) => item._id === productId);
  };

  const subtotal = cartItems.reduce((acc, item) => acc + (item.price || 0), 0);
  const shippingFee = cartItems.length > 0 ? 150 : 0; // Rs. 150 delivery in Nepal
  const totalAmount = subtotal + shippingFee;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        subtotal,
        shippingFee,
        totalAmount,
        itemCount: cartItems.length,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

