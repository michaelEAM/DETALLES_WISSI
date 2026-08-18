import React, { useState } from 'react';
import { crearCliente } from '../services/SupabaseService';

const ClientFormModal = ({
  isOpen,
  onClose,
  onClientCreated
}) => {

  const [formulario, setFormulario] = useState({
    tipo_documento: 'CC',
    numero_documento: '',
    nombre: '',
    apellido: '',
    telefono: '',
    correo: '',
    direccion: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // =========================================================
  // CAMBIAR CAMPOS
  // =========================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormulario((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // =========================================================
  // GUARDAR CLIENTE
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');

    // Validar nombre
    if (!formulario.nombre.trim()) {
      setError('El nombre del cliente es obligatorio.');
      return;
    }

    // Validar tipo documento
    if (!formulario.tipo_documento) {
      setError('Seleccione el tipo de documento.');
      return;
    }

    // Validar número documento
    if (!formulario.numero_documento.trim()) {
      setError('El número de documento es obligatorio.');
      return;
    }

    try {

      setLoading(true);

      console.log('========== GUARDANDO CLIENTE ==========');
      console.log('Formulario:', formulario);

      const cliente = await crearCliente(formulario);

      console.log('✅ Cliente creado:', cliente);

      // Enviar cliente al PaymentModal
      if (onClientCreated) {
        onClientCreated(cliente);
      }

      // Limpiar formulario
      setFormulario({
        tipo_documento: 'CC',
        numero_documento: '',
        nombre: '',
        apellido: '',
        telefono: '',
        correo: '',
        direccion: ''
      });

      // Cerrar modal
      onClose();

    } catch (error) {

      console.error('❌ Error creando cliente:', error);

      setError(
        error.message || 'No se pudo crear el cliente.'
      );

    } finally {

      setLoading(false);

    }
  };

  // =========================================================
  // SI EL MODAL ESTÁ CERRADO
  // =========================================================

  if (!isOpen) {
    return null;
  }

  // =========================================================
  // MODAL
  // =========================================================

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10000
      }}
    >

      <div
        style={{
          backgroundColor: '#fff',
          width: '90%',
          maxWidth: '500px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '12px',
          padding: '20px',
          boxSizing: 'border-box'
        }}
      >

        {/* =====================================================
            HEADER
        ===================================================== */}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px'
          }}
        >

          <h2 style={{ margin: 0 }}>
            Nuevo cliente
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '24px',
              cursor: 'pointer'
            }}
          >
            ×
          </button>

        </div>

        {/* =====================================================
            ERROR
        ===================================================== */}

        {error && (
          <div
            style={{
              backgroundColor: '#fee2e2',
              color: '#991b1b',
              padding: '10px',
              borderRadius: '8px',
              marginBottom: '15px'
            }}
          >
            {error}
          </div>
        )}

        {/* =====================================================
            FORMULARIO
        ===================================================== */}

        <form onSubmit={handleSubmit}>

          {/* =================================================
              TIPO DE DOCUMENTO
          ================================================= */}

          <div style={{ marginBottom: '15px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Tipo de documento *
            </label>

            <select
              name="tipo_documento"
              value={formulario.tipo_documento}
              onChange={handleChange}
              required
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff'
              }}
            >

              <option value="CC">
                Cédula de ciudadanía (CC)
              </option>

              <option value="NIT">
                Número de identificación tributaria (NIT)
              </option>

              <option value="TI">
                Tarjeta de identidad (TI)
              </option>

              <option value="CE">
                Cédula de extranjería (CE)
              </option>

              <option value="PAS">
                Pasaporte (PAS)
              </option>

              <option value="PEP">
                Permiso especial de permanencia (PEP)
              </option>

              <option value="PPT">
                Permiso por protección temporal (PPT)
              </option>

              <option value="DNI">
                Documento nacional de identidad (DNI)
              </option>

              <option value="OTRO">
                Otro
              </option>

            </select>

          </div>

          {/* =================================================
              NUMERO DOCUMENTO
          ================================================= */}

          <div style={{ marginBottom: '15px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Número de documento *
            </label>

            <input
              type="text"
              name="numero_documento"
              value={formulario.numero_documento}
              onChange={handleChange}
              placeholder="Número de documento"
              required
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />

          </div>

          {/* =================================================
              NOMBRE
          ================================================= */}

          <div style={{ marginBottom: '15px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Nombre *
            </label>

            <input
              type="text"
              name="nombre"
              value={formulario.nombre}
              onChange={handleChange}
              placeholder="Nombre"
              required
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />

          </div>

          {/* =================================================
              APELLIDO
          ================================================= */}

          <div style={{ marginBottom: '15px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Apellido
            </label>

            <input
              type="text"
              name="apellido"
              value={formulario.apellido}
              onChange={handleChange}
              placeholder="Apellido"
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />

          </div>

          {/* =================================================
              TELEFONO
          ================================================= */}

          <div style={{ marginBottom: '15px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Teléfono
            </label>

            <input
              type="text"
              name="telefono"
              value={formulario.telefono}
              onChange={handleChange}
              placeholder="Número de teléfono"
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />

          </div>

          {/* =================================================
              CORREO
          ================================================= */}

          <div style={{ marginBottom: '15px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Correo electrónico
            </label>

            <input
              type="email"
              name="correo"
              value={formulario.correo}
              onChange={handleChange}
              placeholder="correo@ejemplo.com"
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />

          </div>

          {/* =================================================
              DIRECCION
          ================================================= */}

          <div style={{ marginBottom: '20px' }}>

            <label
              style={{
                display: 'block',
                fontWeight: 'bold',
                marginBottom: '5px'
              }}
            >
              Dirección
            </label>

            <input
              type="text"
              name="direccion"
              value={formulario.direccion}
              onChange={handleChange}
              placeholder="Dirección"
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />

          </div>

          {/* =================================================
              BOTONES
          ================================================= */}

          <div
            style={{
              display: 'flex',
              gap: '10px'
            }}
          >

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                flex: 1,
                padding: '12px',
                border: '1px solid #ccc',
                borderRadius: '8px',
                backgroundColor: '#fff',
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: '#2563eb',
                color: '#fff',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              {loading
                ? 'Guardando...'
                : 'Guardar cliente'}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
};

export default ClientFormModal;