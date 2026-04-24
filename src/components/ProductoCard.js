import React from 'react';

const ProductoCard = ({ producto }) => {
  return (
    <div className="producto-card">
      {/* Mostrar imagen si existe */}
      {producto.imagenUrl && producto.imagenUrl.trim() !== '' ? (
        <img 
          src={producto.imagenUrl} 
          alt={producto.nombre}
          className="producto-imagen"
          onError={(e) => {
            console.error('Error cargando imagen:', producto.imagenUrl);
            e.target.src = 'https://via.placeholder.com/200x200?text=Sin+Imagen';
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
        <p className="producto-cantidad">Stock: {producto.cantidad}</p>
        
        {/* Debug para verificar datos */}
        <div className="producto-debug">
          <small><strong>ID:</strong> {producto.id}</small><br/>
          <small><strong>Categoría ID:</strong> {producto.id_categoria}</small><br/>
          <small><strong>Imagen URL:</strong> {producto.imagenUrl || 'Sin URL'}</small>
        </div>
      </div>
    </div>
  );
};

export default ProductoCard;
