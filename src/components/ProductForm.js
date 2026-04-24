
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createProduct } from '../services/SupabaseService';
import CameraCapture from './CameraCapture';
import './product-styles.css';

export default function ProductForm({ onAdd, categories }) {
  const navigate = useNavigate();
  const { idCategoria } = useParams();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState(idCategoria || '');
  const [files, setFiles] = useState([]); // array of File objects (limited to 1)
  const [previews, setPreviews] = useState([]); // array of dataURLs for preview (limited to 1)
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileInputRef = useRef(null);

  // Set default category when categories load
  useEffect(() => {
    if (categories && categories.length > 0 && !category) {
      setCategory(categories[0].id.toString());
    }
  }, [categories, category]);

  function handleFiles(e) {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    // Limit to one file
    const file = selectedFiles[0];
    const reader = new FileReader();
    reader.onload = ev => {
      setPreviews([ev.target.result]);
    };
    reader.readAsDataURL(file);
    setFiles([file]);
  }

  function handleCameraCapture(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setPreviews([ev.target.result]);
    };
    reader.readAsDataURL(file);
    setFiles([file]);
  }

  function removeImage() {
    setFiles([]);
    setPreviews([]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return alert('Nombre requerido');
    if (!code.trim()) return alert('Código requerido');
    if (!category || Number(category) <= 0) return alert('Categoría requerida');

    const productData = {
      codigo: code.trim(),
      nombre: name.trim(),
      descripcion: description.trim(),
      precio: price ? Number(price) : 0,
      stock: stock ? Number(stock) : 0,
      category_id: Number(category)
    };

    try {
      const newProduct = await createProduct(productData, files[0] || null);
      alert(`Producto creado ID: ${newProduct.id}`);
      // Reset
      setName('');
      setPrice('');
      setDescription('');
      setCode('');
      setStock('');
      setCategory(idCategoria || (categories && categories.length > 0 ? categories[0].id.toString() : ''));
      setFiles([]);
      setPreviews([]);
      navigate('/');
    } catch (error) {
      console.error('Error:', error);
      alert('Error: ' + error.message);
    }
  }

  return (
    <form className="product-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label>Nombre</label>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Nombre del producto" />
      </div>

      <div className="form-row">
        <label>Precio</label>
        <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" />
      </div>

      <div className="form-row">
        <label>Descripción</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Descripción corta" />
      </div>

      <div className="form-row">
        <label>Código</label>
        <input value={code} onChange={e => setCode(e.target.value)} placeholder="Código del producto" />
      </div>

      <div className="form-row">
        <label>Stock</label>
        <input type="number" value={stock} onChange={e => setStock(e.target.value)} placeholder="0" />
      </div>

      <div className="form-row">
        <label>Categoría</label>
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Seleccionar categoría</option>
          {categories && categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
      </div>

      <div className="form-row">
        <label>Imágenes</label>
        <div className="image-input-group">
          <button type="button" className="btn-image-select" onClick={() => fileInputRef.current.click()}>
            📁 Elegir archivo
          </button>
          <button type="button" className="btn-image-camera" onClick={() => setCameraOpen(true)}>
            📷 Tomar foto
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleFiles} />
        <CameraCapture isOpen={cameraOpen} onCapture={handleCameraCapture} onClose={() => setCameraOpen(false)} />
        <div className="preview-list">
          {previews.map((src, i) => (
            <div key={i} className="preview-item">
              <img src={src} alt={`preview-${i}`} />
              <button type="button" className="preview-remove" onClick={() => removeImage(i)}>x</button>
            </div>
          ))}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-primary">Agregar producto</button>
      </div>
    </form>
  );
}
