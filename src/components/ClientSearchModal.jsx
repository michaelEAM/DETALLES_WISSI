import React, { useEffect, useState } from 'react';
import { buscarClientes } from '../services/SupabaseService';

const ClientSearchModal = ({
    isOpen,
    onClose,
    onSelect,
    onCreateClient
}) => {

    const [busqueda, setBusqueda] = useState('');
    const [clientes, setClientes] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            cargarClientes('');
        }
    }, [isOpen]);

    const cargarClientes = async (texto = '') => {
        try {
            setLoading(true);

            const resultado = await buscarClientes(texto);

            setClientes(resultado || []);

        } catch (error) {
            console.error('Error buscando clientes:', error);
            setClientes([]);
        } finally {
            setLoading(false);
        }
    };

    const handleBuscar = async (e) => {
        const texto = e.target.value;

        setBusqueda(texto);

        await cargarClientes(texto);
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,0.5)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 9999
            }}
        >

            <div
                style={{
                    backgroundColor: '#fff',
                    width: '90%',
                    maxWidth: '600px',
                    maxHeight: '80vh',
                    borderRadius: '12px',
                    padding: '20px',
                    overflow: 'auto'
                }}
            >

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '20px'
                    }}
                >

                    <h2 style={{ margin: 0 }}>
                        Buscar cliente
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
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

                <input
                    type="text"
                    value={busqueda}
                    onChange={handleBuscar}
                    placeholder="Buscar por nombre, documento o teléfono..."
                    autoFocus
                    style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #ccc',
                        borderRadius: '8px',
                        marginBottom: '15px',
                        boxSizing: 'border-box'
                    }}
                />

                <button
                    type="button"
                    onClick={onCreateClient}
                    style={{
                        width: '100%',
                        padding: '12px',
                        marginBottom: '15px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        backgroundColor: '#2563eb',
                        color: '#fff',
                        fontWeight: 'bold'
                    }}
                >
                    + Crear nuevo cliente
                </button>

                {loading && (
                    <p style={{ textAlign: 'center' }}>
                        Buscando clientes...
                    </p>
                )}

                {!loading && clientes.length === 0 && (
                    <p style={{ textAlign: 'center', color: '#666' }}>
                        No se encontraron clientes.
                    </p>
                )}

                {!loading && clientes.map((cliente) => (

                    <div
                        key={cliente.id}
                        onClick={() => onSelect(cliente)}
                        style={{
                            padding: '14px',
                            border: '1px solid #ddd',
                            borderRadius: '8px',
                            marginBottom: '10px',
                            cursor: 'pointer'
                        }}
                    >

                        <strong>
                            {cliente.nombre}
                        </strong>

                        {cliente.numero_documento && (
                            <div>
                                Documento: {cliente.numero_documento}
                            </div>
                        )}

                        {cliente.telefono && (
                            <div>
                                Teléfono: {cliente.telefono}
                            </div>
                        )}

                       {cliente.correo && (
  <div>
    Correo: {cliente.correo}
  </div>
)}

                    </div>

                ))}

            </div>

        </div>
    );
};

export default ClientSearchModal;