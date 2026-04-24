import React from 'react';

const ProductoItem = ({ producto }) => {
  return (
    <div className="producto-item">
      {/* Imagen con manejo de errores */}
      {producto.imagenUrl && producto.imagenUrl.trim() !== '' ? (
        <div className="producto-imagen-container">
          <img 
            src={producto.imagenUrl} 
            alt={producto.nombre}
            className="producto-imagen"
            onError={(e) => {
              console.error('❌ Error cargando imagen:', producto.imagenUrl);
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
          <div className="imagen-placeholder" style={{display: 'none'}}>
            <span>📦</span>
            <p>Sin imagen</p>
          </div>
        </div>
      ) : (
        <div className="producto-imagen-container">
          <div className="imagen-placeholder">
            <span>📦</span>
            <p>Sin imagen</p>
          </div>
        </div>
      )}
      
      {/* Información del producto */}
      <div className="producto-detalles">
        <h3 className="producto-nombre">{producto.nombre}</h3>
        
        <div className="producto-info">
          <p className="producto-codigo">
            <span className="label">Código:</span> {producto.codigo}
          </p>
          
          <p className="producto-precio">
            <span className="label">Precio:</span> 
            <span className="valor">${producto.precio}</span>
          </p>
          
          <p className="producto-cantidad">
            <span className="label">Stock:</span> 
            <span className="valor">{producto.cantidad}</span>
          </p>
        </div>

        {/* Debug para verificar datos */}
        <div className="producto-debug">
          <h5>🔍 Datos del producto:</h5>
          <p><strong>ID:</strong> {producto.id}</p>
          <p><strong>Nombre:</strong> {producto.nombre}</p>
          <p><strong>Código:</strong> {producto.codigo}</p>
          <p><strong>Precio:</strong> ${producto.precio}</p>
          <p><strong>Cantidad:</strong> {producto.cantidad}</p>
          <p><strong>Categoría ID:</strong> {producto.id_categoria}</p>
          <p><strong>Imagen URL:</strong> {producto.imagenUrl || 'Sin URL'}</p>
        </div>
      </div>
    </div>
  );
};

export default ProductoItem;
