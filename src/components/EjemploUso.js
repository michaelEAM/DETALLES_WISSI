import React, { useState, useEffect } from 'react';
import CrearProducto from './CrearProducto';
import ProductoItem from './ProductoItem';
import dashboardService from '../Services/DashboardService';

const EjemploUso = ({ categoriaId }) => {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  useEffect(() => {
    cargarProductos();
  }, [categoriaId]);

  const cargarProductos = async () => {
    try {
      setLoading(true);
      const data = await dashboardService.getCategoriaDetallada(categoriaId);
      setProductos(data.productos || []);
    } catch (error) {
      console.error('Error cargando productos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProductoCreado = (nuevoProducto) => {
    console.log('✅ Producto creado:', nuevoProducto);
    // Recargar la lista de productos
    cargarProductos();
    setMostrarFormulario(false);
  };

  return (
    <div className="ejemplo-uso">
      {/* Header */}
      <div className="header">
        <h2>📦 Gestión de Productos</h2>
        <button 
          onClick={() => setMostrarFormulario(!mostrarFormulario)}
          className="btn-toggle-form"
        >
          {mostrarFormulario ? '❌ Cancelar' : '➕ Agregar Producto'}
        </button>
      </div>

      {/* Formulario para crear producto */}
      {mostrarFormulario && (
        <div className="formulario-container">
          <CrearProducto 
            categoriaId={categoriaId}
            onProductoCreado={handleProductoCreado}
          />
        </div>
      )}

      {/* Lista de productos */}
      <div className="productos-container">
        <h3>📋 Productos en esta categoría ({productos.length})</h3>
        
        {loading ? (
          <div className="loading">
            <p>⏳ Cargando productos...</p>
          </div>
        ) : productos.length === 0 ? (
          <div className="no-productos">
            <span className="icono">📦</span>
            <h4>No hay productos</h4>
            <p>Agrega tu primer producto usando el botón de arriba</p>
          </div>
        ) : (
          <div className="productos-grid">
            {productos.map(producto => (
              <ProductoItem 
                key={producto.id} 
                producto={producto} 
              />
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .ejemplo-uso {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
          padding: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 15px;
          color: white;
        }

        .header h2 {
          margin: 0;
          font-size: 24px;
        }

        .btn-toggle-form {
          background: rgba(255,255,255,0.2);
          color: white;
          border: 1px solid rgba(255,255,255,0.3);
          padding: 10px 20px;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.3s;
        }

        .btn-toggle-form:hover {
          background: rgba(255,255,255,0.3);
        }

        .formulario-container {
          margin-bottom: 30px;
        }

        .productos-container {
          background: white;
          padding: 30px;
          border-radius: 15px;
          box-shadow: 0 2px 15px rgba(0,0,0,0.1);
        }

        .productos-container h3 {
          margin-top: 0;
          color: #333;
          border-bottom: 2px solid #f0f0f0;
          padding-bottom: 15px;
        }

        .loading {
          text-align: center;
          padding: 40px;
          color: #666;
          font-size: 18px;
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

        .no-productos h4 {
          color: #333;
          margin-bottom: 10px;
        }

        .productos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 25px;
          margin-top: 30px;
        }
      `}</style>
    </div>
  );
};

export default EjemploUso;
