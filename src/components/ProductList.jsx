import React, { useEffect, useState, memo } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useCart } from '../contexts/CartContext';
import { supabase } from '../supabaseClient'; // ➕ NUEVO (ajusta la ruta a tu cliente de Supabase)
import Cart from './Cart';
import './product-styles.css';

// ============================================================
// BÚSQUEDA INTELIGENTE
// Normaliza el texto para facilitar las búsquedas.
// Características:
// Ignora mayúsculas y minúsculas.
// Normaliza la letra ñ para permitir coincidencias con n.
// Elimina tildes y acentos.
// Convierte caracteres especiales a espacios.
//  Reduce múltiples espacios a uno solo.
//  Permite encontrar coincidencias aunque el usuario
//   escriba palabras sin tildes o con pequeñas variaciones.
// ============================================================
const normalizarTexto = (texto = '') =>
  String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const distancia = (a, b) => {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
};

const coincide = (consulta, textoProducto) => {
  const tokens = normalizarTexto(consulta).split(' ').filter(Boolean);
  if (tokens.length === 0) return true;

  const nombre = normalizarTexto(textoProducto);
  const compacto = nombre.replace(/ /g, '');
  const palabras = nombre.split(' ');

  return tokens.every(
    t =>
      nombre.includes(t) ||
      compacto.includes(t) ||
      (t.length >= 4 && palabras.some(p => distancia(t, p) <= 1))
  );
};

// Los que empiezan por lo buscado salen primero
const puntaje = (consulta, nombreProducto) => {
  const q = normalizarTexto(consulta);
  const n = normalizarTexto(nombreProducto);
  if (n === q) return 0;
  if (n.startsWith(q)) return 1;
  if (n.includes(q)) return 2;
  return 3;
};

const ProductList = memo(function ProductList({ products = [], categories = [] }) {
  const [modalSrc, setModalSrc] = useState(null);
  const [query, setQuery] = useState('');
  const [queryMode, setQueryMode] = useState('producto'); // 🔹 modo de búsqueda
  const [messageCart, setMessageCart] = useState(null);
  const [showScanner, setShowScanner] = useState(false); // 🔹 estado del escáner
  const { addToCart } = useCart();

  // ➕ NUEVO: estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 30;

  // ➕ NUEVO: estados del modo "por llevar a tienda"
  const [modoAbastecer, setModoAbastecer] = useState(false);
  const [abastecer, setAbastecer] = useState([]);
  const [loadingAbastecer, setLoadingAbastecer] = useState(false);
  const [errorAbastecer, setErrorAbastecer] = useState(null);

  // ➕ NUEVO: reiniciar la paginación al cambiar búsqueda o modo
  useEffect(() => {
    setCurrentPage(1);
  }, [query, queryMode, modoAbastecer]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setModalSrc(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ➕ NUEVO: consulta la vista solo cuando activas el botón
  useEffect(() => {
    if (!modoAbastecer) return;

    let cancelado = false;

    async function cargarAbastecimiento() {
      setLoadingAbastecer(true);
      setErrorAbastecer(null);

      const { data, error } = await supabase
        .from('inventario_abastecimiento')
        .select('*')
        .gt('cantidad_a_traer', 0)
        .order('cantidad_a_traer', { ascending: false });

      if (cancelado) return;

      if (error) {
        console.error('Error cargando abastecimiento:', error);
        setErrorAbastecer(error.message);
        setAbastecer([]);
      } else {
        setAbastecer(data || []);
      }
      setLoadingAbastecer(false);
    }

    cargarAbastecimiento();

    return () => {
      cancelado = true;
    };
  }, [modoAbastecer]);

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

  // ➕ NUEVO: en modo abastecer se ignora la búsqueda
  const q = modoAbastecer ? '' : (query || '').trim();

  // ➕ NUEVO: de dónde salen los productos según el modo
  const baseProducts = modoAbastecer ? abastecer : products;

  // 🔹 Filtro según modo de búsqueda
  const filtered = !q
    ? baseProducts
    : queryMode === 'codigo'
      // Código: se mantiene EXACTO
      ? baseProducts.filter(p =>
        String(p.codigo || p.code || '').trim().toLowerCase() === q.toLowerCase()
      )
      // Producto: búsqueda inteligente
      : baseProducts
        .filter(p => {
          const nombre = p.nombre || p.name || '';
          const descripcion = p.descripcion || p.description || '';
          const codigo = p.codigo || p.code || '';
          const precio = p.precio || p.price || '';

          return coincide(q, `${nombre} ${descripcion} ${codigo} ${precio}`);
        })
        .sort(
          (a, b) =>
            puntaje(q, a.nombre || a.name || '') -
            puntaje(q, b.nombre || b.name || '')
        );

  // ➕ NUEVO: paginación
  const totalPages = Math.max(1, Math.ceil(filtered.length / productsPerPage));

  // Evita quedar en una página que ya no existe (por ejemplo, si cambia el inventario)
  const safePage = Math.min(currentPage, totalPages);

  const visibleProducts = filtered.slice(
    (safePage - 1) * productsPerPage,
    safePage * productsPerPage
  );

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
            className={`tab ${!modoAbastecer && queryMode === 'producto' ? 'active' : ''}`}
            onClick={() => { setModoAbastecer(false); setQueryMode('producto'); }}
          >
            🔍 <strong>Producto</strong>
          </button>
          <button
            className={`tab ${!modoAbastecer && queryMode === 'codigo' ? 'active' : ''}`}
            onClick={() => { setModoAbastecer(false); setQueryMode('codigo'); }}
          >
            🔢 <strong>Código</strong>
          </button>

          {/* ➕ NUEVO: botón por llevar a tienda */}
          <button
            className={`tab ${modoAbastecer ? 'active' : ''}`}
            onClick={() => setModoAbastecer(true)}
          >
            🚚 <strong>Por llevar</strong>
          </button>
        </div>

        <div className="tab-underline"></div>

        {/* ➕ NUEVO: el buscador solo se muestra fuera del modo abastecer */}
        {!modoAbastecer && (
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
        )}

        <div className="search-count">
          {modoAbastecer
            ? `Productos por llevar a la tienda: ${filtered.length}`
            : `Cantidad de productos: ${filtered.length}`}
        </div>

        {/* 🔹 Escáner */}
        {showScanner && !modoAbastecer && <div id="reader" style={{ marginTop: "20px" }}></div>}
      </div >

      {/* ➕ NUEVO: mensajes del modo abastecer */}
      {modoAbastecer && loadingAbastecer && (
        <div className="empty">Cargando productos por llevar...</div>
      )}
      {modoAbastecer && errorAbastecer && (
        <div className="product-list-message error">
          Error cargando datos: {errorAbastecer}
        </div>
      )}
      {modoAbastecer && !loadingAbastecer && !errorAbastecer && abastecer.length === 0 && (
        <div className="empty">✅ No hay productos pendientes por llevar a la tienda.</div>
      )}

      {/* 🔹 Lista de productos */}
      <div className="product-grid">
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

                  {/* ➕ NUEVO: solo aparece en modo "Por llevar" */}
                  {modoAbastecer && (
                    <span
                      style={{
                        background: '#fff3cd',
                        border: '1px solid #ffc107',
                        borderRadius: 6,
                        padding: '4px 8px',
                        fontWeight: 600
                      }}
                    >
                      🚚 Llevar a tienda: {product.cantidad_a_traer}
                    </span>
                  )}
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
      </div>

      {/* ➕ NUEVO: Paginación de productos (la página actual se resalta con la clase "active") */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            onClick={() => setCurrentPage(safePage - 1)}
            disabled={safePage === 1}
          >
            Anterior
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              type="button"
              key={page}
              className={safePage === page ? 'active' : ''}
              aria-current={safePage === page ? 'page' : undefined}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setCurrentPage(safePage + 1)}
            disabled={safePage === totalPages}
          >
            Siguiente
          </button>
        </div>
      )}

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

      <Cart />
    </div >
  );
});

export default ProductList;
