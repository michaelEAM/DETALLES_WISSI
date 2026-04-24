import React, { useState } from 'react';

const ProductoForm = ({ categoriaId, onProductoCreado }) => {
  const [producto, setProducto] = useState({
    nombre: '',
    codigo: '',
    precio: 0,
    cantidad: 0,
    id_categoria: categoriaId, // ← Asignar automáticamente
    imagenUrl: ''
  });
  
  const [imagenFile, setImagenFile] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProducto(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImagenChange = (e) => {
    setImagenFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const formData = new FormData();
      
      // Agregar datos del producto con campos CORRECTOS
      formData.append('producto', JSON.stringify({
        nombre: producto.nombre,
        codigo: producto.codigo,
        precio: parseFloat(producto.precio),
        cantidad: parseInt(producto.cantidad),
        id_categoria: categoriaId // ← Campo correcto
      }));
      
      // Agregar imagen si existe
      if (imagenFile) {
        formData.append('imagen', imagenFile);
      }

      const response = await fetch(`http://localhost:8080/api/categoria-productos/${categoriaId}/producto`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error('Error al crear producto');

      const resultado = await response.json();
      onProductoCreado(resultado);
      
      // Resetear formulario
      setProducto({
        nombre: '',
        codigo: '',
        precio: 0,
        cantidad: 0,
        id_categoria: categoriaId,
        imagenUrl: ''
      });
      setImagenFile(null);
      
    } catch (error) {
      console.error('Error:', error);
      alert('Error al crear producto');
    }
  };

  return (
    <div className="producto-form">
      <h3>Agregar Producto</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Nombre del Producto:</label>
          <input
            type="text"
            name="nombre"
            value={producto.nombre}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Código:</label>
          <input
            type="text"
            name="codigo"
            value={producto.codigo}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Precio:</label>
          <input
            type="number"
            name="precio"
            value={producto.precio}
            onChange={handleChange}
            min="0"
            step="0.01"
            required
          />
        </div>

        <div className="form-group">
          <label>Cantidad:</label>
          <input
            type="number"
            name="cantidad"
            value={producto.cantidad}
            onChange={handleChange}
            min="0"
            required
          />
        </div>

        <div className="form-group">
          <label>Imagen:</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImagenChange}
          />
        </div>

        <button type="submit" className="btn-primary">
          Agregar Producto
        </button>
      </form>

      <style jsx>{`
        .producto-form {
          background: white;
          padding: 20px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          margin-bottom: 20px;
        }

        .producto-form h3 {
          margin-top: 0;
          color: #333;
        }

        .form-group {
          margin-bottom: 15px;
        }

        .form-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
          color: #555;
        }

        .form-group input {
          width: 100%;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 5px;
          font-size: 14px;
        }

        .form-group input:focus {
          outline: none;
          border-color: #007bff;
        }

        .btn-primary {
          background: #007bff;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 6px;
          cursor: pointer;
          font-weight: bold;
          width: 100%;
        }

        .btn-primary:hover {
          background: #0056b3;
        }
      `}</style>
    </div>
  );
};

export default ProductoForm;
