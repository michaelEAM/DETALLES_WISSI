import React, { useEffect, useState, memo } from 'react';
import { useCart } from '../contexts/CartContext';
import Cart from './Cart';
import './product-styles.css';

const ProductList = memo(function ProductList({ products = [], categories = [] }) {
  const [modalSrc, setModalSrc] = useState(null);
  const [query, setQuery] = useState('');
  const [messageCart, setMessageCart] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setModalSrc(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /**
   * Manejar agregar producto al carrito
   */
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

  if (!products || products.length === 0) {
    return <div className="empty">No hay productos. Agrega uno nuevo.</div>;
  }

  const q = (query || '').trim().toLowerCase();

  const filtered = q
    ? products.filter(p => {
        const searchableText = `${p.nombre || p.name || ''} ${p.descripcion || p.description || ''} ${p.codigo || p.code || ''} ${p.precio || p.price || ''} ${p.cantidad || p.stock || ''}`.toLowerCase();
        return searchableText.includes(q);
      })
    : products;


const visibleProducts = q
  ? filtered   // sin límite
  : filtered.slice(0, 10);


  return (
    <div className="product-list-wrapper">
      {messageCart && (
        <div className={`product-list-message ${messageCart.type}`}>
          {messageCart.text}
        </div>
      )}

      <div className="product-list-header">
        <div className="search-bar">
          <input
            className="search-input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar por nombre, descripción, precio, id..."
          />
          {query && <button className="search-clear" onClick={() => setQuery('')}>Limpiar</button>}
        </div>
        <div className="search-count">Mostrando {filtered.length} de {products.length}</div>
      </div>

<div className="product-grid">
  {visibleProducts.map(product => (
    <article className="product-card" key={product.id}>
            <div className="product-media">
{(product.image_url || product.imagenUrl) && (product.image_url || product.imagenUrl).trim() !== '' ? (
                <>
                  <img
                    src={product.image_url || product.imagenUrl}
                    alt={product.nombre || product.name}
                    className="product-main-img clickable"
                    onClick={() => openModal(product.image_url || product.imagenUrl)}
                    onError={(e) => {
                      console.error('Error cargando imagen:', product.imagenUrl);
                      // Usar placeholder local en lugar de servicio externo
                      e.target.style.display = 'none';
                      const placeholder = e.target.nextElementSibling;
                      if (placeholder) {
                        placeholder.style.display = 'flex';
                      }
                    }}
                  />
                  <div className="product-placeholder" style={{display: 'none'}}>📦 Sin imagen</div>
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
        ))}
      </div>

      {modalSrc && (
        <div className="image-modal" onClick={closeModal} role="dialog" aria-modal="true">
          <div className="image-modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal} aria-label="Cerrar">×</button>
            <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:8}}>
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

      <Cart />
    </div>
  );
});

export default ProductList;
