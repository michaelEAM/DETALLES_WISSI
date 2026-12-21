import React, { useEffect, useState, useCallback, useRef } from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Home from './components/Home';
import Login from './components/Login';
import ProductList from './components/ProductList';
import CategoryDashboard from './components/CategoryDashboard';
import CategoryDetail from './components/CategoryDetail';
import Cart from './components/Cart';
import CajaRegistradora from './components/CajaRegistradora';
import { CartProvider } from './contexts/CartContext';
import * as SupabaseService from './services/SupabaseService';
import DataNormalizer from './utils/DataNormalizer';
import AsistenteIA from './components/AsistenteIA';
import Reporte from "./components/Reporte";
import Inventario from './components/Inventario';
import { supabase } from './supabaseClient';
import { initGanancias } from './components/ganancias.js';
import './components/ganancias.css';
import AccesoGanancias from './components/AccesoGanancias';

function Ganancias() {
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!ref.current) return;
    return initGanancias(supabase, ref.current);
  }, []);

  return (
    <div style={{ background: '#0f1412', minHeight: '100vh' }}>
      <div style={{ maxWidth: 1360, margin: '0 auto', padding: '16px 24px 0' }}>
        <button
          onClick={() => navigate('/')}
          style={{
            minHeight: 44, padding: '0 16px', borderRadius: 10, cursor: 'pointer',
            border: '1px solid #2a3a30', background: '#172019', color: '#e8efe9',
            font: '500 14px Inter, Arial, sans-serif',
          }}
        >
          ← Volver al inicio
        </button>
      </div>
      <div ref={ref} />
    </div>
  );
}



function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentCategoryProducts, setCurrentCategoryProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ✅ Estado de autenticación (persistido en localStorage)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('wissi_auth') === 'true';
  });

  const handleLogin = useCallback(() => {
    setIsAuthenticated(true);
    localStorage.setItem('wissi_auth', 'true');
  }, []);

  const handleLogout = useCallback(() => {
    setIsAuthenticated(false);
    localStorage.removeItem('wissi_auth');
  }, []);

  // Fetch categories and products from Supabase on mount
  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);

      console.log('🔄 Iniciando carga de datos...');

      const allProductsRaw = await SupabaseService.getProducts();
      const catsData = await SupabaseService.getCategories();

      console.log('📥 Productos:', allProductsRaw.length, 'Categorías:', catsData.length);

      const categoriesNormalized = DataNormalizer.normalizeCategories(catsData);

      const productsWithCats = allProductsRaw.map(product => ({
        ...product,
        category_name: categoriesNormalized.find(cat => cat.id === product.category_id)?.name || 'Sin categoría'
      }));

      console.log('✅ Mapeo completo:', productsWithCats.length, 'productos con categoría');

      const validation = DataNormalizer.validateNormalizedData({
        categories: categoriesNormalized,
        products: productsWithCats
      });

      if (!validation.valid) {
        console.warn('⚠️ Errores no críticos:', validation.issues);
      }

      if (validation.warnings.length > 0) {
        console.warn('⚠️ Advertencias:', validation.warnings);
      }

      console.log('✅ Datos listos para UI:', {
        categories: categoriesNormalized.length,
        products: productsWithCats.length
      });

      setCategories(categoriesNormalized);
      setProducts(productsWithCats);
      setCurrentCategoryProducts(productsWithCats);
    } catch (error) {
      console.error('❌ Error fetching data:', error);
      setError('Error al cargar datos: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 🛒 Escuchar evento de compra exitosa para recargar datos
  useEffect(() => {
    function handleCheckoutSuccess() {
      console.log('✅ Compra exitosa, recargando productos...');
      fetchData(true);
    }
    window.addEventListener('checkout-success', handleCheckoutSuccess);
    return () => window.removeEventListener('checkout-success', handleCheckoutSuccess);
  }, [fetchData]);

  async function handleAdd(formData) {
    try {
      const entries = Object.fromEntries(formData.entries());
      let productData = {};

      if (entries.producto) {
        productData = JSON.parse(entries.producto);
        if (productData.categoriaId) {
          productData.category_id = productData.categoriaId;
          delete productData.categoriaId;
        }
      }

      const imagenFile = entries.imagen;
      console.log('📤 DEBUG - ProductData:', productData);
      console.log('📤 DEBUG - CategoryID:', productData.category_id);
      console.log('📤 DEBUG - Imagen file:', !!imagenFile);

      await SupabaseService.createProduct(productData, imagenFile);
      fetchData();
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Error: ' + error.message);
    }
  }

  async function handleUpdate(id, formData) {
    try {
      const entries = Object.fromEntries(formData.entries());
      let productData = {};

      if (entries.producto) {
        productData = JSON.parse(entries.producto);
      }

      const imagenFile = entries.imagen;
      if (imagenFile) {
        const publicUrl = await SupabaseService.uploadImage(imagenFile, productData.category_id, productData.nombre);
        productData.image_url = publicUrl;
      }

      console.log('📤 Actualizando:', { id, productData });
      await SupabaseService.updateProduct(id, productData, null);
      fetchData();
    } catch (error) {
      console.error('Error updating:', error);
      alert('Error: ' + error.message);
    }
  }

  async function handleDelete(id) {
    try {
      await SupabaseService.deleteProduct(id);
      fetchData();
    } catch (error) {
      console.error('Error:', error);
      alert('Error deleting product');
    }
  }

  async function handleAddCategory(category) {
    try {
      await SupabaseService.createCategory(category);
      fetchData();
    } catch (error) {
      console.error('Error:', error);
      alert('Error adding category');
    }
  }

  async function handleDeleteCategory(id) {
    try {
      await SupabaseService.deleteCategory(id);
      fetchData();
    } catch (error) {
      console.error('Error:', error);
      alert('Error deleting category');
    }
  }

  if (loading) {
    return (
      <div className="App app-container">
        <div style={{ padding: 20, textAlign: 'center' }}>Cargando...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="App app-container">
        <div style={{ padding: 20, textAlign: 'center', color: 'red' }}>
          Error: {error}
          <br />
          <button onClick={() => fetchData()}>Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <CartProvider>
      <Router>
        <div className="App app-container">
          <main className="app-main">
            <Routes>
              {/* Vista principal */}
              <Route path="/" element={<Home />} />

              {/* 📦 Inventario */}
              <Route
                path="/inventario"
                element={
                  <ProtectedRoute isAuthenticated={isAuthenticated}>
                    <Inventario />
                  </ProtectedRoute>
                }
              />

              {/*  Ver productos (público) */}
              <Route path="/productos" element={<ProductList products={products} categories={categories} />} />

              {/*  Caja Registradora (público) */}
              <Route path="/caja" element={<CajaRegistradora products={products} />} />

              {/* 🤖 Asistente IA */}
              <Route path="/ia" element={<AsistenteIA />} />

              {/*  Login */}
              <Route path="/login" element={<Login onLogin={handleLogin} />} />


              {/*  Reporte */}
              <Route path="/reporte" element={<Reporte />} />

              
              {/*  Ganancia */}
              <Route path="/ganancias" element={<Ganancias />} />

              {/*  Rutas protegidas - solo para administradores */}
              <Route path="/dashboard" element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <CategoryDashboard categories={categories} products={products} onAddCategory={handleAddCategory} onDeleteCategory={handleDeleteCategory} />
                </ProtectedRoute>
              } />
              <Route path="/category/:id" element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <CategoryDetail categories={categories} products={currentCategoryProducts} onAddProduct={handleAdd} onUpdateProduct={handleUpdate} onDeleteProduct={handleDelete} onDeleteCategory={handleDeleteCategory} />
                </ProtectedRoute>
              } />
              <Route path="/categorias/:idCategoria/productos/nuevo" element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                </ProtectedRoute>
              } />

              <Route path="*" element={<div style={{ padding: 20 }}>Ruta no encontrada</div>} />
            </Routes>
          </main>

          <footer className="app-footer">Detalles Wissi</footer>
        </div>
      </Router>
    </CartProvider>
  );
}

// ✅ Componente para proteger rutas
function ProtectedRoute({ isAuthenticated, children }) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
    }
  }, [isAuthenticated, navigate, location]);

  if (!isAuthenticated) {
    return <div style={{ padding: 20, textAlign: 'center' }}>Redirigiendo al login...</div>;
  }

  return children;
}



export default App;

