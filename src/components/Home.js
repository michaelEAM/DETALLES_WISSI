import React from 'react';
import { useNavigate } from 'react-router-dom';
import './home-styles.css';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-container">
      <div className="home-card">
        <h1 className="home-title">DETALLES WISSI</h1>
        <p className="home-subtitle">Sistema de gestión de productos</p>

        <div className="home-buttons">
          <button
            className="home-btn home-btn-products"
            onClick={() => navigate('/productos')}
          >
            <span className="home-btn-icon">📦</span>
            <span className="home-btn-text">Mostrar Productos</span>
          </button>

          {/* INVENTARIO */}
          <button
            className="home-btn home-btn-inventario"
            onClick={() => navigate('/inventario')}
          >
            <span className="home-btn-icon">📋</span>
            <span className="home-btn-text">Inventario</span>
          </button>

          <button
            className="home-btn home-btn-caja"
            onClick={() => navigate('/caja')}
          >
            <span className="home-btn-icon">🛒</span>
            <span className="home-btn-text">Caja Registradora</span>
          </button>

          {/* NUEVO BOTÓN IA */}
          <button
            className="home-btn home-btn-ai"
            onClick={() => navigate('/ia')}
          >
            <span className="home-btn-icon">🤖</span>
            <span className="home-btn-text">Asistente IA</span>
          </button>

          <button
            className="home-btn home-btn-login"
            onClick={() => navigate('/login')}
          >
            <span className="home-btn-icon">🔐</span>
            <span className="home-btn-text">Login</span>
          </button>

          <button
            className="home-btn home-btn-login"
            onClick={() => navigate('/reporte')}
          >
            <span className="home-btn-icon">📊</span>
            <span className="home-btn-text">Reportes</span>
          </button>

          <button
            className="home-btn home-btn-login"
            onClick={() => navigate('/ganancias')}
          >
            <span className="home-btn-icon">💰</span>
            <span className="home-btn-text">Ganancias</span>
          </button>


        </div>
      </div>
    </div>
  );
}
