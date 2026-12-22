import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './acceso-ganancias.css';

export default function AccesoGanancias({ children }) {
  const navigate = useNavigate();

  const [clave, setClave] = useState('');
  const [error, setError] = useState('');

  // CLAVE DE ACCESO A GANANCIAS
  const CLAVE_GANANCIAS = 'Wissi2026';

  function verificarClave(e) {
    e.preventDefault();

    if (clave === CLAVE_GANANCIAS) {
      setError('');
      setAutorizado(true);
    } else {
      setError('Contraseña incorrecta. Intente nuevamente.');
      setClave('');
    }
  }

  const [autorizado, setAutorizado] = useState(false);

  // Mostrar el módulo cuando la clave sea correcta
  if (autorizado) {
    return children;
  }

  return (
    <div className="ga-access-container">
      <div className="ga-access-card">

        <div className="ga-access-icon">🔐</div>

        <h1>Acceso a Ganancias</h1>

        <p>
          Este módulo contiene información financiera privada.
        </p>

        <form onSubmit={verificarClave}>

          <label htmlFor="clave-ganancias">
            Contraseña de acceso
          </label>

          <input
            id="clave-ganancias"
            type="password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            placeholder="Ingrese su contraseña"
            autoComplete="current-password"
            required
          />

          {error && (
            <div className="ga-access-error">
              {error}
            </div>
          )}

          <button type="submit" className="ga-access-submit">
            Ingresar
          </button>

        </form>

        <button
          type="button"
          className="ga-access-back"
          onClick={() => navigate('/')}
        >
          ← Volver al inicio
        </button>

      </div>
    </div>
  );
}
