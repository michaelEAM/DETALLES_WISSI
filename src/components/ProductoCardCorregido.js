import React from 'react';

const ProductoCardCorregido = ({ producto }) => {
  // 🔍 Debug: Verificar qué datos llegan
  console.log('🔍 Producto recibido:', producto);
  console.log('🔍 ID:', producto.id);
  console.log('🔍 Nombre:', producto.nombre);
  console.log('🔍 Código:', producto.codigo);
  console.log('🔍 Precio:', producto.precio);
  console.log('🔍 Cantidad:', producto.cantidad);
  console.log('🔍 Imagen URL:', producto.imagenUrl);

  // Verificar que el producto no sea null/undefined
  if (!producto) {
    return (
      <div className="producto-error">
        <p>❌ Error: Producto no encontrado</p>
      </div>
    );
  }

  return (
    <div className="producto-card-corregido">
      {/* Sección de imagen */}
      <div className="imagen-section">
        {producto.imagenUrl && producto.imagenUrl.trim() !== '' ? (
          <img 
            src={producto.imagenUrl} 
            alt={producto.nombre || 'Producto'}
            className="producto-imagen"
            onError={(e) => {
              console.error('❌ Error cargando imagen:', producto.imagenUrl);
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
            onLoad={() => {
              console.log('✅ Imagen cargada exitosamente:', producto.imagenUrl);
            }}
          />
        ) : null}
        
        <div className="imagen-placeholder" style={{display: (!producto.imagenUrl || producto.imagenUrl.trim() === '') ? 'flex' : 'none'}}>
          <span>📦</span>
          <p>Sin imagen</p>
        </div>
      </div>

      {/* Sección de información */}
      <div className="info-section">
        <h3 className="producto-nombre">
          {producto.nombre || 'Sin nombre'}
        </h3>
        
        <div className="producto-detalles">
          {/* Código */}
          <div className="detalle-item">
            <span className="label">🏷️ Código:</span>
            <span className="valor">
              {producto.codigo || 'Sin código'}
            </span>
          </div>

          {/* Precio */}
          <div className="detalle-item">
            <span className="label">💰 Precio:</span>
            <span className="valor precio">
              ${producto.precio || 0}
            </span>
          </div>

          {/* Cantidad/Stock */}
          <div className="detalle-item">
            <span className="label">📊 Stock:</span>
            <span className="valor cantidad">
              {producto.cantidad || 0}
            </span>
          </div>

          {/* ID del producto */}
          <div className="detalle-item">
            <span className="label">🆔 ID:</span>
            <span className="valor id">
              {producto.id || 'Sin ID'}
            </span>
          </div>

          {/* ID de categoría */}
          <div className="detalle-item">
            <span className="label">📂 Categoría:</span>
            <span className="valor categoria">
              {producto.id_categoria || 'Sin categoría'}
            </span>
          </div>
        </div>

        {/* Debug completo */}
        <div className="debug-panel">
          <h4>🔍 Debug completo:</h4>
          <pre>{JSON.stringify(producto, null, 2)}</pre>
        </div>
      </div>

      <style jsx>{`
        .producto-card-corregido {
          border: 2px solid #e9ecef;
          border-radius: 15px;
          overflow: hidden;
          background: white;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
          transition: transform 0.3s, box-shadow 0.3s;
          margin-bottom: 20px;
        }

        .producto-card-corregido:hover {
          transform: translateY(-5px);
          box-shadow: 0 8px 25px rgba(0,0,0,0.15);
        }

        .imagen-section {
          position: relative;
          height: 250px;
          background: #f8f9fa;
        }

        .producto-imagen {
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

        .imagen-placeholder p {
          margin: 0;
          color: #6c757d;
          font-weight: bold;
        }

        .info-section {
          padding: 25px;
        }

        .producto-nombre {
          margin: 0 0 20px 0;
          color: #333;
          font-size: 1.4em;
          font-weight: bold;
          line-height: 1.2;
        }

        .producto-detalles {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .detalle-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 15px;
          background: #f8f9fa;
          border-radius: 8px;
          border-left: 4px solid #007bff;
        }

        .label {
          font-weight: bold;
          color: #495057;
          font-size: 0.9em;
        }

        .valor {
          font-weight: 600;
          color: #333;
        }

        .valor.precio {
          color: #28a745;
          font-size: 1.1em;
        }

        .valor.cantidad {
          color: #007bff;
        }

        .valor.id {
          font-family: monospace;
          font-size: 0.8em;
          color: #6c757d;
        }

        .valor.categoria {
          color: #6f42c1;
          font-family: monospace;
          font-size: 0.9em;
        }

        .debug-panel {
          margin-top: 20px;
          padding: 15px;
          background: #fff3cd;
          border: 1px solid #ffeaa7;
          border-radius: 8px;
        }

        .debug-panel h4 {
          margin: 0 0 10px 0;
          color: #856404;
          font-size: 0.9em;
        }

        .debug-panel pre {
          background: white;
          padding: 10px;
          border-radius: 4px;
          font-size: 11px;
          overflow-x: auto;
          max-height: 200px;
          overflow-y: auto;
        }

        .producto-error {
          padding: 20px;
          background: #f8d7da;
          border: 1px solid #f5c6cb;
          border-radius: 8px;
          color: #721c24;
          text-align: center;
        }
      `}</style>
    </div>
  );
};

export default ProductoCardCorregido;
