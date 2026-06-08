import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import BarcodeScanner from './BarcodeScanner';
import * as SupabaseService from '../services/SupabaseService';
import './caja-registradora.css';

export default function CajaRegistradora({ products = [] }) {
  const navigate = useNavigate();
  
  // Búsqueda y filtrado
  const [searchText, setSearchText] = useState('');
  const [searchType, setSearchType] = useState('nombre'); // 'nombre' o 'codigo'
  const [scannerOpen, setScannerOpen] = useState(false);
  
  // Carrito local (solo para ventas)
  const [cartItems, setCartItems] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  
  // Layout responsive
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  // Detectar cambios de tamaño
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Filtrar productos con stock_tienda > 0
  const availableProducts = products.filter(p => (p.stock_tienda || 0) > 0);

  // Filtrar por búsqueda
  const filteredProducts = availableProducts.filter(p => {
    const searchLower = searchText.toLowerCase();
    if (searchType === 'nombre') {
      return (p.name || p.nombre || '').toLowerCase().includes(searchLower) ||
             (p.description || p.descripcion || '').toLowerCase().includes(searchLower);
    } else {
      return (p.code || p.codigo || '').toLowerCase().includes(searchLower);
    }
  });

  // Agregar producto al carrito
  const handleAddToCart = useCallback((product) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        const newQty = existing.cantidad + 1;
        if (newQty > (product.stock_tienda || 0)) {
          setMessage({ type: 'error', text: `Stock máximo: ${product.stock_tienda}` });
          return prev;
        }
        return prev.map(item =>
          item.id === product.id ? { ...item, cantidad: newQty } : item
        );
      } else {
        return [...prev, {
          id: product.id,
          name: product.name || product.nombre,
          price: product.price || product.precio,
          stock_tienda: product.stock_tienda,
          cantidad: 1
        }];
      }
    });
  }, []);

  // Actualizar cantidad
  const handleUpdateQuantity = useCallback((productId, newQty) => {
    setCartItems(prev =>
      prev.map(item => {
        if (item.id === productId) {
          const qty = Math.max(1, newQty);
          if (qty > item.stock_tienda) {
            setMessage({ type: 'error', text: `Stock máximo: ${item.stock_tienda}` });
            return item;
          }
          return { ...item, cantidad: qty };
        }
        return item;
      })
    );
  }, []);

  // Eliminar del carrito
  const handleRemoveFromCart = useCallback((productId) => {
    setCartItems(prev => prev.filter(item => item.id !== productId));
  }, []);

  // Calcular totales
  const totalItems = cartItems.reduce((sum, item) => sum + item.cantidad, 0);
  const totalPrice = cartItems.reduce((sum, item) => sum + (item.price * item.cantidad), 0);

  // Manejar escaneo de código
  const handleBarcodeScan = useCallback((barcode) => {
    setScannerOpen(false);
    const product = availableProducts.find(p =>
      (p.code || p.codigo || '').toLowerCase() === barcode.toLowerCase()
    );
    if (product) {
      handleAddToCart(product);
      setMessage({ type: 'success', text: `Agregado: ${product.name || product.nombre}` });
    } else {
      setMessage({ type: 'error', text: 'Código de barras no encontrado' });
    }
  }, [availableProducts, handleAddToCart]);

  // Finalizar venta
  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      setMessage({ type: 'error', text: 'El carrito está vacío' });
      return;
    }

    setIsProcessing(true);
    setMessage(null);

    try {
      const result = await SupabaseService.finalizarVentaCaja(cartItems);
      setLastSale(result);
      setShowReceipt(true);
      setCartItems([]);
      setMessage({ type: 'success', text: 'Venta registrada exitosamente' });
    } catch (error) {
      console.error('Error en venta:', error);
      setMessage({ type: 'error', text: `Error: ${error.message}` });
    } finally {
      setIsProcessing(false);
    }
  };

  // Limpiar carrito
  const handleClearCart = () => {
    if (window.confirm('¿Limpiar carrito?')) {
      setCartItems([]);
    }
  };

  if (isMobile) {
    return <CajaRegistradoraMobile {...{
      filteredProducts,
      cartItems,
      totalItems,
      totalPrice,
      message,
      isProcessing,
      showReceipt,
      lastSale,
      searchText,
      setSearchText,
      searchType,
      setSearchType,
      scannerOpen,
      setScannerOpen,
      handleAddToCart,
      handleUpdateQuantity,
      handleRemoveFromCart,
      handleBarcodeScan,
      handleCheckout,
      handleClearCart,
      setShowReceipt,
      navigate
    }} />;
  }

  return (
    <div className="caja-container">
      <header className="caja-header">
        <h1>🛒 Caja Registradora</h1>
        <button className="btn-back" onClick={() => navigate('/')}>← Volver</button>
      </header>

      <div className="caja-content">
        {/* LADO IZQUIERDO: Productos */}
        <section className="caja-products-section">
          <h2>Productos Disponibles ({filteredProducts.length})</h2>

          {/* Buscadores */}
          <div className="caja-search-container">
            <div className="search-tabs">
              <button
                className={`tab ${searchType === 'nombre' ? 'active' : ''}`}
                onClick={() => setSearchType('nombre')}
              >
                🔍 Nombre
              </button>
              <button
                className={`tab ${searchType === 'codigo' ? 'active' : ''}`}
                onClick={() => setSearchType('codigo')}
              >
                📱 Código
              </button>
            </div>

            <div className="search-input-group">
              <input
                type="text"
                placeholder={searchType === 'nombre' ? 'Buscar por nombre...' : 'Buscar por código...'}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="search-input"
              />
              <button className="btn-scanner" onClick={() => setScannerOpen(true)}>
                📷 Escanear
              </button>
            </div>

            {scannerOpen && (
              <BarcodeScanner
                onScan={handleBarcodeScan}
                onClose={() => setScannerOpen(false)}
              />
            )}
          </div>

          {/* Lista de productos */}
          <div className="caja-products-grid">
            {filteredProducts.length > 0 ? (
              filteredProducts.map(product => (
                <div className="caja-product-card" key={product.id}>
                  <div className="product-header">
                    <h3>{product.name || product.nombre}</h3>
                    <span className="product-code">{product.code || product.codigo}</span>
                  </div>
                  <div className="product-info">
                    <span className="product-price">${(product.price || product.precio).toFixed(2)}</span>
                    <span className="product-stock">Stock: {product.stock_tienda}</span>
                  </div>
                  <button
                    className="btn-add-cart"
                    onClick={() => handleAddToCart(product)}
                    disabled={product.stock_tienda <= 0}
                  >
                    + Agregar
                  </button>
                </div>
              ))
            ) : (
              <div className="no-products">
                <p>No hay productos disponibles con stock en tienda</p>
              </div>
            )}
          </div>
        </section>

        {/* LADO DERECHO: Carrito */}
        <aside className="caja-cart-section">
          <div className="caja-cart-header">
            <h2>🛒 Carrito ({totalItems})</h2>
            {cartItems.length > 0 && (
              <button className="btn-clear-cart" onClick={handleClearCart}>✕</button>
            )}
          </div>

          {message && (
            <div className={`caja-message ${message.type}`}>
              {message.text}
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="caja-cart-empty">
              <p>El carrito está vacío</p>
            </div>
          ) : (
            <>
              <div className="caja-cart-items">
                {cartItems.map(item => (
                  <div className="caja-cart-item" key={item.id}>
                    <div className="item-info">
                      <h4>{item.name}</h4>
                      <p className="item-price">${(item.price * item.cantidad).toFixed(2)}</p>
                      <small>${item.price.toFixed(2)} c/u</small>
                    </div>

                    <div className="item-quantity">
                      <button
                        className="qty-btn"
                        onClick={() => handleUpdateQuantity(item.id, item.cantidad - 1)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={item.stock_tienda}
                        value={item.cantidad}
                        onChange={(e) => handleUpdateQuantity(item.id, parseInt(e.target.value))}
                        className="qty-input"
                      />
                      <button
                        className="qty-btn"
                        onClick={() => handleUpdateQuantity(item.id, item.cantidad + 1)}
                        disabled={item.cantidad >= item.stock_tienda}
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="btn-remove-item"
                      onClick={() => handleRemoveFromCart(item.id)}
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>

              <div className="caja-cart-summary">
                <div className="summary-row">
                  <span>Subtotal:</span>
                  <span>${totalPrice.toFixed(2)}</span>
                </div>
                <div className="summary-row total">
                  <span>Total:</span>
                  <span>${totalPrice.toFixed(2)}</span>
                </div>
              </div>

              <button
                className="btn-checkout"
                onClick={handleCheckout}
                disabled={isProcessing}
              >
                {isProcessing ? 'Procesando...' : 'Finalizar Venta'}
              </button>
            </>
          )}
        </aside>
      </div>

      {/* Modal de Factura */}
      {showReceipt && lastSale && (
        <ReceiptModal sale={lastSale} onClose={() => setShowReceipt(false)} />
      )}
    </div>
  );
}

// Componente para versión móvil
function CajaRegistradoraMobile({
  filteredProducts,
  cartItems,
  totalItems,
  totalPrice,
  message,
  isProcessing,
  showReceipt,
  lastSale,
  searchText,
  setSearchText,
  searchType,
  setSearchType,
  scannerOpen,
  setScannerOpen,
  handleAddToCart,
  handleUpdateQuantity,
  handleRemoveFromCart,
  handleBarcodeScan,
  handleCheckout,
  handleClearCart,
  setShowReceipt,
  navigate
}) {
  const [showCart, setShowCart] = useState(false);

  return (
    <div className="caja-mobile">
      <header className="caja-mobile-header">
        <h1>Caja Registradora</h1>
        <button className="btn-back" onClick={() => navigate('/')}>←</button>
      </header>

      <div className="caja-mobile-search">
        <div className="search-tabs">
          <button
            className={`tab ${searchType === 'nombre' ? 'active' : ''}`}
            onClick={() => setSearchType('nombre')}
          >
            Nombre
          </button>
          <button
            className={`tab ${searchType === 'codigo' ? 'active' : ''}`}
            onClick={() => setSearchType('codigo')}
          >
            Código
          </button>
        </div>

        <input
          type="text"
          placeholder={searchType === 'nombre' ? 'Buscar...' : 'Código...'}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="search-input-mobile"
        />

        <button className="btn-scanner-mobile" onClick={() => setScannerOpen(true)}>
          📷 Escanear
        </button>

        {scannerOpen && (
          <BarcodeScanner
            onScan={handleBarcodeScan}
            onClose={() => setScannerOpen(false)}
          />
        )}
      </div>

      {message && (
        <div className={`caja-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="caja-mobile-products">
        {filteredProducts.length > 0 ? (
          filteredProducts.map(product => (
            <div className="caja-product-card-mobile" key={product.id}>
              <div>
                <h3>{product.name || product.nombre}</h3>
                <p>${(product.price || product.precio).toFixed(2)}</p>
                <small>Stock: {product.stock_tienda}</small>
              </div>
              <button
                className="btn-add-cart-mobile"
                onClick={() => handleAddToCart(product)}
              >
                +
              </button>
            </div>
          ))
        ) : (
          <p>No hay productos disponibles</p>
        )}
      </div>

      {/* Botón flotante del carrito */}
      <button
        className="cart-floating-btn-caja"
        onClick={() => setShowCart(true)}
      >
        🛒
        {totalItems > 0 && <span className="cart-badge-caja">{totalItems}</span>}
      </button>

      {/* Modal del carrito */}
      {showCart && (
        <div className="cart-modal-mobile-caja">
          <div className="cart-modal-header-caja">
            <h2>Carrito ({totalItems})</h2>
            <button onClick={() => setShowCart(false)}>✕</button>
          </div>

          {cartItems.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center' }}>
              El carrito está vacío
            </div>
          ) : (
            <>
              <div className="cart-items-mobile-caja">
                {cartItems.map(item => (
                  <div className="cart-item-mobile-caja" key={item.id}>
                    <div>
                      <h4>{item.name}</h4>
                      <p>${(item.price * item.cantidad).toFixed(2)}</p>
                    </div>
                    <div className="qty-controls-mobile">
                      <button onClick={() => handleUpdateQuantity(item.id, item.cantidad - 1)}>−</button>
                      <span>{item.cantidad}</span>
                      <button
                        onClick={() => handleUpdateQuantity(item.id, item.cantidad + 1)}
                        disabled={item.cantidad >= item.stock_tienda}
                      >
                        +
                      </button>
                    </div>
                    <button onClick={() => handleRemoveFromCart(item.id)}>🗑️</button>
                  </div>
                ))}
              </div>

              <div className="cart-summary-mobile-caja">
                <div><strong>Total:</strong> <strong>${totalPrice.toFixed(2)}</strong></div>
              </div>

              <button
                className="btn-checkout-mobile"
                onClick={handleCheckout}
                disabled={isProcessing}
              >
                {isProcessing ? 'Procesando...' : 'Comprar'}
              </button>

              <button className="btn-clear-mobile" onClick={handleClearCart}>
                Limpiar
              </button>
            </>
          )}
        </div>
      )}

      {showReceipt && lastSale && (
        <ReceiptModal sale={lastSale} onClose={() => setShowReceipt(false)} />
      )}
    </div>
  );
}

// Componente para mostrar la factura
function ReceiptModal({ sale, onClose }) {
  const handleDownloadPDF = async () => {
    try {
      const jsPDF = (await import('jspdf')).jsPDF;
      const doc = new jsPDF();

      // Encabezado
      doc.setFontSize(16);
      doc.text('FACTURA DE VENTA', 105, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.text(`Nº Factura: ${sale.numero_factura}`, 20, 35);
      doc.text(`Fecha: ${new Date(sale.fecha).toLocaleString()}`, 20, 42);

      // Tabla de productos
      let yPos = 55;
      doc.setFontSize(9);
      doc.text('Producto', 20, yPos);
      doc.text('Cant.', 120, yPos);
      doc.text('P.Unit.', 145, yPos);
      doc.text('Subtotal', 175, yPos);

      yPos += 7;
      doc.setDrawColor(200);
      doc.line(20, yPos, 200, yPos);

      yPos += 5;
      sale.items.forEach(item => {
        doc.text(item.name.substring(0, 30), 20, yPos);
        doc.text(item.cantidad.toString(), 120, yPos);
        doc.text(`$${item.precio_unitario.toFixed(2)}`, 145, yPos);
        doc.text(`$${item.subtotal.toFixed(2)}`, 175, yPos);
        yPos += 7;
      });

      yPos += 3;
      doc.line(20, yPos, 200, yPos);
      yPos += 7;

      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text(`TOTAL: $${sale.total.toFixed(2)}`, 175, yPos, { align: 'right' });

      doc.save(`factura-${sale.numero_factura}.pdf`);
    } catch (error) {
      console.error('Error descargando PDF:', error);
      alert('Error al descargar PDF');
    }
  };

  return (
    <div className="receipt-overlay">
      <div className="receipt-modal">
        <button className="receipt-close" onClick={onClose}>✕</button>

        <h2>✅ Venta Registrada</h2>

        <div className="receipt-content">
          <p><strong>Nº Factura:</strong> {sale.numero_factura}</p>
          <p><strong>Fecha:</strong> {new Date(sale.fecha).toLocaleString()}</p>

          <table className="receipt-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.name}</td>
                  <td>{item.cantidad}</td>
                  <td>${item.precio_unitario.toFixed(2)}</td>
                  <td>${item.subtotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="receipt-total">
            <strong>TOTAL: ${sale.total.toFixed(2)}</strong>
          </div>
        </div>

        <div className="receipt-buttons">
          <button className="btn-download-pdf" onClick={handleDownloadPDF}>
            📥 Descargar PDF
          </button>
          <button className="btn-close-receipt" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
