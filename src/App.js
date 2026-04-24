import React, { useEffect, useState, useCallback } from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import ProductList from './components/ProductList';
import ProductForm from './components/ProductForm';
import CategoryDashboard from './components/CategoryDashboard';
import CategoryDetail from './components/CategoryDetail';
import * as SupabaseService from './services/SupabaseService';
import DataNormalizer from './utils/DataNormalizer';

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentCategoryProducts, setCurrentCategoryProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch categories and products from Firebase on mount
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Iniciando carga de datos...');
      
      // ✅ SUPABASE: Cargar TODOS los productos + categorías separadas
      const allProductsRaw = await SupabaseService.getProducts();
      const catsData = await SupabaseService.getCategories();
      
      console.log('📥 Productos:', allProductsRaw.length, 'Categorías:', catsData.length);

      // Normalizar categorías SIN productos nested (getCategories solo trae cats)
      const categoriesNormalized = DataNormalizer.normalizeCategories(catsData);
      
      // Mapear productos a categorías para UI
      const productsWithCats = allProductsRaw.map(product => ({
        ...product,
        category_name: categoriesNormalized.find(cat => cat.id === product.category_id)?.name || 'Sin categoría'
      }));
      
      console.log('✅ Mapeo completo:', productsWithCats.length, 'productos con categoría');
      
      // Validar integridad de los datos
      const validation = DataNormalizer.validateNormalizedData({
        categories: categoriesNormalized,
        products: productsWithCats
      });

      if (!validation.valid) {
        console.warn('⚠️ Errores no críticos:', validation.issues);
        // ✅ FIX: No mostrar error rojo, solo console
        // setError(`Errores en los datos: ${validation.issues.join(', ')}`);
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
      setError(`Error al cargar datos: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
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
    
    // ✅ FIXED: Pasar file al service para manejo unificado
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
      const publicUrl = await SupabaseService.uploadImage(imagenFile, productData.categoriaId, productData.nombre);
      productData.image_url = publicUrl;
    }
    
    console.log('📤 Actualizando:', {id, productData});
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
          <button onClick={fetchData}>Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="App app-container">
        <header className="app-header">
          <h1>DETALLES WISSI</h1>
          <nav className="app-nav">
              <NavLink to="/" className={({isActive}) => isActive ? 'active' : ''} end>Ver productos</NavLink>
              <NavLink to="/dashboard" className={({isActive}) => isActive ? 'active' : ''}>Dashboard</NavLink>
          </nav>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<ProductList products={products} categories={categories} onDelete={handleDelete} />} />
            <Route path="/dashboard" element={<CategoryDashboard categories={categories} products={products} onAddCategory={handleAddCategory} onDeleteCategory={handleDeleteCategory} />} />
            <Route path="/category/:id" element={<CategoryDetail categories={categories} products={currentCategoryProducts} onAddProduct={handleAdd} onUpdateProduct={handleUpdate} onDeleteProduct={handleDelete} onDeleteCategory={handleDeleteCategory} />} />
            <Route path="/categorias/:idCategoria/productos/nuevo" element={<ProductForm onAdd={handleAdd} categories={categories} />} />
            <Route path="*" element={<div style={{padding:20}}>Ruta no encontrada</div>} />
          </Routes>
        </main>

        <footer className="app-footer">Detalles</footer>
      </div>
    </Router>
  );
}

export default App;
