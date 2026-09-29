import React, { useEffect, useState, memo } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useCart } from '../contexts/CartContext';
import Cart from './Cart';
import './product-styles.css';

const ProductList = memo(function ProductList({ products = [], categories = [] }) {
  const [modalSrc, setModalSrc] = useState(null);
  const [query, setQuery] = useState('');
  const [queryMode, setQueryMode] = useState('producto'); // 🔹 modo de búsqueda
  const [messageCart, setMessageCart] = useState(null);
  const [showScanner, setShowScanner] = useState(false); // 🔹 estado del escáner
  const { addToCart } = useCart();

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setModalSrc(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function handleAddToCart(product) {
    try {
      const stockBodega = product.stock_bodega || 0;

      if (stockBodega <= 0) {
        setMessageCart({
          type: 'error',
          text: `${product.name || product.nombre} no tiene stock disponible`
        });
        setTimeout(() => setMessageCart(null), 3000);
        return;
      }

      addToCart(product, 1);
      setMessageCart({
        type: 'success',
        text: `✓ ${product.name || product.nombre} agregado al carrito`
      });
      setTimeout(() => setMessageCart(null), 2000);
    } catch (error) {
      setMessageCart({
        type: 'error',
        text: error.message
      });
      setTimeout(() => setMessageCart(null), 3000);
    }
  }

  function openModal(src) {
    setModalSrc(src);
  }

  function closeModal() {
    setModalSrc(null);
  }


  function handleScanClick() {
    setShowScanner(true);
    setTimeout(() => {
      const readerElement = document.getElementById("reader");
      if (!readerElement) return; // evita el error si aún no existe

      const scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 250 });

      scanner.render(
        (decodedText) => {
          setQuery(decodedText);
          setQueryMode("codigo");
          scanner.clear();
          setShowScanner(false);
        },
        (error) => {
          console.warn("Error al escanear:", error);
        }
      );
    }, 100); // 🔹 pequeño retraso para asegurar que el div esté montado
  }


  if (!products || products.length === 0) {
    return <div className="empty">No hay productos. Agrega uno nuevo.</div>;
  }

  const q = (query || '').trim().toLowerCase();

  // 🔹 Filtro según modo de búsqueda
  const filtered = q
    ? products.filter(p => {
      if (queryMode === 'codigo') {
        return (p.codigo || p.code || '').toLowerCase() === q;
      } else {
        const searchableText = `${p.nombre || p.name || ''} ${p.descripcion || p.description || ''} ${p.precio || p.price || ''}`.toLowerCase();
        return searchableText.includes(q);
      }
    })
    : products;

  const visibleProducts = q ? filtered : filtered.slice(0, 10);

  return (
    <div className="product-list-wrapper">
      {messageCart && (
        <div className={`product-list-message ${messageCart.type}`}>
          {messageCart.text}
        </div>
      )}

      {/* 🔹 Sección de búsqueda */}
      <div className="search-section">
        <div className="search-tabs">
          <button
            className={`tab ${queryMode === 'producto' ? 'active' : ''}`}
            onClick={() => setQueryMode('producto')}
          >
            🔍 <strong>Producto</strong>
          </button>
          <button
            className={`tab ${queryMode === 'codigo' ? 'active' : ''}`}
            onClick={() => setQueryMode('codigo')}
          >
            🔢 <strong>Código</strong>
          </button>
        </div>

        <div className="tab-underline"></div>

        <div className="search-bar">
          <input
            className="search-input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={
              queryMode === 'producto'
                ? 'Buscar producto y presionar Enter...'
                : 'Escanear o escribir código y presionar Enter...'
            }
          />
          <button
            className="btn-scan"
            onClick={handleScanClick}
          >
            📷 Escanear
          </button>
        </div>



        <div className="search-count">
          Cantidad de productos: {filtered.length}
        </div>

        {/* 🔹 Escáner */}
        {showScanner && <div id="reader" style={{ marginTop: "20px" }}></div>}
      </div >

      {/* 🔹 Lista de productos */}
      < div className="product-grid" >
        {
          visibleProducts.map(product => (
            <article className="product-card" key={product.id}>
              <div className="product-media">
                {(product.image_url || product.imagenUrl) &&
                  (product.image_url || product.imagenUrl).trim() !== '' ? (
                  <>
                    <img
                      src={product.image_url || product.imagenUrl}
                      alt={product.nombre || product.name}
                      className="product-main-img clickable"
                      onClick={() => openModal(product.image_url || product.imagenUrl)}
                      onError={(e) => {
                        console.error('Error cargando imagen:', product.imagenUrl);
                        e.target.style.display = 'none';
                        const placeholder = e.target.nextElementSibling;
                        if (placeholder) {
                          placeholder.style.display = 'flex';
                        }
                      }}
                    />
                    <div className="product-placeholder" style={{ display: 'none' }}>
                      📦 Sin imagen
                    </div>
                  </>
                ) : (
                  <div className="product-placeholder">📦 Sin imagen</div>
                )}
              </div>

              <div className="product-body">
                <h3 className="product-title">{product.nombre || product.name || 'Sin nombre'}</h3>
                <p className="product-desc">{product.descripcion || product.description || 'Sin descripción'}</p>
                <div className="product-meta">
                  <span><strong>Código:</strong> {product.codigo || product.code || 'N/A'}</span>
                  <span><strong>Precio:</strong> ${product.precio || product.price || '0'}</span>
                  <span><strong>Stock Bodega:</strong> {product.stock_bodega !== undefined ? product.stock_bodega : (product.cantidad || product.stock || '0')}</span>
                  <span><strong>Categoría:</strong> {categories.find(c => c.id === product.category_id)?.name || categories.find(c => c.id === product.id_categoria)?.name || categories.find(c => c.id === product.category)?.name || product.category_id || 'N/A'}</span>
                </div>

                <button
                  className={`btn-add-to-cart ${(product.stock_bodega || 0) <= 0 ? 'disabled' : ''}`}
                  onClick={() => handleAddToCart(product)}
                  disabled={(product.stock_bodega || 0) <= 0}
                >
                  {(product.stock_bodega || 0) > 0 ? '🛒 Agregar al carrito' : 'Sin stock'}
                </button>
              </div>
            </article>
          ))
        }
      </div >

      {modalSrc && (
        <div className="image-modal" onClick={closeModal} role="dialog" aria-modal="true">
          <div className="image-modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal} aria-label="Cerrar">×</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => window.open(modalSrc, '_blank')}
              >
                Abrir en pestaña
              </button>
            </div>
            <img src={modalSrc} alt="Imagen en tamaño original" className="modal-image" />
          </div>
        </div>
      )}
      {/* <div className="search-count">Mostrando {filtered.length} de {products.length}</div> */}
      <Cart />
    </div >
  );
});

export default ProductList;
