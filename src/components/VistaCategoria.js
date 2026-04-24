import React, { useState, useEffect } from 'react';
import categoriaProductoService from '../Services/CategoriaProductoService';

const VistaCategoria = ({ categoriaId, nombreCategoria }) => {
  const [categoria, setCategoria] = useState(null);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargarCategoriaConProductos();
  }, [categoriaId, nombreCategoria]);

  const cargarCategoriaConProductos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data;
      if (categoriaId) {
        // Cargar por ID de categoría
        data = await categoriaProductoService.getProductosPorCategoria(categoriaId);
      } else if (nombreCategoria) {
        // Cargar por nombre de categoría
        data = await categoriaProductoService.getProductosPorNombreCategoria(nombreCategoria);
      } else {
        throw new Error('Se requiere categoriaId o nombreCategoria');
      }

      setCategoria(data.categoria);
      setProductos(data.productos || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearProducto = async (productoData, imagenFile) => {
    try {
      const nuevoProducto = await categoriaProductoService.crearProductoEnCategoria(
        categoria?.id || categoriaId,
        productoData,
        imagenFile
      );
      
      // Recargar la lista de productos
      await cargarCategoriaConProductos();
      
      return nuevoProducto;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handleEliminarProducto = async (productoId) => {
    try {
      await categoriaProductoService.eliminarProductoDeCategoria(
        categoria?.id || categoriaId,
        productoId
      );
      
      // Recargar la lista de productos
      await cargarCategoriaConProductos();
    } catch (err) {
      setError(err.message);
      throw err;
    }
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
      </div>
    );
  }

  if (!categoria) {
    return (
      <div className="not-found">
        <p>Categoría no encontrada</p>
      </div>
    );
  }

  return (
    <div className="vista-categoria">
      {/* Header de la categoría */}
      <div className="categoria-header">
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
          <span>Total de productos: {productos.length}</span>
        </div>
      </div>

      {/* Lista de productos */}
      <div className="productos-section">
        <h2>Productos en {categoria.nombre}</h2>
        
        {productos.length === 0 ? (
          <div className="no-productos">
            <p>No hay productos en esta categoría</p>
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
              <div className="producto-card">
                {producto.imagenUrl && producto.imagenUrl.trim() !== '' ? (
                  <img 
                    src={producto.imagenUrl} 
                    alt={producto.nombre}
                    className="producto-imagen"
                    onError={(e) => {
                      console.error('Error cargando imagen:', producto.imagenUrl);
                      e.target.src = 'https://via.placeholder.com/200x200?text=Error+Imagen';
                    }}
                  />
                ) : (
                  <div className="producto-imagen-placeholder">
                    <span>📦</span>
                    <p>Sin imagen</p>
                  </div>
                )}
                <div className="producto-info">
                  <h3>{producto.nombre}</h3>
                  <p className="producto-codigo">Código: {producto.codigo}</p>
                  <p className="producto-precio">${producto.precio}</p>
                  <p className="producto-stock">Stock: {producto.cantidad}</p>
                  {producto.descripcion && (
                    <p className="producto-descripcion">{producto.descripcion}</p>
                  )}
                  
                  {/* Debug para verificar datos */}
                  <div className="producto-debug">
                    <small><strong>ID:</strong> {producto.id}</small><br/>
                    <small><strong>Categoría ID:</strong> {producto.id_categoria}</small><br/>
                    <small><strong>Imagen URL:</strong> {producto.imagenUrl || 'Sin URL'}</small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Botón flotante para agregar producto */}
      <button 
        onClick={() => {/* Abrir modal para crear producto */}}
        className="btn-float-add"
        title="Agregar producto a esta categoría"
      >
        +
      </button>

      <style jsx>{`
        .vista-categoria {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }

        .categoria-header {
          text-align: center;
          margin-bottom: 40px;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 10px;
        }

        .categoria-header h1 {
          color: #333;
          margin-bottom: 10px;
        }

        .categoria-header p {
          color: #666;
          margin-bottom: 20px;
        }

        .categoria-imagen {
          max-width: 200px;
          max-height: 150px;
          border-radius: 8px;
          margin-bottom: 15px;
        }

        .categoria-stats {
          font-weight: bold;
          color: #007bff;
        }

        .productos-section h2 {
          color: #333;
          margin-bottom: 20px;
          border-bottom: 2px solid #007bff;
          padding-bottom: 10px;
        }

        .productos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
          margin-top: 20px;
        }

        .producto-card {
          border: 1px solid #ddd;
          border-radius: 10px;
          padding: 15px;
          background: white;
          box-shadow: 0 2px 5px rgba(0,0,0,0.1);
          transition: transform 0.2s;
        }

        .producto-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(0,0,0,0.15);
        }

        .producto-imagen {
          width: 100%;
          height: 200px;
          object-fit: cover;
          border-radius: 8px;
          margin-bottom: 10px;
        }

        .producto-imagen-placeholder {
          width: 100%;
          height: 200px;
          background: #f8f9fa;
          border: 2px dashed #dee2e6;
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          margin-bottom: 10px;
          color: #6c757d;
        }

        .producto-imagen-placeholder span {
          font-size: 2em;
          margin-bottom: 5px;
        }

        .producto-imagen-placeholder p {
          margin: 0;
          font-size: 0.9em;
        }

        .producto-debug {
          margin-top: 10px;
          padding: 8px;
          background: #f8f9fa;
          border-radius: 4px;
          font-size: 0.8em;
          color: #6c757d;
          border: 1px solid #dee2e6;
        }

        .producto-info h3 {
          margin: 0 0 10px 0;
          color: #333;
        }

        .producto-precio {
          font-size: 1.2em;
          font-weight: bold;
          color: #28a745;
          margin: 5px 0;
        }

        .producto-stock {
          color: #666;
          margin: 5px 0;
        }

        .producto-descripcion {
          color: #666;
          font-size: 0.9em;
          margin: 10px 0;
        }

        .producto-actions {
          display: flex;
          gap: 10px;
          margin-top: 15px;
        }

        .btn-secondary, .btn-danger {
          padding: 8px 15px;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          font-size: 0.9em;
        }

        .btn-secondary {
          background: #6c757d;
          color: white;
        }

        .btn-danger {
          background: #dc3545;
          color: white;
        }

        .btn-float-add {
          position: fixed;
          bottom: 30px;
          right: 30px;
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: #007bff;
          color: white;
          border: none;
          font-size: 24px;
          cursor: pointer;
          box-shadow: 0 4px 10px rgba(0,0,0,0.2);
          transition: background 0.3s;
        }

        .btn-float-add:hover {
          background: #0056b3;
        }

        .no-productos {
          text-align: center;
          padding: 40px;
          color: #666;
        }

        .btn-primary {
          background: #007bff;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 5px;
          cursor: pointer;
          margin-top: 15px;
        }

        .loading, .error, .not-found {
          text-align: center;
          padding: 40px;
          color: #666;
        }

        .error {
          color: #dc3545;
        }
      `}</style>
    </div>
  );
};

export default VistaCategoria;
