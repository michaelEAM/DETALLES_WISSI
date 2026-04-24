import React, { useState } from 'react';

const CrearProducto = ({ categoriaId, onProductoCreado }) => {

  const [producto, setProducto] = useState({
    nombre: '',
    codigo: '',
    precio: '',
    cantidad: '',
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
    if (file) setImagenFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {

      const formData = new FormData();

      // 🔥 IMPORTANTE: convertir bien los tipos
      const productoData = {
        nombre: producto.nombre,
        codigo: producto.codigo,
        precio: Number(producto.precio),
        cantidad: Number(producto.cantidad),
        id_categoria: categoriaId
      };

      console.log('🚀 Enviando:', productoData);

      // 🔥 SOLUCIÓN PRO: enviar como Blob (Spring lo interpreta bien)
      formData.append(
        'producto',
        new Blob([JSON.stringify(productoData)], { type: 'application/json' })
      );

      if (imagenFile) {
        formData.append('imagen', imagenFile);
      }

      const response = await fetch(
        `http://localhost:8080/api/categoria-productos/${categoriaId}/producto`,
        {
          method: 'POST',
          body: formData
        }
      );

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const resultado = await response.json();
      console.log('✅ Creado:', resultado);

      onProductoCreado(resultado);

      // Reset
      setProducto({
        nombre: '',
        codigo: '',
        precio: '',
        cantidad: ''
      });

      setImagenFile(null);

      alert('✅ Producto creado');

    } catch (error) {
      console.error('❌ Error:', error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="crear-producto">

      <h3>Crear Producto</h3>

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          name="nombre"
          value={producto.nombre}
          onChange={handleChange}
          placeholder="Nombre"
          required
        />

        <input
          type="text"
          name="codigo"
          value={producto.codigo}
          onChange={handleChange}
          placeholder="Código"
          required
        />

        <input
          type="number"
          name="precio"
          value={producto.precio}
          onChange={handleChange}
          placeholder="Precio"
          required
        />

        <input
          type="number"
          name="cantidad"
          value={producto.cantidad}
          onChange={handleChange}
          placeholder="Cantidad"
          required
        />

        <input
          type="file"
          accept="image/*"
          onChange={handleImagenChange}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Creando...' : 'Crear Producto'}
        </button>

      </form>

    </div>
  );
};

export default CrearProducto;
