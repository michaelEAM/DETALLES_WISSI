import React, { useState } from 'react';

const ProductoFormCorregido = ({ categoriaId, onProductoCreado }) => {
  const [producto, setProducto] = useState({
    nombre: '',
    codigo: '',
    precio: 0,
    cantidad: 0,
    id_categoria: categoriaId, // ← Campo CORRECTO
    imagenUrl: ''
  });
  
  const [imagenFile, setImagenFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProducto(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImagenChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImagenFile(file);
      
      // Mostrar vista previa
      const reader = new FileReader();
      reader.onloadend = () => {
        setProducto(prev => ({
          ...prev,
          imagenUrl: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const formData = new FormData();
      
      // 🔥 IMPORTANTE: Usar campos CORRECTOS
      const productoData = {
        nombre: producto.nombre,
        codigo: producto.codigo,
        precio: parseFloat(producto.precio),
        cantidad: parseInt(producto.cantidad),      // ← Campo correcto
        id_categoria: categoriaId                   // ← Campo correcto
      };
      
      console.log('Enviando producto:', productoData);
      
      formData.append('producto', JSON.stringify(productoData));
      
      // Agregar imagen si existe
      if (imagenFile) {
        formData.append('imagen', imagenFile);
        console.log('Imagen a subir:', imagenFile.name);
      }

      const response = await fetch(`http://localhost:8080/api/categoria-productos/${categoriaId}/producto`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error del servidor: ${errorText}`);
      }

      const resultado = await response.json();
      console.log('Producto creado:', resultado);
      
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
      
      alert('✅ Producto creado exitosamente');
      
    } catch (error) {
      console.error('Error completo:', error);
      alert(`❌ Error al crear producto: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="producto-form-corregido">
      <h3>🛒 Agregar Producto a Categoría</h3>
      
      {/* Debug para verificar datos */}
      <div className="debug-panel">
        <h4>🔍 Datos del formulario:</h4>
        <pre>{JSON.stringify(producto, null, 2)}</pre>
        <p><strong>ID Categoría:</strong> {categoriaId}</p>
        <p><strong>Archivo imagen:</strong> {imagenFile ? imagenFile.name : 'Ninguno'}</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label>📦 Nombre del Producto:</label>
            <input
              type="text"
              name="nombre"
              value={producto.nombre}
              onChange={handleChange}
              placeholder="Ej: Laptop Pro"
              required
            />
          </div>
          
          <div className="form-group">
            <label>🏷️ Código:</label>
            <input
              type="text"
              name="codigo"
              value={producto.codigo}
              onChange={handleChange}
              placeholder="Ej: LAP001"
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>💰 Precio:</label>
            <input
              type="number"
              name="precio"
              value={producto.precio}
              onChange={handleChange}
              placeholder="0.00"
              min="0"
              step="0.01"
              required
            />
          </div>
          
          <div className="form-group">
            <label>📊 Cantidad:</label>
            <input
              type="number"
              name="cantidad"
              value={producto.cantidad}
              onChange={handleChange}
              placeholder="0"
              min="0"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>🖼️ Imagen del Producto:</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImagenChange}
          />
          
          {/* Vista previa de la imagen */}
          {producto.imagenUrl && (
            <div className="imagen-preview">
              <img 
                src={producto.imagenUrl} 
                alt="Vista previa"
                className="preview-img"
              />
              <p>Vista previa</p>
            </div>
          )}
        </div>

        <button 
          type="submit" 
          className="btn-primary"
          disabled={loading}
        >
          {loading ? '⏳ Creando...' : '🛒 Crear Producto'}
        </button>
      </form>

      <style jsx>{`
        .producto-form-corregido {
          background: white;
          padding: 25px;
          border-radius: 15px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
          max-width: 600px;
          margin: 0 auto;
        }

        .producto-form-corregido h3 {
          text-align: center;
          color: #333;
          margin-bottom: 20px;
        }

        .debug-panel {
          background: #f8f9fa;
          border: 1px solid #dee2e6;
          border-radius: 8px;
          padding: 15px;
          margin-bottom: 20px;
        }

        .debug-panel h4 {
          margin-top: 0;
          color: #495057;
        }

        .debug-panel pre {
          background: white;
          padding: 10px;
          border-radius: 4px;
          font-size: 12px;
          overflow-x: auto;
        }

        .form-row {
          display: flex;
          gap: 15px;
          margin-bottom: 15px;
        }

        .form-group {
          flex: 1;
          margin-bottom: 15px;
        }

        .form-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
          color: #495057;
        }

        .form-group input {
          width: 100%;
          padding: 12px;
          border: 2px solid #e9ecef;
          border-radius: 8px;
          font-size: 14px;
          transition: border-color 0.3s;
        }

        .form-group input:focus {
          outline: none;
          border-color: #007bff;
        }

        .imagen-preview {
          margin-top: 10px;
          text-align: center;
        }

        .preview-img {
          max-width: 200px;
          max-height: 200px;
          border-radius: 8px;
          border: 2px solid #dee2e6;
        }

        .imagen-preview p {
          margin: 5px 0 0 0 0;
          font-size: 12px;
          color: #6c757d;
        }

        .btn-primary {
          background: #007bff;
          color: white;
          border: none;
          padding: 15px 30px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: bold;
          width: 100%;
          font-size: 16px;
          transition: background 0.3s;
        }

        .btn-primary:hover:not(:disabled) {
          background: #0056b3;
        }

        .btn-primary:disabled {
          background: #6c757d;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default ProductoFormCorregido;
