import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CameraCapture from './CameraCapture';
import BarcodeScanner from './BarcodeScanner';
import { compressImage } from '../utils/compressImage';
import './category-styles.css';
import { Html5QrcodeScanner } from 'html5-qrcode';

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

export default function CategoryDetail({ categories, products, onAddProduct, onUpdateProduct, onDeleteProduct, onDeleteCategory }) {

  // ============================================================
  // BÚSQUEDA INTELIGENTE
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

  const { id } = useParams();

  const navigate = useNavigate();

  const [category, setCategory] = useState(null);

  const [modalProduct, setModalProduct] = useState(null);

  const [editingProduct, setEditingProduct] = useState(null);

  const [modalSrc, setModalSrc] = useState(null);

  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 30;

  const [saveStatus, setSaveStatus] = useState(''); // ✅ Nuevo: Feedback guardado

  const [cameraOpen, setCameraOpen] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);

  const fileInputRef = useRef(null);

  const [queryMode, setQueryMode] = useState('producto');

  const [showScanner, setShowScanner] = useState(false);

  const [modoAbastecer, setModoAbastecer] = useState(false);

  // Reiniciar la paginación al cambiar la búsqueda o la categoría
  useEffect(() => {
    setCurrentPage(1);
  }, [query, queryMode, id]);



  // Función para obtener productos de la categoría

  const getCategoryProducts = useCallback((catId) => {

    return products.filter(p => String(p.category_id) === String(catId));

  }, [products]);



  // ✅ FIX: Auto-refresh cuando cambian categorías + debug

  useEffect(() => {

    const cat = categories.find(c => String(c.id) === id);

    if (!cat) {

      navigate('/dashboard');

      return;

    }

    console.log('🔄 CategoryDetail actualizada:', cat.id, 'Productos:', getCategoryProducts(cat.id).length);

    setCategory(cat);

  }, [id, categories, navigate, products, getCategoryProducts]);



  function openAddProduct() {

    setModalProduct({ name: '', price: '', description: '', code: '', stock: '', files: [], previews: [] });

    setEditingProduct(null);

    setSaveStatus('');

  }



  function openEditProduct(product) {

    console.log('🖊️ Editando producto:', product);

    setModalProduct({

      name: product.name || product.nombre || '',

      price: product.price || product.precio || '',

      description: product.description || product.descripcion || '',

      code: product.code || product.codigo || '',

      stock: product.stock || product.cantidad || product.stock || '',

      files: [],

      previews: product.images || [product.imageUrl || product.imagenUrl] || []

    });

    setEditingProduct(product);

    setSaveStatus('');

  }



  function closeProductModal() {

    setModalProduct(null);

    setSaveStatus('');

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



  function handleDeleteProduct(prodId) {

    if (!window.confirm('Eliminar este producto?')) return;

    onDeleteProduct(prodId);

  }



  function handleDeleteCategory() {

    if (!window.confirm('Eliminar categoría y todos sus productos?')) return;

    onDeleteCategory(category.id);

    navigate('/dashboard');

  }



  async function handleFileChange(files) {

    const arr = Array.from(files || []);

    if (arr.length === 0) return;



    setSaveStatus?.('🗜️ Comprimiendo imagen...');



    const compressedFiles = [];

    const previews = [];



    for (const file of arr) {

      try {

        const compressed = await compressImage(file);

        compressedFiles.push(compressed);



        const previewUrl = URL.createObjectURL(compressed);

        previews.push(previewUrl);



      } catch (error) {

        console.error('Error comprimiendo imagen:', error);



        // fallback

        compressedFiles.push(file);

        previews.push(URL.createObjectURL(file));

      }

    }



    setModalProduct(prev => ({

      ...prev,

      files: compressedFiles,

      previews: previews

    }));



    setSaveStatus?.('');

  }





  const handleCameraCapture = async (file) => {

    try {

      setSaveStatus('🗜️ Comprimiendo imagen...');



      const compressed = await compressImage(file);



      const preview = URL.createObjectURL(compressed);



      setModalProduct(prev => ({

        ...prev,

        files: [compressed],

        previews: [preview]

      }));



      setCameraOpen(false);



      setSaveStatus('');



    } catch (error) {

      console.error('Error cámara:', error);



      const preview = URL.createObjectURL(file);



      setModalProduct(prev => ({

        ...prev,

        files: [file],

        previews: [preview]

      }));



      setCameraOpen(false);

    }

  };





  // ✅ FIX: Await + feedback + auto-refresh trigger

  async function submitProduct(e) {

    e.preventDefault();



    const p = modalProduct;



    if (!p || !p.name.trim()) return alert('Nombre requerido');

    if (!p.code.trim()) return alert('Código requerido');

    if (!category) return alert('Categoría no encontrada');



    const formData = new FormData();



const productData = {
  codigo: p.code.trim(),
  nombre: p.name.trim(),
  descripcion: p.description.trim() || '',
  precio: p.price || '',
  stock: p.stock ?? '',        // ?? en vez de ||
  proveedor: p.proveedor,      // ➕
  category_id: category.id
};


    formData.append("producto", JSON.stringify(productData));



    // 🗜️ IMAGEN YA COMPRIMIDA

    if (p.files?.length > 0) {

      formData.append("imagen", p.files[0]);

    }



    try {

      setSaveStatus('⏳ Guardando...');



      if (editingProduct) {

        await onUpdateProduct(editingProduct.id, formData);

        setSaveStatus('✅ Producto actualizado');

      } else {

        await onAddProduct(formData);

        setSaveStatus('✅ Producto agregado - Aparecerá en segundos');

      }



      setTimeout(() => setSaveStatus(''), 4000);



      closeProductModal();



    } catch (error) {

      console.error('❌ Error guardando:', error);

      setSaveStatus('❌ Error al guardar');

      alert('Error al guardar: ' + error.message);

    }

  }



  if (!category) return <div>Cargando...</div>;



  const q = (query || '').trim();

  const categoryProducts = getCategoryProducts(id);

  const filteredProducts = !q
    ? categoryProducts
    : queryMode === 'codigo'
      // Código: EXACTO
      ? categoryProducts.filter(p =>
        String(p.code || p.codigo || '').trim().toLowerCase() === q.toLowerCase()
      )
      // Producto: búsqueda inteligente
      : categoryProducts
        .filter(p => {
          const nombre = p.name || p.nombre || '';
          const descripcion = p.description || p.descripcion || '';
          const codigo = p.code || p.codigo || '';
          const precio = p.price || p.precio || '';
          const stock = p.stock || p.cantidad || '';

          return coincide(q, `${nombre} ${descripcion} ${codigo} ${precio} ${stock}`);
        })
        .sort(
          (a, b) =>
            puntaje(q, a.name || a.nombre || '') -
            puntaje(q, b.name || b.nombre || '')
        );



  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage
  );



  return (

    <div className="category-detail">

      {/* ✅ Status feedback */}

      {saveStatus && (

        <div className="save-status" style={{

          position: 'fixed',

          top: 20,

          right: 20,

          background: saveStatus.includes('✅') ? '#28a745' : '#dc3545',

          color: 'white',

          padding: '12px 20px',

          borderRadius: 8,

          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',

          zIndex: 1000

        }}>

          {saveStatus}

        </div>

      )}





      <div className="detail-header">

        <button className="btn-back" onClick={() => navigate('/dashboard')}>← Volver al Dashboard</button>

        <h2>{category.name}</h2>

        <div className="detail-actions">

          <button className="btn-primary" onClick={openAddProduct}>+ Agregar producto</button>



        </div>

      </div>



      <div className="detail-meta">

        <p> Productos: <strong>{getCategoryProducts(id).length}</strong></p>

      </div>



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

                : 'Escribir código y presionar Enter...'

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

          {filteredProducts.length} de {getCategoryProducts(id).length}

        </div>



        {/* 🔹 Escáner */}

        {showScanner && !modoAbastecer && <div id="reader" style={{ marginTop: "20px" }}></div>}

      </div >



      <div className="product-grid">

        {visibleProducts.length > 0 ? (

          visibleProducts.map(product => (

            <article className="product-card" key={product.id}>

              <div className="product-media">

                {product.images?.[0] ? (

                  <img

                    src={product.images[0]}

                    alt={product.name || product.nombre}

                    className="product-main-img clickable"

                    onClick={() => setModalSrc(product.images[0])}

                  />

                ) : product.image_url || product.imagenUrl ? (

                  <img

                    src={product.image_url || product.imagenUrl}

                    alt={product.name || product.nombre}

                    className="product-main-img clickable"

                    onClick={() => setModalSrc(product.image_url || product.imagenUrl)}

                    onError={(e) => {

                      e.target.style.display = 'none';

                      e.target.nextElementSibling.style.display = 'flex';

                    }}

                  />

                ) : (

                  <div className="product-placeholder">📦 Sin imagen</div>

                )}

              </div>



              <div className="product-body">

                <h3 className="product-title">{product.name || product.nombre}</h3>

                <p className="product-desc">{product.description || product.descripcion}</p>

                <div className="product-meta">

                  <strong className="product-price">${product.price || product.precio}</strong>

                  <span className="product-stock">Stock: {product.stock || product.cantidad || 0}</span>

                  <button className="btn-edit" onClick={() => openEditProduct(product)}>✏️</button>

                  <button className="btn-delete" onClick={() => handleDeleteProduct(product.id)}>🗑️</button>

                </div>



                {(product.images && product.images.length > 1) || (product.image_url && product.imagenUrl) ? (

                  <div className="thumbs">

                    {(product.images || []).concat(product.image_url ? [product.image_url] : []).slice(1).map((src, i) => (

                      <img

                        key={i}

                        src={src}

                        alt={`${product.name || product.nombre} ${i + 1}`}

                        className="thumb clickable"

                        onClick={() => setModalSrc(src)}

                      />

                    ))}

                  </div>

                ) : null}

              </div>

            </article>

          ))

        ) : (

          <div className="empty">

            <p>📦 No hay productos aún</p>

            <button className="btn-primary" onClick={openAddProduct}>Agregar el primero</button>

          </div>

        )}

      </div>

      {/* Paginación de productos */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Anterior
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={currentPage === page ? 'active' : ''}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Siguiente
          </button>
        </div>
      )}

      {/* Modales */}

      {modalProduct && (

        <div className="image-modal" onClick={closeProductModal}>

          <div className="image-modal-content modal-form" onClick={e => e.stopPropagation()}>

            <button className="modal-close" onClick={closeProductModal}>×</button>

            <h3>{editingProduct ? 'Editar' : 'Nuevo'} producto en {category.name}</h3>

            <form onSubmit={submitProduct} className="category-product-form">

              <label>Nombre \*</label>

              <input required value={modalProduct.name} onChange={e => setModalProduct(prev => ({ ...prev, name: e.target.value }))} />



              <label>Precio</label>

              <input type="number" step="0.01" min="0" value={modalProduct.price} onChange={e => setModalProduct(prev => ({ ...prev, price: e.target.value }))} />



              <label>Código \*</label>
              <div style={{ display: 'flex', gap: '10px' }}>

                <input

                  required

                  value={modalProduct.code}

                  onChange={e => setModalProduct(prev => ({

                    ...prev,

                    code: e.target.value

                  }))}

                />



                <button

                  type="button"

                  className="btn-primary"

                  onClick={() => setScannerOpen(true)}

                >

                  Escanear

                </button>

              </div>



              {scannerOpen && (

                <BarcodeScanner

                  onScan={(barcode) => {

                    setModalProduct(prev => ({

                      ...prev,

                      code: barcode

                    }));

                    setScannerOpen(false);

                  }}

                />

              )}

              <label>Stock</label>

              <input type="number" min="0" value={modalProduct.stock} onChange={e => setModalProduct(prev => ({ ...prev, stock: e.target.value }))} />



              <label>Descripción</label>

              <textarea value={modalProduct.description} onChange={e => setModalProduct(prev => ({ ...prev, description: e.target.value }))} />



              <label>Imágenes</label>

              <div className="image-input-group">

                <button type="button" className="btn-image-select" onClick={() => fileInputRef.current.click()}>

                  Elegir archivo

                </button>

                <button type="button" className="btn-image-camera" onClick={() => setCameraOpen(true)}>

                  Tomar foto

                </button>

              </div>

              <input ref={fileInputRef} type="file" accept="image/\*" style={{ display: 'none' }} onChange={e => handleFileChange(e.target.files)} />

              <CameraCapture isOpen={cameraOpen} onCapture={handleCameraCapture} onClose={() => setCameraOpen(false)} />

              <div className="preview-list">

                {modalProduct.previews?.map((src, i) => (

                  <div className="preview-item" key={i}>

                    <img src={src} alt={`prev ${i}`} />

                  </div>

                ))}

              </div>



              <div className="form-actions">

                <button className="btn-primary" type="submit">

                  {editingProduct ? 'Actualizar' : 'Agregar'} Producto

                </button>

                {editingProduct && (

                  <button

                    type="button"

                    className="btn-delete-form"

                    onClick={() => {

                      if (!window.confirm(`¿Eliminar "${editingProduct.name || editingProduct.nombre}"?`)) return;

                      handleDeleteProduct(editingProduct.id);

                      closeProductModal();

                    }}

                  >

                    🗑️ Eliminar producto

                  </button>

                )}

                <button type="button" className="btn-secondary" onClick={closeProductModal}>Cancelar</button>

              </div>

            </form>

          </div>

        </div>

      )}

      {modalSrc && (

        <div className="image-modal" onClick={() => setModalSrc(null)}>

          <div className="image-modal-content" onClick={e => e.stopPropagation()}>

            <button className="modal-close" onClick={() => setModalSrc(null)}>×</button>
            <img src={modalSrc} alt="Vista completa" className="modal-image" />
          </div>

        </div>

      )}

    </div>
  );
}
