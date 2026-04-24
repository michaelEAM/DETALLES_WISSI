import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import dashboardService from '../Services/DashboardService';
import categoriaProductoService from '../Services/CategoriaProductoService';

const VistaCategoriaCorregida = () => {
  const { categoriaId } = useParams();
  const navigate = useNavigate();
  
  const [categoria, setCategoria] = useState(null);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (categoriaId) {
      cargarCategoriaConProductos();
    }
  }, [categoriaId]);

  const cargarCategoriaConProductos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Usar el servicio de dashboard que FILTRA CORRECTAMENTE por categoría
      const data = await dashboardService.getCategoriaDetallada(categoriaId);
      
      setCategoria(data.categoria);
      setProductos(data.productos || []);
      
      console.log(`Categoría: ${data.categoria.nombre}`);
      console.log(`Productos encontrados: ${data.totalProductos}`);
      console.log(`Productos:`, data.productos);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearProducto = async (productoData, imagenFile) => {
    try {
      await categoriaProductoService.crearProductoEnCategoria(
        categoriaId,
        productoData,
        imagenFile
      );
      
      // Recargar para mostrar el nuevo producto
      await cargarCategoriaConProductos();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handleEliminarProducto = async (productoId) => {
    try {
      await categoriaProductoService.eliminarProductoDeCategoria(
        categoriaId,
        productoId
      );
      
      // Recargar para actualizar la lista
      await cargarCategoriaConProductos();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handleVolverDashboard = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="loading">
        <p>Cargando categoría y productos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error">
        <p>Error: {error}</p>
        <button onClick={cargarCategoriaConProductos}>Reintentar</button>
        <button onClick={handleVolverDashboard}>Volver al Dashboard</button>
      </div>
    );
  }

  if (!categoria) {
    return (
      <div className="not-found">
        <p>Categoría no encontrada</p>
        <button onClick={handleVolverDashboard}>Volver al Dashboard</button>
      </div>
    );
  }

  return (
    <div className="vista-categoria-corregida">
      {/* Header con navegación */}
      <div className="categoria-header">
        <button onClick={handleVolverDashboard} className="btn-volver">
          ← Volver al Dashboard
        </button>
        
        <div className="categoria-info">
          <h1>{categoria.nombre}</h1>
          <p>{categoria.descripcion}</p>
          
          {categoria.imagenUrl && (
            <img 
              src={categoria.imagenUrl} 
              alt={categoria.nombre}
              className="categoria-imagen"
            />
          )}
          
          <div className="categoria-stats">
            <span className="productos-count">
              📦 {productos.length} productos en esta categoría
            </span>
          </div>
        </div>
      </div>

      {/* Sección de productos */}
      <div className="productos-section">
        <div className="productos-header">
          <h2>Productos en {categoria.nombre}</h2>
          <button 
            onClick={() => {/* Abrir modal para crear producto */}}
            className="btn-agregar"
          >
            + Agregar Producto
          </button>
        </div>
        
        {productos.length === 0 ? (
          <div className="no-productos">
            <div className="no-productos-icon">📦</div>
            <h3>No hay productos en esta categoría</h3>
            <p>Esta categoría está vacía. Agrega tu primer producto.</p>
            <button 
              onClick={() => {/* Abrir modal para crear producto */}}
              className="btn-primary"
            >
              Agregar Primer Producto
            </button>
          </div>
        ) : (
          <div className="productos-grid">
            {productos.map(producto => (
              <div key={producto.id} className="producto-card">
                {producto.imagenUrl && (
                  <img 
                    src={producto.imagenUrl} 
                    alt={producto.nombre}
                    className="producto-imagen"
                  />
                )}
                
                <div className="producto-info">
                  <h3>{producto.nombre}</h3>
                  <p className="producto-precio">${producto.precio}</p>
                  <p className="producto-stock">Stock: {producto.stock}</p>
                  {producto.descripcion && (
                    <p className="producto-descripcion">{producto.descripcion}</p>
                  )}
                  
                  {/* Verificación de categoría */}
                  <div className="producto-verificacion">
                    <span className="categoria-asignada">
                      ✅ Categoría: {categoria.nombre}
                    </span>
                  </div>
                </div>
                
                <div className="producto-actions">
                  <button 
                    onClick={() => {/* Editar producto */}}
                    className="btn-editar"
                  >
                    ✏️ Editar
                  </button>
                  <button 
                    onClick={() => handleEliminarProducto(producto.id)}
                    className="btn-eliminar"
                  >
                    🗑️ Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Debug info */}
      <div className="debug-info">
        <h4>Información de Depuración:</h4>
        <p>ID Categoría: {categoria.id}</p>
        <p>Nombre Categoría: {categoria.nombre}</p>
        <p>Total Productos (filtrados): {productos.length}</p>
        <details>
          <summary>Ver productos</summary>
          <pre>{JSON.stringify(productos, null, 2)}</pre>
        </details>
      </div>

      <style jsx>{`
        .vista-categoria-corregida {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }

        .categoria-header {
          margin-bottom: 40px;
          padding: 30px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 15px;
          color: white;
        }

        .btn-volver {
          background: rgba(255,255,255,0.2);
          color: white;
          border: 1px solid rgba(255,255,255,0.3);
          padding: 10px 20px;
          border-radius: 8px;
          cursor: pointer;
          margin-bottom: 20px;
          transition: background 0.3s;
        }

        .btn-volver:hover {
          background: rgba(255,255,255,0.3);
        }

        .categoria-info h1 {
          margin: 0 0 15px 0;
          font-size: 2.5em;
        }

        .categoria-info p {
          margin: 0 0 20px 0;
          opacity: 0.9;
          font-size: 1.1em;
        }

        .categoria-imagen {
          max-width: 200px;
          max-height: 150px;
          border-radius: 10px;
          margin-bottom: 20px;
          border: 3px solid rgba(255,255,255,0.3);
        }

        .categoria-stats {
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
          border-radius: 15px;
          padding: 30px;
          box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }

        .productos-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #f0f0f0;
        }

        .productos-header h2 {
          color: #333;
          margin: 0;
        }

        .btn-agregar {
          background: #28a745;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: bold;
        }

        .productos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 25px;
        }

        .producto-card {
          border: 1px solid #e0e0e0;
          border-radius: 12px;
          overflow: hidden;
          background: white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          transition: transform 0.2s;
        }

        .producto-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 4px 15px rgba(0,0,0,0.15);
        }

        .producto-imagen {
          width: 100%;
          height: 200px;
          object-fit: cover;
          background: #f8f9fa;
        }

        .producto-info {
          padding: 20px;
        }

        .producto-info h3 {
          margin: 0 0 10px 0;
          color: #333;
        }

        .producto-precio {
          font-size: 1.3em;
          font-weight: bold;
          color: #28a745;
          margin: 10px 0;
        }

        .producto-stock {
          color: #666;
          margin: 5px 0;
        }

        .producto-descripcion {
          color: #666;
          font-size: 0.9em;
          margin: 15px 0;
          line-height: 1.4;
        }

        .producto-verificacion {
          margin: 15px 0;
          padding: 8px;
          background: #f8f9fa;
          border-radius: 6px;
        }

        .categoria-asignada {
          color: #007bff;
          font-size: 0.85em;
          font-weight: bold;
        }

        .producto-actions {
          display: flex;
          gap: 10px;
          padding: 0 20px 20px 20px;
        }

        .btn-editar, .btn-eliminar {
          flex: 1;
          padding: 8px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: bold;
        }

        .btn-editar {
          background: #ffc107;
          color: #333;
        }

        .btn-eliminar {
          background: #dc3545;
          color: white;
        }

        .no-productos {
          text-align: center;
          padding: 60px 20px;
          color: #666;
        }

        .no-productos-icon {
          font-size: 4em;
          margin-bottom: 20px;
        }

        .no-productos h3 {
          color: #333;
          margin-bottom: 10px;
        }

        .btn-primary {
          background: #007bff;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          cursor: pointer;
          margin-top: 20px;
        }

        .debug-info {
          margin-top: 40px;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 10px;
          border: 1px solid #dee2e6;
        }

        .debug-info h4 {
          margin-top: 0;
          color: #495057;
        }

        .debug-info p {
          margin: 5px 0;
          font-family: monospace;
          font-size: 0.9em;
        }

        .debug-info details {
          margin-top: 15px;
        }

        .debug-info pre {
          background: #fff;
          padding: 15px;
          border-radius: 5px;
          overflow-x: auto;
          font-size: 0.8em;
        }

        .loading, .error, .not-found {
          text-align: center;
          padding: 40px;
          color: #666;
        }

        .error {
          color: #dc3545;
        }

        .error button, .not-found button {
          background: #007bff;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 5px;
          cursor: pointer;
          margin: 10px;
        }
      `}</style>
    </div>
  );
};

export default VistaCategoriaCorregida;
