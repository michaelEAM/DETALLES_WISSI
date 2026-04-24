import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import dashboardService from '../Services/DashboardService';

const DashboardCategorias = () => {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargarCategorias();
  }, []);

  const cargarCategorias = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await dashboardService.getCategoriasConConteo();
      setCategorias(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleIngresarCategoria = (categoriaId) => {
    // Navegar a la vista específica de la categoría
    navigate(`/categoria/${categoriaId}`);
  };

  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="loading">
        <p>Cargando categorías...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error">
        <p>Error: {error}</p>
        <button onClick={cargarCategorias}>Reintentar</button>
      </div>
    );
  }

  return (
    <div className="dashboard-categorias">
      <div className="dashboard-header">
        <h1>Dashboard de Categorías</h1>
        <p>Selecciona una categoría para ver sus productos</p>
      </div>

      <div className="categorias-grid">
        {categorias.map(categoria => (
          <div 
            key={categoria.id} 
            className="categoria-card"
            onClick={() => handleIngresarCategoria(categoria.id)}
          >
            {categoria.imagenUrl && (
              <img 
                src={categoria.imagenUrl} 
                alt={categoria.nombre}
                className="categoria-imagen"
              />
            )}
            
            <div className="categoria-info">
              <h3>{categoria.nombre}</h3>
              <p className="categoria-descripcion">{categoria.descripcion}</p>
              
              <div className="categoria-stats">
                <span className="productos-count">
                  {categoria.totalProductos || 0} productos
                </span>
              </div>
            </div>

            <div className="categoria-action">
              <button className="btn-ingresar">
                Ingresar a categoría
              </button>
            </div>
          </div>
        ))}
      </div>

      {categorias.length === 0 && (
        <div className="no-categorias">
          <p>No hay categorías disponibles</p>
          <button 
            onClick={() => navigate('/categorias/crear')}
            className="btn-primary"
          >
            Crear Primera Categoría
          </button>
        </div>
      )}

      <style jsx>{`
        .dashboard-categorias {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }

        .dashboard-header {
          text-align: center;
          margin-bottom: 40px;
        }

        .dashboard-header h1 {
          color: #333;
          margin-bottom: 10px;
        }

        .dashboard-header p {
          color: #666;
          font-size: 1.1em;
        }

        .categorias-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 25px;
          margin-top: 30px;
        }

        .categoria-card {
          border: 1px solid #ddd;
          border-radius: 12px;
          overflow: hidden;
          background: white;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          transition: all 0.3s ease;
          cursor: pointer;
        }

        .categoria-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 8px 15px rgba(0,0,0,0.2);
        }

        .categoria-imagen {
          width: 100%;
          height: 180px;
          object-fit: cover;
          background: #f8f9fa;
        }

        .categoria-info {
          padding: 20px;
        }

        .categoria-info h3 {
          margin: 0 0 10px 0;
          color: #333;
          font-size: 1.3em;
        }

        .categoria-descripcion {
          color: #666;
          margin: 10px 0;
          font-size: 0.9em;
          line-height: 1.4;
          min-height: 40px;
        }

        .categoria-stats {
          margin: 15px 0;
        }

        .productos-count {
          background: #007bff;
          color: white;
          padding: 5px 12px;
          border-radius: 20px;
          font-size: 0.85em;
          font-weight: bold;
        }

        .categoria-action {
          padding: 0 20px 20px 20px;
        }

        .btn-ingresar {
          width: 100%;
          background: #28a745;
          color: white;
          border: none;
          padding: 12px;
          border-radius: 6px;
          cursor: pointer;
          font-weight: bold;
          transition: background 0.3s;
        }

        .btn-ingresar:hover {
          background: #218838;
        }

        .no-categorias {
          text-align: center;
          padding: 60px 20px;
          color: #666;
        }

        .btn-primary {
          background: #007bff;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 6px;
          cursor: pointer;
          margin-top: 20px;
        }

        .loading, .error {
          text-align: center;
          padding: 40px;
          color: #666;
        }

        .error {
          color: #dc3545;
        }

        .error button {
          background: #dc3545;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          margin-top: 10px;
        }
      `}</style>
    </div>
  );
};

export default DashboardCategorias;
