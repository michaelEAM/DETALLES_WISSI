import React, { useState, useEffect } from 'react';
import ProductoCardCorregido from './ProductoCardCorregido';

const VistaCategoriaDebug = ({ categoriaId }) => {
  const [categoria, setCategoria] = useState(null);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargarCategoriaConProductos();
  }, [categoriaId]);

  const cargarCategoriaConProductos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🚀 Iniciando carga de categoría:', categoriaId);
      
      // Paso 1: Obtener datos del backend
      const response = await fetch(`http://localhost:8080/api/dashboard/categoria/${categoriaId}`);
      
      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      // Paso 2: Convertir a JSON
      const data = await response.json();
      console.log('📦 Datos recibidos del backend:', data);
      console.log('📦 Categoría:', data.categoria);
      console.log('📦 Productos:', data.productos);
      console.log('📦 Total productos:', data.totalProductos);
      
      // Paso 3: Verificar estructura de productos
      if (data.productos && Array.isArray(data.productos)) {
        console.log('✅ Productos es un array con', data.productos.length, 'elementos');
        
        data.productos.forEach((producto, index) => {
          console.log(`📋 Producto ${index + 1}:`, {
            id: producto.id,
            nombre: producto.nombre,
            codigo: producto.codigo,
            precio: producto.precio,
            cantidad: producto.cantidad,
            id_categoria: producto.id_categoria,
            imagenUrl: producto.imagenUrl
          });
        });
        
        setCategoria(data.categoria);
        setProductos(data.productos);
      } else {
        console.error('❌ Error: productos no es un array válido:', data.productos);
        setProductos([]);
      }
      
    } catch (error) {
      console.error('❌ Error completo cargando categoría:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-debug">
        <h2>⏳ Cargando categoría y productos...</h2>
        <p>Verificando conexión y datos</p>
        <div className="loading-spinner">🔄</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-debug">
        <h2>❌ Error al cargar</h2>
        <p>{error}</p>
        <button onClick={cargarCategoriaConProductos}>Reintentar</button>
      </div>
    );
  }

  return (
    <div className="vista-categoria-debug">
      {/* Header con información de la categoría */}
      <div className="categoria-header">
        <h1>📂 {categoria?.nombre || 'Categoría sin nombre'}</h1>
        <p>ID: {categoria?.id || 'Sin ID'}</p>
        <div className="stats">
          <span className="productos-count">
            📦 Total de productos: {productos.length}
          </span>
        </div>
      </div>

      {/* Lista de productos */}
      <div className="productos-section">
        <h2>📋 Productos en esta categoría</h2>
        
        {productos.length === 0 ? (
          <div className="no-productos">
            <span className="icono">📦</span>
            <h3>No hay productos</h3>
            <p>Esta categoría no tiene productos registrados</p>
          </div>
        ) : (
          <div className="productos-grid">
            {productos.map((producto, index) => (
              <div key={producto.id || index} className="producto-wrapper">
                <ProductoCardCorregido producto={producto} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Panel de debug */}
      <div className="debug-section">
        <h3>🔍 Panel de Debug</h3>
        
        <div className="debug-item">
          <h4>📂 Categoría:</h4>
          <pre>{JSON.stringify(categoria, null, 2)}</pre>
        </div>
        
        <div className="debug-item">
          <h4>📦 Productos (Array):</h4>
          <p><strong>Longitud:</strong> {productos.length}</p>
          <pre>{JSON.stringify(productos, null, 2)}</pre>
        </div>
        
        <div className="debug-item">
          <h4>🔍 Primer producto (ejemplo):</h4>
          {productos.length > 0 && (
            <pre>{JSON.stringify(productos[0], null, 2)}</pre>
          )}
        </div>
      </div>

      <style jsx>{`
        .vista-categoria-debug {
          max-width: 1400px;
          margin: 0 auto;
          padding: 20px;
        }

        .loading-debug {
          text-align: center;
          padding: 60px 20px;
        }

        .loading-debug h2 {
          color: #007bff;
          margin-bottom: 10px;
        }

        .loading-spinner {
          font-size: 2em;
          animation: spin 1s linear infinite;
          margin-top: 20px;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .error-debug {
          text-align: center;
          padding: 40px 20px;
        }

        .error-debug h2 {
          color: #dc3545;
          margin-bottom: 15px;
        }

        .error-debug button {
          background: #007bff;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 5px;
          cursor: pointer;
        }

        .categoria-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 30px;
          border-radius: 15px;
          margin-bottom: 30px;
          text-align: center;
        }

        .categoria-header h1 {
          margin: 0 0 10px 0;
          font-size: 2.5em;
        }

        .stats {
          margin-top: 20px;
        }

        .productos-count {
          background: rgba(255,255,255,0.2);
          padding: 8px 16px;
          border-radius: 20px;
          font-weight: bold;
        }

        .productos-section {
          background: white;
          padding: 30px;
          border-radius: 15px;
          box-shadow: 0 2px 15px rgba(0,0,0,0.1);
          margin-bottom: 30px;
        }

        .productos-section h2 {
          margin-top: 0;
          color: #333;
          border-bottom: 2px solid #f0f0f0;
          padding-bottom: 15px;
        }

        .no-productos {
          text-align: center;
          padding: 60px 20px;
          color: #666;
        }

        .no-productos .icono {
          font-size: 4em;
          display: block;
          margin-bottom: 20px;
        }

        .productos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
          gap: 25px;
          margin-top: 25px;
        }

        .debug-section {
          background: #f8f9fa;
          border: 2px solid #dee2e6;
          border-radius: 15px;
          padding: 25px;
        }

        .debug-section h3 {
          margin-top: 0;
          color: #495057;
          text-align: center;
          margin-bottom: 25px;
        }

        .debug-item {
          margin-bottom: 25px;
        }

        .debug-item h4 {
          margin: 0 0 10px 0;
          color: #007bff;
        }

        .debug-item pre {
          background: white;
          padding: 15px;
          border-radius: 8px;
          font-size: 12px;
          overflow-x: auto;
          max-height: 300px;
          overflow-y: auto;
          border: 1px solid #dee2e6;
        }
      `}</style>
    </div>
  );
};

export default VistaCategoriaDebug;
