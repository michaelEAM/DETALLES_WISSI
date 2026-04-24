import React, { useState, useEffect } from 'react';

const TestProductos = ({ categoriaId }) => {
  const [categoria, setCategoria] = useState(null);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargarDatos();
  }, [categoriaId]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Cargando categoría:', categoriaId);
      
      const response = await fetch(`http://localhost:8080/api/dashboard/categoria/${categoriaId}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Datos recibidos:', data);
      
      setCategoria(data.categoria);
      setProductos(data.productos || []);
      
    } catch (error) {
      console.error('❌ Error cargando datos:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="test-loading">
        <h2>⏳ Cargando datos...</h2>
        <p>Verificando conexión con el backend</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="test-error">
        <h2>❌ Error</h2>
        <p>{error}</p>
        <button onClick={cargarDatos}>Reintentar</button>
      </div>
    );
  }

  return (
    <div className="test-productos">
      {/* Información de la categoría */}
      <div className="categoria-info">
        <h2>📂 Categoría</h2>
        <div className="categoria-card">
          <h3>{categoria?.nombre}</h3>
          <p>ID: {categoria?.id}</p>
        </div>
      </div>

      {/* Lista de productos */}
      <div className="productos-info">
        <h2>📦 Productos ({productos.length})</h2>
        
        {productos.length === 0 ? (
          <div className="no-productos">
            <span className="icono">📦</span>
            <h3>No hay productos</h3>
            <p>Esta categoría no tiene productos</p>
          </div>
        ) : (
          <div className="productos-grid">
            {productos.map(producto => (
              <div key={producto.id} className="producto-card">
                {/* Imagen */}
                <div className="producto-imagen">
                  {producto.imagenUrl && producto.imagenUrl.trim() !== '' ? (
                    <img 
                      src={producto.imagenUrl} 
                      alt={producto.nombre}
                      onError={(e) => {
                        console.error('❌ Error imagen:', producto.imagenUrl);
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  
                  <div className="imagen-placeholder" style={{display: producto.imagenUrl ? 'none' : 'flex'}}>
                    <span>📦</span>
                    <p>Sin imagen</p>
                  </div>
                </div>

                {/* Información */}
                <div className="producto-detalles">
                  <h4>{producto.nombre}</h4>
                  <p><strong>Código:</strong> {producto.codigo}</p>
                  <p><strong>Precio:</strong> ${producto.precio}</p>
                  <p><strong>Cantidad:</strong> {producto.cantidad}</p>
                  <p><strong>Categoría ID:</strong> {producto.id_categoria}</p>
                  
                  {/* Debug de imagen */}
                  <div className="debug-imagen">
                    <small><strong>Imagen URL:</strong></small><br/>
                    <small>{producto.imagenUrl || 'Sin URL'}</small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .test-productos {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }

        .test-loading, .test-error {
          text-align: center;
          padding: 60px 20px;
        }

        .test-loading h2, .test-error h2 {
          font-size: 24px;
          margin-bottom: 10px;
        }

        .categoria-info, .productos-info {
          margin-bottom: 30px;
        }

        .categoria-info h2, .productos-info h2 {
          color: #333;
          border-bottom: 2px solid #007bff;
          padding-bottom: 10px;
        }

        .categoria-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 20px;
          border-radius: 10px;
          margin-top: 15px;
        }

        .categoria-card h3 {
          margin: 0 0 10px 0;
          font-size: 20px;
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
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 25px;
          margin-top: 20px;
        }

        .producto-card {
          border: 1px solid #ddd;
          border-radius: 12px;
          overflow: hidden;
          background: white;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }

        .producto-imagen {
          position: relative;
          height: 200px;
          background: #f8f9fa;
        }

        .producto-imagen img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .imagen-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #e9ecef;
        }

        .imagen-placeholder span {
          font-size: 3em;
          margin-bottom: 10px;
        }

        .producto-detalles {
          padding: 20px;
        }

        .producto-detalles h4 {
          margin: 0 0 15px 0;
          color: #333;
          font-size: 18px;
        }

        .producto-detalles p {
          margin: 8px 0;
          color: #555;
        }

        .debug-imagen {
          margin-top: 15px;
          padding: 10px;
          background: #f8f9fa;
          border-radius: 5px;
          font-size: 11px;
          word-break: break-all;
        }

        .debug-imagen strong {
          color: #007bff;
        }
      `}</style>
    </div>
  );
};

export default TestProductos;
