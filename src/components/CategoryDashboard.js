import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './category-styles.css';
import './category-dashboard-styles.css';

function emptyCategory(name, description) {
  return { name: name || `Categoria ${new Date().getTime()}`, description: description || '' };
}

export default function CategoryDashboard({ categories, products, onAddCategory, onDeleteCategory }) {
  // Filtrar productos por categoría para dashboard
  const getCategoryProducts = (catId) => {
    return products.filter(p => String(p.category_id) === String(catId)).slice(0, 4);
  };
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState(''); 
  const [newDescription, setNewDescription] = useState('');

  async function handleAddCategory() {
    if (!newName.trim()) return alert('Nombre de categoría requerido');
    const cat = emptyCategory(newName.trim(), newDescription.trim());
    const newCategoryId = await onAddCategory(cat);
    setNewName('');
    setNewDescription('');
    setCreating(false);
    if (newCategoryId) {
      navigate(`/category/${newCategoryId}`);
    }
  }

  function handleDeleteCategory(id) {
    // eslint-disable-next-line no-restricted-globals
    if (!confirm('Eliminar categoría y todos sus productos?')) return;
    onDeleteCategory(id);
  }

  function handleCategoryClick(cat) {
    navigate(`/category/${cat.id}`);
  }

  return (
    <div className="category-dashboard">
      <div className="category-header">
        <h2>Dashboard de Categorías</h2>
        <div className="category-actions">
          {!creating && <button className="btn-primary" onClick={() => setCreating(true)}>Agregar tipo de producto</button>}
        </div>
      </div>

      {creating && (
        <div className="create-row">
          <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Nombre de la categoría (p. ej. Peluches)" />
          <div className="create-actions">
            <button className="btn-primary" onClick={handleAddCategory}>Crear</button>
            <button onClick={() => { setCreating(false); setNewName(''); }}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="category-grid">
        {categories.length === 0 && <div className="empty">No hay categorías aún. Crea una usando "Agregar tipo de producto".</div>}

        {categories.map(cat => {
          const catProducts = getCategoryProducts(cat.id);
          return (
            <div className="category-card-enhanced" key={cat.id}>
              <button 
                className="btn-delete" 
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteCategory(cat.id);
                }}
                title="Eliminar categoría"
              >
                🗑️
              </button>
              
              <div className="category-header-section">
                <h3 className="category-name" onClick={() => handleCategoryClick(cat)} style={{cursor: 'pointer'}}>
                  {cat.name}
                </h3>
                <div className="category-count">
                  Productos: <strong>{catProducts.length}</strong>
                </div>
              </div>

              <div className="products-preview">
                {catProducts.length === 0 ? (
                  <div className="no-products">
                    📦 Sin productos aún
                  </div>
                ) : (
                  <div className="product-previews">
                    {catProducts.map(product => (
                      <img 
                        key={product.id}
                        src={product.image_url || product.imagenUrl}
                        alt={product.name}
                        className="product-preview-img"
                        title={product.name}
                        onError={(e) => {
                          e.target.src = '/placeholder-product.jpg';
                          e.target.alt = 'Sin imagen';
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="category-actions-section">
                <button className="btn-go-category" onClick={() => handleCategoryClick(cat)}>
                  → Ver todos ({catProducts.length})
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
