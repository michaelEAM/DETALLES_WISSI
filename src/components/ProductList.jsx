import React, { useCallback, useEffect, useMemo, useState, memo } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useCart } from '../contexts/CartContext';
import { supabase } from '../supabaseClient';
import Cart from './Cart';
import './product-styles.css';
import './product-filters.css'; // ➕ NUEVO: estilos de filtros (archivo aparte, no toca product-styles.css)

// ============================================================
// BÚSQUEDA INTELIGENTE (se mantiene igual que antes)
// Ignora mayúsculas, tildes y caracteres especiales, y tolera
// pequeños errores de escritura en palabras de 4+ letras.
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

// ➕ NUEVO: igual que antes, pero usa el texto ya normalizado (se calcula una sola vez por producto)
const coincideIndexado = (tokens, item) => {
  if (tokens.length === 0) return true;
  return tokens.every(
    t =>
      item.texto.includes(t) ||
      item.compacto.includes(t) ||
      (t.length >= 4 && item.palabras.some(p => distancia(t, p) <= 1))
  );
};

// Los que empiezan por lo buscado salen primero
const puntaje = (qNormalizado, nombreNormalizado) => {
  if (nombreNormalizado === qNormalizado) return 0;
  if (nombreNormalizado.startsWith(qNormalizado)) return 1;
  if (nombreNormalizado.includes(qNormalizado)) return 2;
  return 3;
};

// ============================================================
// ➕ NUEVO: lectores de datos (soportan los distintos nombres de columna que ya usabas)
// ============================================================
const getNombre = p => p.nombre || p.name || '';
const getPrecio = p => Number(p.precio || p.price || 0);
const getCategoriaId = p => String(p.category_id ?? p.id_categoria ?? p.category ?? '');
const getProveedor = p => String(p.proveedor ?? '').trim();
// "Alpina", "ALPINA " y "alpina" cuentan como el mismo proveedor
const claveProveedor = p => normalizarTexto(getProveedor(p));
const SIN_PROVEEDOR = '__sin__';

const getStock = (p, ubicacion) => {
  const bodega = p.stock_bodega !== undefined ? Number(p.stock_bodega) || 0 : Number(p.cantidad || p.stock || 0);
  const tienda = Number(p.stock_tienda || 0);
  if (ubicacion === 'tienda') return tienda;
  if (ubicacion === 'total') return p.stock !== undefined && p.stock !== null ? Number(p.stock) || 0 : bodega + tienda;
  return bodega;
};

const claseStock = (n, umbral) =>
  n <= 0 ? 'pf-stock pf-stock-out' : n <= umbral ? 'pf-stock pf-stock-low' : 'pf-stock';

const PRODUCTOS_POR_PAGINA = 30;

const ORDENES = [
  ['relevancia', 'Relevancia'],
  ['precio_asc', 'Precio: menor a mayor'],
  ['precio_desc', 'Precio: mayor a menor'],
  ['stock_asc', 'Stock: menor a mayor'],
  ['stock_desc', 'Stock: mayor a menor'],
  ['nombre_asc', 'Nombre: A–Z'],
];

const ESTADOS_STOCK = [
  ['todos', 'Todos'],
  ['agotado', 'Agotados'],
  ['bajo', 'Pocas existencias'],
  ['disponible', 'Con stock'],
];

const UBICACIONES = [
  ['bodega', 'Bodega'],
  ['tienda', 'Tienda'],
  ['total', 'Total'],
];

const OPERADORES = [
  ['', 'Sin filtro'],
  ['eq', 'Igual a'],
  ['gt', 'Mayor que'],
  ['lt', 'Menor que'],
];

const FILTROS_INICIALES = {
  categoria: '',
  proveedor: '',
  precioMin: '',
  precioMax: '',
  stockEstado: 'todos',
  umbral: 3,
  ubicacion: 'bodega',
  cantOp: '',
  cantVal: '',
  orden: 'relevancia',
};

// Páginas a mostrar con "…" (evita cientos de botones cuando hay miles de productos)
function paginasVisibles(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, actual - 1, actual, actual + 1]);
  const nums = [...set].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
  const res = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) res.push('…');
    res.push(n);
  });
  return res;
}

//aca resive los productos en memoria , cuans ecarga por primera ves la pagina 

const ProductList = memo(function ProductList({ products = [], categories = [] }) {
  const [modalSrc, setModalSrc] = useState(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState(''); // ➕ NUEVO: la búsqueda espera 250 ms al escribir
  const [queryMode, setQueryMode] = useState('producto'); // 🔹 modo de búsqueda
  const [messageCart, setMessageCart] = useState(null);
  const [showScanner, setShowScanner] = useState(false); // 🔹 estado del escáner
  const { addToCart } = useCart();

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);

  // Modo "por llevar a tienda"
  const [modoAbastecer, setModoAbastecer] = useState(false);
  const [abastecer, setAbastecer] = useState([]);
  const [loadingAbastecer, setLoadingAbastecer] = useState(false);
  const [errorAbastecer, setErrorAbastecer] = useState(null);

  // ➕ NUEVO: filtros
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const setF = useCallback(patch => setFiltros(f => ({ ...f, ...patch })), []);

  // ➕ NUEVO: debounce de la búsqueda
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Reiniciar la paginación al cambiar búsqueda, modo o filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, queryMode, modoAbastecer, filtros]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setModalSrc(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Consulta la vista solo cuando activas el botón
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

  // ============================================================
  // ➕ NUEVO: datos derivados (useMemo = solo se recalculan cuando cambian sus datos,
  // no cada vez que aparece el mensaje del carrito o se abre el modal)
  // ============================================================
  // En "Por llevar", cada fila de la vista se completa con los datos del catálogo
  // (descripción, código, proveedor, categoría, imagen), por si la vista no los trae
  const baseProducts = useMemo(() => {
    if (!modoAbastecer) return products;
    const porId = new Map((products || []).map(p => [String(p.id), p]));
    return abastecer.map(fila => {
      const datosVista = Object.fromEntries(Object.entries(fila).filter(([, v]) => v !== null));
      return { ...porId.get(String(fila.id)), ...datosVista };
    });
  }, [modoAbastecer, abastecer, products]);

  // Texto normalizado una sola vez por producto (antes se recalculaba en cada tecla)
  const indice = useMemo(
    () =>
      (baseProducts || []).map(p => {
        const nombre = getNombre(p);
        const texto = normalizarTexto(
          `${nombre} ${p.descripcion || p.description || ''} ${p.codigo || p.code || ''} ${p.precio || p.price || ''} ${getProveedor(p)}`
        );
        return {
          p,
          nombreN: normalizarTexto(nombre),
          texto,
          compacto: texto.replace(/ /g, ''),
          palabras: texto.split(' '),
          codigo: String(p.codigo || p.code || '').trim().toLowerCase(),
        };
      }),
    [baseProducts]
  );

  const conteoCategorias = useMemo(() => {
    const m = new Map();
    (products || []).forEach(p => {
      const k = getCategoriaId(p);
      m.set(k, (m.get(k) || 0) + 1);
    });
    return m;
  }, [products]);

  const categoriasOrdenadas = useMemo(
    () => [...(categories || [])].sort((a, b) => String(a.name).localeCompare(String(b.name), 'es')),
    [categories]
  );

  // Proveedores que existen en el catálogo, con su conteo
  const proveedores = useMemo(() => {
    const m = new Map();
    (products || []).forEach(p => {
      const clave = claveProveedor(p);
      if (!clave) return;
      const actual = m.get(clave) || { clave, nombre: getProveedor(p), total: 0 };
      actual.total += 1;
      m.set(clave, actual);
    });
    return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [products]);

  const { categoria, proveedor, precioMin, precioMax, stockEstado, umbral, ubicacion, cantOp, cantVal, orden } = filtros;
  const q = debouncedQuery.trim();

  const filtered = useMemo(() => {
    const tokens = normalizarTexto(q).split(' ').filter(Boolean);
    const qN = normalizarTexto(q);
    const min = precioMin === '' ? null : Number(precioMin);
    const max = precioMax === '' ? null : Number(precioMax);
    const limite = Number(umbral) || 0;
    const cant = cantVal === '' ? null : Number(cantVal);

    const res = indice.filter(item => {
      const p = item.p;

      // 1) Búsqueda (código exacto o búsqueda inteligente)
      if (q) {
        if (queryMode === 'codigo') {
          if (item.codigo !== q.toLowerCase()) return false;
        } else if (!coincideIndexado(tokens, item)) {
          return false;
        }
      }

      // 2) Categoría
      if (categoria) {
        if (getCategoriaId(p) !== categoria) return false;
      }

      // Proveedor
      if (proveedor) {
        const clave = claveProveedor(p);
        if (proveedor === SIN_PROVEEDOR ? clave !== '' : clave !== proveedor) return false;
      }

      // 3) Rango de precio
      const precio = getPrecio(p);
      if (min !== null && precio < min) return false;
      if (max !== null && precio > max) return false;

      // 4) Existencias
      const stock = getStock(p, ubicacion);
      if (stockEstado === 'agotado' && stock > 0) return false;
      if (stockEstado === 'bajo' && !(stock > 0 && stock <= limite)) return false;
      if (stockEstado === 'disponible' && stock <= 0) return false;
      if (cantOp && cant !== null) {
        if (cantOp === 'eq' && stock !== cant) return false;
        if (cantOp === 'gt' && !(stock > cant)) return false;
        if (cantOp === 'lt' && !(stock < cant)) return false;
      }
      return true;
    });

    // 5) Orden
    const porNombre = (a, b) => a.nombreN.localeCompare(b.nombreN, 'es');
    if (orden === 'precio_asc') res.sort((a, b) => getPrecio(a.p) - getPrecio(b.p) || porNombre(a, b));
    else if (orden === 'precio_desc') res.sort((a, b) => getPrecio(b.p) - getPrecio(a.p) || porNombre(a, b));
    else if (orden === 'stock_asc')
      res.sort((a, b) => getStock(a.p, ubicacion) - getStock(b.p, ubicacion) || porNombre(a, b));
    else if (orden === 'stock_desc')
      res.sort((a, b) => getStock(b.p, ubicacion) - getStock(a.p, ubicacion) || porNombre(a, b));
    else if (orden === 'nombre_asc') res.sort(porNombre);
    else if (qN && queryMode === 'producto') res.sort((a, b) => puntaje(qN, a.nombreN) - puntaje(qN, b.nombreN));
    // "relevancia" sin búsqueda: se respeta el orden original

    return res.map(i => i.p);
  }, [
    indice, q, queryMode, categoria, proveedor, precioMin, precioMax, stockEstado,
    umbral, ubicacion, cantOp, cantVal, orden,
  ]);

  // ➕ NUEVO: chips de filtros activos
  const nombreCategoria = useMemo(
    () => (categories || []).find(c => String(c.id) === categoria)?.name || categoria,
    [categories, categoria]
  );

  const nombreProveedor =
    proveedor === SIN_PROVEEDOR
      ? 'Sin proveedor'
      : proveedores.find(pr => pr.clave === proveedor)?.nombre || proveedor;

  const chips = [];
  if (query.trim()) chips.push({ id: 'q', label: `Búsqueda: "${query.trim()}"` });
  if (categoria) chips.push({ id: 'categoria', label: `Categoría: ${nombreCategoria}` });
  if (proveedor) chips.push({ id: 'proveedor', label: `Proveedor: ${nombreProveedor}` });
  if (precioMin !== '' || precioMax !== '')
    chips.push({ id: 'precio', label: `Precio: ${precioMin !== '' ? '$' + precioMin : 'sin mínimo'} – ${precioMax !== '' ? '$' + precioMax : 'sin máximo'}` });
  if (stockEstado !== 'todos') {
    const base = ESTADOS_STOCK.find(e => e[0] === stockEstado)[1];
    chips.push({ id: 'stockEstado', label: stockEstado === 'bajo' ? `Pocas existencias (1 a ${umbral})` : base });
  }
  if (cantOp && cantVal !== '')
    chips.push({
      id: 'cant',
      label: `Cantidad ${cantOp === 'eq' ? '=' : cantOp === 'gt' ? '>' : '<'} ${cantVal}`,
    });
  if (orden !== 'relevancia') chips.push({ id: 'orden', label: `Orden: ${ORDENES.find(o => o[0] === orden)[1]}` });

  function quitarChip(id) {
    if (id === 'q') { setQuery(''); setDebouncedQuery(''); }
    if (id === 'categoria') setF({ categoria: '' });
    if (id === 'proveedor') setF({ proveedor: '' });
    if (id === 'precio') setF({ precioMin: '', precioMax: '' });
    if (id === 'stockEstado') setF({ stockEstado: 'todos' });
    if (id === 'cant') setF({ cantOp: '', cantVal: '' });
    if (id === 'orden') setF({ orden: 'relevancia' });
  }

  function limpiarFiltros() {
    setFiltros(FILTROS_INICIALES);
    setQuery('');
    setDebouncedQuery('');
  }

  const rangoInvalido = precioMin !== '' && precioMax !== '' && Number(precioMin) > Number(precioMax);
  const filtrosActivos = chips.filter(c => c.id !== 'q').length;

  // ============================================================
  // Funciones existentes (sin cambios)
  // ============================================================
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
          setDebouncedQuery(decodedText);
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

  // Paginación
  const totalPages = Math.max(1, Math.ceil(filtered.length / PRODUCTOS_POR_PAGINA));
  const safePage = Math.min(currentPage, totalPages);
  const visibleProducts = filtered.slice(
    (safePage - 1) * PRODUCTOS_POR_PAGINA,
    safePage * PRODUCTOS_POR_PAGINA
  );
  const desde = filtered.length === 0 ? 0 : (safePage - 1) * PRODUCTOS_POR_PAGINA + 1;
  const hasta = Math.min(safePage * PRODUCTOS_POR_PAGINA, filtered.length);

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

          <button
            className={`tab ${modoAbastecer ? 'active' : ''}`}
            onClick={() => { setModoAbastecer(true); setQueryMode('producto'); }}
          >
            🚚 <strong>Por llevar</strong>
          </button>
        </div>

        <div className="tab-underline"></div>

        {/* Buscador y escáner (también en "Por llevar") */}
        <div className="search-bar">
          <input
            className="search-input"
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') setDebouncedQuery(query); }}
            aria-label={queryMode === 'producto' ? 'Buscar producto' : 'Buscar por código'}
            placeholder={
              queryMode === 'producto'
                ? 'Buscar por nombre, descripción o código...'
                : 'Escanear o escribir código...'
            }
          />
          <button
            className="btn-scan"
            onClick={handleScanClick}
          >
            📷 Escanear
          </button>
        </div>

        {/* ➕ NUEVO: panel de filtros */}
        <div className="pf-filters">
          <button
            type="button"
            className="pf-toggle"
            aria-expanded={filtrosAbiertos}
            aria-controls="pf-panel"
            onClick={() => setFiltrosAbiertos(v => !v)}
          >
            ⚙️ Filtros y orden
            {filtrosActivos > 0 && <span className="pf-badge">{filtrosActivos}</span>}
          </button>

          <div id="pf-panel" className={`pf-panel ${filtrosAbiertos ? 'is-open' : ''}`}>
            <label className="pf-field">
              <span>Categoría</span>
              <select value={categoria} onChange={e => setF({ categoria: e.target.value })}>
                <option value="">Todas las categorías</option>
                {categoriasOrdenadas.map(c => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name} ({conteoCategorias.get(String(c.id)) || 0})
                  </option>
                ))}
              </select>
            </label>

            <label className="pf-field">
              <span>Proveedor</span>
              <select value={proveedor} onChange={e => setF({ proveedor: e.target.value })}>
                <option value="">Todos los proveedores</option>
                {proveedores.map(pr => (
                  <option key={pr.clave} value={pr.clave}>
                    {pr.nombre} ({pr.total})
                  </option>
                ))}
                <option value={SIN_PROVEEDOR}>Sin proveedor</option>
              </select>
            </label>

            <label className="pf-field">
              <span>Ordenar por</span>
              <select value={orden} onChange={e => setF({ orden: e.target.value })}>
                {ORDENES.map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
            </label>

            <div className="pf-field">
              <span>Precio (rango)</span>
              <div className="pf-range">
                <input
                  type="number" min="0" inputMode="numeric" placeholder="Mínimo"
                  aria-label="Precio mínimo" value={precioMin}
                  onChange={e => setF({ precioMin: e.target.value })}
                />
                <i aria-hidden="true">–</i>
                <input
                  type="number" min="0" inputMode="numeric" placeholder="Máximo"
                  aria-label="Precio máximo" value={precioMax}
                  onChange={e => setF({ precioMax: e.target.value })}
                />
              </div>
              {rangoInvalido && <small className="pf-warn">El mínimo es mayor que el máximo.</small>}
            </div>

            <label className="pf-field">
              <span>Stock de</span>
              <select value={ubicacion} onChange={e => setF({ ubicacion: e.target.value })}>
                {UBICACIONES.map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
            </label>

            <div className="pf-field pf-field-wide">
              <span>Existencias</span>
              <div className="pf-seg" role="group" aria-label="Estado de existencias">
                {ESTADOS_STOCK.map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    className={stockEstado === v ? 'is-active' : ''}
                    aria-pressed={stockEstado === v}
                    onClick={() => setF({ stockEstado: v })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {stockEstado === 'bajo' && (
                <label className="pf-inline">
                  Se consideran pocas de 1 hasta
                  <input
                    type="number" min="1" inputMode="numeric" value={umbral}
                    onChange={e => setF({ umbral: e.target.value })}
                  />
                  unidades
                </label>
              )}
            </div>

            <div className="pf-field">
              <span>Cantidad específica</span>
              <div className="pf-range">
                <select
                  aria-label="Condición de cantidad" value={cantOp}
                  onChange={e => setF({ cantOp: e.target.value })}
                >
                  {OPERADORES.map(([v, label]) => (
                    <option key={v} value={v}>{label}</option>
                  ))}
                </select>
                <input
                  type="number" min="0" inputMode="numeric" placeholder="Cantidad"
                  aria-label="Cantidad" value={cantVal} disabled={!cantOp}
                  onChange={e => setF({ cantVal: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Resultados y filtros activos */}
        <div className="pf-summary">
          <div className="search-count" aria-live="polite">
            {modoAbastecer
              ? `Productos por llevar a la tienda: ${filtered.length}${filtered.length !== baseProducts.length ? ` de ${baseProducts.length}` : ''}`
              : filtered.length === 0
                ? 'Sin resultados'
                : `Mostrando ${desde}–${hasta} de ${filtered.length} productos${filtered.length !== baseProducts.length ? ` (catálogo: ${baseProducts.length})` : ''}`}
          </div>

          {chips.length > 0 && (
            <div className="pf-chips" aria-label="Filtros activos">
              {chips.map(c => (
                <span key={c.id} className="pf-chip">
                  {c.label}
                  <button type="button" onClick={() => quitarChip(c.id)} aria-label={`Quitar filtro: ${c.label}`}>×</button>
                </span>
              ))}
              <button type="button" className="pf-clear" onClick={limpiarFiltros}>
                Limpiar todo
              </button>
            </div>
          )}
        </div>

        {/* 🔹 Escáner */}
        {showScanner && <div id="reader" style={{ marginTop: "20px" }}></div>}
      </div >

      {/* Mensajes del modo abastecer */}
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

      {/* ➕ NUEVO: sin resultados con los filtros actuales */}
      {!(modoAbastecer && (loadingAbastecer || abastecer.length === 0)) && filtered.length === 0 && (
        <div className="empty pf-empty">
          No se encontraron productos con esta búsqueda o filtros.
          {chips.length > 0 && (
            <div>
              <button type="button" className="pf-clear" onClick={limpiarFiltros}>Limpiar filtros</button>
            </div>
          )}
        </div>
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
                      loading="lazy"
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
                  <span className={claseStock(getStock(product, 'bodega'), Number(umbral) || 0)}>
                    <strong>Stock Bodega:</strong> {product.stock_bodega !== undefined ? product.stock_bodega : (product.cantidad || product.stock || '0')}
                  </span>
                  {product.stock_tienda !== undefined && (
                    <span className={claseStock(getStock(product, 'tienda'), Number(umbral) || 0)}>
                      <strong>Stock Tienda:</strong> {product.stock_tienda}
                    </span>
                  )}
                  <span><strong>Categoría:</strong> {categories.find(c => c.id === product.category_id)?.name || categories.find(c => c.id === product.id_categoria)?.name || categories.find(c => c.id === product.category)?.name || product.category_id || 'N/A'}</span>

                 

                  {/* Solo aparece en modo "Por llevar" */}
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

      {/* Paginación (ahora con "…" para catálogos grandes) */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            onClick={() => setCurrentPage(safePage - 1)}
            disabled={safePage === 1}
          >
            Anterior
          </button>

          {paginasVisibles(safePage, totalPages).map((page, i) =>
            page === '…' ? (
              <span key={`gap-${i}`} className="pf-gap" aria-hidden="true">…</span>
            ) : (
              <button
                type="button"
                key={page}
                className={safePage === page ? 'active' : ''}
                aria-current={safePage === page ? 'page' : undefined}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            )
          )}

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