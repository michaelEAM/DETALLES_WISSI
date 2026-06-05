import React, { createContext, useContext, useState, useCallback } from 'react';

// 🛒 Crear el contexto del carrito
const CartContext = createContext();

/**
 * Hook para usar el carrito en cualquier componente
 * @returns {Object} - {cart, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice}
 */
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }
  return context;
}

/**
 * Proveedor del contexto del carrito
 * Debe envolver la aplicación (en App.js)
 */
export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  /**
   * Agregar producto al carrito o incrementar cantidad si ya existe
   * @param {Object} product - Objeto del producto
   * @param {number} cantidad - Cantidad a agregar (default: 1)
   */
  const addToCart = useCallback((product, cantidad = 1) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      
      if (existingItem) {
        // Si el producto ya existe, incrementar cantidad
        const nuevaCantidad = existingItem.cantidad + cantidad;
        const stockDisponible = product.stock_bodega || 0;
        
        if (nuevaCantidad > stockDisponible) {
          throw new Error(
            `No hay suficiente stock. Disponible: ${stockDisponible}, Solicitado: ${nuevaCantidad}`
          );
        }
        
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, cantidad: nuevaCantidad }
            : item
        );
      } else {
        // Nuevo producto en el carrito
        if (cantidad > (product.stock_bodega || 0)) {
          throw new Error(
            `No hay suficiente stock. Disponible: ${product.stock_bodega || 0}`
          );
        }
        
        return [
          ...prevCart,
          {
            id: product.id,
            name: product.name || product.nombre,
            price: product.price || product.precio,
            cantidad,
            stock_bodega: product.stock_bodega || 0,
            product // Guardar referencia al producto completo
          }
        ];
      }
    });
  }, []);

  /**
   * Eliminar producto del carrito
   * @param {string} productId - ID del producto
   */
  const removeFromCart = useCallback((productId) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
  }, []);

  /**
   * Actualizar cantidad de un producto en el carrito
   * @param {string} productId - ID del producto
   * @param {number} nuevaCantidad - Nueva cantidad
   */
  const updateQuantity = useCallback((productId, nuevaCantidad) => {
    setCart(prevCart =>
      prevCart.map(item => {
        if (item.id === productId) {
          if (nuevaCantidad <= 0) {
            return null; // Eliminar si la cantidad es 0 o menor
          }
          if (nuevaCantidad > item.stock_bodega) {
            throw new Error(
              `Stock insuficiente. Disponible: ${item.stock_bodega}`
            );
          }
          return { ...item, cantidad: nuevaCantidad };
        }
        return item;
      }).filter(item => item !== null)
    );
  }, []);

  /**
   * Limpiar todo el carrito
   */
  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  /**
   * Calcular total de items en el carrito
   */
  const totalItems = cart.reduce((sum, item) => sum + item.cantidad, 0);

  /**
   * Calcular precio total
   */
  const totalPrice = cart.reduce(
    (sum, item) => sum + (item.price * item.cantidad),
    0
  );

  const value = {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}
