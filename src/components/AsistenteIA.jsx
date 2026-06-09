import React, { useState } from 'react';
import { preguntarGemini } from "../services/GeminiService";

export default function AsistenteIA() {
  const [mensaje, setMensaje] = useState('');
  const [respuesta, setRespuesta] = useState(
    'Hola, soy WISSI AI. ¿En qué puedo ayudarte?'
  );
  const [cargando, setCargando] = useState(false);

  const enviarMensaje = async () => {
    if (!mensaje.trim()) return;

    setCargando(true);

    const pregunta = mensaje;
    setMensaje('');

    try {
      const respuestaIA = await preguntarGemini(pregunta);
      setRespuesta(respuestaIA);
    } catch (error) {
      console.error(error);
      setRespuesta('Ocurrió un error consultando la IA.');
    }

    setCargando(false);
  };

  return (
    <div
      style={{
        maxWidth: '900px',
        margin: '40px auto',
        padding: '20px',
        border: '1px solid #ddd',
        borderRadius: '12px',
        backgroundColor: '#fff',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      }}
    >
      <h1
        style={{
          textAlign: 'center',
          marginBottom: '20px',
        }}
      >
        🤖 WISSI AI
      </h1>

      <div
        style={{
          minHeight: '350px',
          border: '1px solid #e0e0e0',
          borderRadius: '10px',
          padding: '15px',
          marginBottom: '20px',
          backgroundColor: '#f9f9f9',
          whiteSpace: 'pre-wrap',
        }}
      >
        {cargando ? 'Pensando...' : respuesta}
      </div>

      <div
        style={{
          display: 'flex',
          gap: '10px',
        }}
      >
        <input
          type="text"
          placeholder="Escribe una pregunta..."
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviarMensaje()}
          style={{
            flex: 1,
            padding: '12px',
            borderRadius: '8px',
            border: '1px solid #ccc',
            fontSize: '16px',
          }}
        />

        <button
          onClick={enviarMensaje}
          disabled={cargando}
          style={{
            padding: '12px 20px',
            border: 'none',
            borderRadius: '8px',
            backgroundColor: '#2563eb',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          {cargando ? 'Pensando...' : 'Enviar'}
        </button>
      </div>
    </div>
  );
}

