import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './home-styles.css';

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Simular pequeña demora para efecto visual
    setTimeout(() => {
      if (username.trim() === 'admin' && password === '1234') {
        onLogin();
        navigate('/dashboard');
      } else {
        setError('Usuario o contraseña incorrectos');
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="home-container">
      <div className="home-card login-card">
        <h1 className="home-title">🔐 Acceso Administrador</h1>
        <p className="home-subtitle">Ingresa tus credenciales para gestionar categorías</p>
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Usuario</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              autoComplete="username"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••"
              autoComplete="current-password"
              required
            />
          </div>
          
          {error && <div className="login-error">{error}</div>}
          
          <button 
            type="submit" 
            className="home-btn home-btn-login"
            disabled={loading}
          >
            {loading ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
        
        <button 
          className="btn-back-login" 
          onClick={() => navigate('/')}
        >
          ← Volver al inicio
        </button>
      </div>
    </div>
  );
}

