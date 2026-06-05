import React, { useState, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import * as SupabaseService from '../services/SupabaseService';
import './cart-styles.css';

function Cart() {
  const { cart, removeFromCart, updateQuantity, clearCart, totalPrice, totalItems } = useCart();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 640);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 640);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  /**
   * Finalizar la compra
   */
  async function handleCheckout() {
    if (cart.length === 0) {
      setMessage({ type: 'error', text: 'El carrito está vacío' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      // Preparar items para la venta
      const cartItems = cart.map(item => ({
        product_id: item.id,
        cantidad: item.cantidad
      }));

      // Realizar la venta
      const result = await SupabaseService.finalizarCompra(cartItems);
      
      setMessage({
        type: 'success',
        text: result.message
      });

      // Limpiar carrito
      clearCart();

      // Recargar productos (opcional: depende de tu App.js)
      // Aquí el usuario puede necesitar hacer un fetch de productos nuevamente
      setTimeout(() => {
        setMessage(null);
        // Disparar evento personalizado para que App.js recargue datos
        window.dispatchEvent(new Event('checkout-success'));
      }, 2000);
    } catch (error) {
      console.error('❌ Error en checkout:', error);
      setMessage({
        type: 'error',
        text: `Error: ${error.message}`
      });
    } finally {
      setIsLoading(false);
    }
  }

  /**
   * Manejar cambio de cantidad
   */
  function handleQuantityChange(productId, newQuantity) {
    try {
      const numQuantity = parseInt(newQuantity, 10);
      if (isNaN(numQuantity) || numQuantity < 1) return;
      updateQuantity(productId, numQuantity);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message
      });
    }
  }

  // En móviles, mostrar botón flotante y modal
  if (isMobile) {
    return (
      <>
        <button className="cart-floating-button" onClick={() => setShowMobileModal(true)} aria-label="Abrir carrito">
          🛒
          {totalItems > 0 && <span className="cart-floating-badge">{totalItems}</span>}
        </button>

        {showMobileModal && (
          <div className="cart-modal-overlay" onClick={() => setShowMobileModal(false)}>
            <div className="cart-modal-content" onClick={e => e.stopPropagation()}>
              <div className="cart-modal-header">
                <h2>Tu Carrito</h2>
                <button className="cart-modal-close" onClick={() => setShowMobileModal(false)}>✕</button>
              </div>

              <div className="cart-modal-body">
                {message && <div className={`cart-message ${message.type}`}>{message.text}</div>}
                {cart.length === 0 ? (
                  <div className="cart-empty">
                    <p>El carrito está vacío</p>
                    <small>Agrega productos para comenzar</small>
                  </div>
                ) : (
                  <div className="cart-items">
                    {cart.map(item => (
                      <div className="cart-item" key={item.id}>
                        <div className="cart-item-info">
                          <h4 className="cart-item-name">{item.name}</h4>
                          <p className="cart-item-price">${(item.price * item.cantidad).toFixed(2)}</p>
                          <small className="cart-item-unit">${item.price.toFixed(2)} c/u</small>
                        </div>
                        <div className="cart-item-quantity">
                          <div className="quantity-controls">
                            <button className="qty-btn" onClick={() => handleQuantityChange(item.id, item.cantidad - 1)}>−</button>
                            <input type="number" min="1" max={item.stock_bodega} value={item.cantidad} onChange={(e) => handleQuantityChange(item.id, e.target.value)} className="quantity-input" />
                            <button className="qty-btn" onClick={() => handleQuantityChange(item.id, item.cantidad + 1)} disabled={item.cantidad >= item.stock_bodega}>+</button>
                          </div>
                        </div>
                        <button className="cart-item-remove" onClick={() => removeFromCart(item.id)}>🗑️</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {cart.length > 0 && (
                <div className="cart-modal-footer">
                  <div className="cart-summary">
                    <div className="summary-row total">
                      <span>Total:</span>
                      <span>${totalPrice.toFixed(2)}</span>
                    </div>
                  </div>
                  <button className="btn-checkout" onClick={handleCheckout} disabled={isLoading || cart.length === 0}>
                    {isLoading ? 'Procesando...' : 'Comprar'}
                  </button>
                  <button className="btn-secondary-modal" onClick={() => { if (window.confirm('¿Limpiar carrito?')) clearCart(); }}>
                    Limpiar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  // Desktop
  if (isCollapsed && cart.length === 0) {
    return null;
  }

  return (
    <aside className={`cart-container ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="cart-header">
        <button
          className="cart-toggle"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label="Alternar carrito"
        >
          🛒 Carrito {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
        </button>
        {!isCollapsed && cart.length > 0 && (
          <button
            className="cart-clear"
            onClick={() => {
              if (window.confirm('¿Limpiar carrito?')) {
                clearCart();
              }
            }}
            aria-label="Limpiar carrito"
          >
            ×
          </button>
        )}
      </div>

      {!isCollapsed && (
        <div className="cart-content">
          {message && (
            <div className={`cart-message ${message.type}`}>
              {message.text}
            </div>
          )}

          {cart.length === 0 ? (
            <div className="cart-empty">
              <p>El carrito está vacío</p>
              <small>Agrega productos para comenzar</small>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {cart.map(item => (
                  <div className="cart-item" key={item.id}>
                    <div className="cart-item-info">
                      <h4 className="cart-item-name">{item.name}</h4>
                      <p className="cart-item-price">
                        ${(item.price * item.cantidad).toFixed(2)}
                      </p>
                      <small className="cart-item-unit">
                        ${item.price.toFixed(2)} c/u
                      </small>
                    </div>

                    <div className="cart-item-quantity">
                      <label htmlFor={`qty-${item.id}`} className="quantity-label">
                        Cantidad:
                      </label>
                      <div className="quantity-controls">
                        <button
                          className="qty-btn"
                          onClick={() => handleQuantityChange(item.id, item.cantidad - 1)}
                          aria-label="Disminuir cantidad"
                        >
                          −
                        </button>
                        <input
                          id={`qty-${item.id}`}
                          type="number"
                          min="1"
                          max={item.stock_bodega}
                          value={item.cantidad}
                          onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                          className="quantity-input"
                        />
                        <button
                          className="qty-btn"
                          onClick={() => handleQuantityChange(item.id, item.cantidad + 1)}
                          aria-label="Incrementar cantidad"
                          disabled={item.cantidad >= item.stock_bodega}
                        >
                          +
                        </button>
                      </div>
                      <small className="stock-available">
                        Stock: {item.stock_bodega}
                      </small>
                    </div>

                    <button
                      className="cart-item-remove"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <div className="summary-row">
                  <span>Subtotal:</span>
                  <span>${totalPrice.toFixed(2)}</span>
                </div>
                <div className="summary-row total">
                  <span>Total a pagar:</span>
                  <span>${totalPrice.toFixed(2)}</span>
                </div>
                <div className="summary-row items-count">
                  <span>Items:</span>
                  <span>{totalItems}</span>
                </div>
              </div>

              <button
                className="btn-checkout"
                onClick={handleCheckout}
                disabled={isLoading || cart.length === 0}
              >
                {isLoading ? 'Procesando...' : 'Finalizar Compra'}
              </button>
            </>
          )}
        </div>
      )}
    </aside>
  );
}

export default Cart;
