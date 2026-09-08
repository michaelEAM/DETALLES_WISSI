import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient";
import "./Reporte.css";
import QZTrayService from "../services/QZTrayService";

const Reporte = () => {
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    // Filtros
    const [mostrarFiltros, setMostrarFiltros] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [estadoFiltro, setEstadoFiltro] = useState("TODOS");
    const [ubicacionFiltro, setUbicacionFiltro] = useState("TODOS");


const imprimirReporte = async () => {
    try {
        if (productosFiltrados.length === 0) {
            alert("No hay productos para imprimir.");
            return;
        }

        let ticket = "";

        // Inicializar impresora
        ticket += "\x1B\x40";

        // Centrar
        ticket += "\x1B\x61\x01";

        ticket += "DETALLES WISSI\n";
        ticket += "REPORTE DE ABASTECIMIENTO\n";
        ticket += "==============================\n";

        // Alinear a la izquierda
        ticket += "\x1B\x61\x00";

        ticket += `Productos: ${productosFiltrados.length}\n`;
        ticket += "==============================\n";

        for (let i = 0; i < productosFiltrados.length; i++) {
            const producto = productosFiltrados[i];

            ticket += `Producto: ${producto.description || "-"}\n`;
            ticket += `Codigo: ${producto.code || "-"}\n`;
            ticket += `A traer: ${producto.cantidad_a_traer ?? 0}\n`;

            ticket += "------------------------------\n";
        }

        ticket += "\n";

        // Centrar mensaje final
        ticket += "\x1B\x61\x01";
        ticket += "Fin del reporte\n";

        // Avanzar papel
        ticket += "\n\n\n";

        // Cortar papel
        ticket += "\x1D\x56\x00";

        await QZTrayService.imprimir(ticket);

        alert("Reporte enviado a la impresora correctamente.");

    } catch (error) {
        console.error("Error imprimiendo reporte:", error);

        alert(
            error.message ||
            "No fue posible imprimir el reporte."
        );
    }
};

    // Cargar información
    const cargarReporte = async () => {
        try {
            setCargando(true);
            setError("");

            const { data, error } = await supabase
                .from("inventario_abastecimiento")
                .select("*")
                .order("name", { ascending: true });

            if (error) {
                throw error;
            }

            setProductos(data || []);
        } catch (err) {
            console.error("Error cargando reporte:", err);
            setError("No fue posible cargar el reporte.");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarReporte();
    }, []);


    // Filtrar productos
    const productosFiltrados = useMemo(() => {
        return productos.filter((producto) => {
            const texto = busqueda.toLowerCase().trim();

            const coincideBusqueda =
                texto === "" ||
                String(producto.name || "")
                    .toLowerCase()
                    .includes(texto) ||
                String(producto["code"] || "")
                    .toLowerCase()
                    .includes(texto);

            const coincideEstado =
                estadoFiltro === "TODOS" ||
                producto.estado_abastecimiento === estadoFiltro;

            const coincideUbicacion =
                ubicacionFiltro === "TODOS" ||
                producto.ubicacion === ubicacionFiltro;

            return coincideBusqueda && coincideEstado && coincideUbicacion;
        });
    }, [productos, busqueda, estadoFiltro, ubicacionFiltro]);

    // Estadísticas
    const estadisticas = useMemo(() => {
        const total = productos.length;

        const trasladar = productos.filter(
            (p) => p.estado_abastecimiento === "TRASLADAR A TIENDA"
        ).length;

        const comprar = productos.filter(
            (p) => p.estado_abastecimiento === "COMPRAR"
        ).length;

        const agotados = productos.filter(
            (p) => p.estado_abastecimiento === "AGOTADO"
        ).length;

        const unidadesATraer = productos.reduce(
            (total, producto) =>
                total + Number(producto.cantidad_a_traer || 0),
            0
        );

        return {
            total,
            trasladar,
            comprar,
            agotados,
            unidadesATraer,
        };
    }, [productos]);

    // Limpiar filtros
    const limpiarFiltros = () => {
        setBusqueda("");
        setEstadoFiltro("TODOS");
        setUbicacionFiltro("TODOS");
    };

    // Clase visual para el estado
    const obtenerClaseEstado = (estado) => {
        switch (estado) {
            case "NORMAL":
                return "estado estado-normal";

            case "TRASLADAR A TIENDA":
                return "estado estado-trasladar";

            case "COMPRAR":
                return "estado estado-comprar";

            case "AGOTADO":
                return "estado estado-agotado";

            default:
                return "estado";
        }
    };

    return (
        <div className="reporte-container">

            {/* ENCABEZADO */}
            <div className="reporte-header">
                <div>
                    <span className="reporte-subtitulo">GESTIÓN DE INVENTARIO</span>

                    <h1 className="reporte-titulo">
                        Reportes
                    </h1>

                    <p className="reporte-descripcion">
                        Consulta y analiza el estado de abastecimiento de tus productos.
                    </p>
                </div>

                <div className="reporte-header-actions">
                    <button
                        className={`btn-filtros ${mostrarFiltros ? "activo" : ""
                            }`}
                        onClick={() => setMostrarFiltros(!mostrarFiltros)}
                    >
                        <span>☰</span>
                        Filtros
                    </button>

                    <button
                        className="btn-actualizar"
                        onClick={cargarReporte}
                        disabled={cargando}
                    >
                        <span className={cargando ? "girando" : ""}>↻</span>
                        Actualizar
                    </button>

                    <button
                        className="btn-imprimir"
                        onClick={imprimirReporte}
                        disabled={cargando || productosFiltrados.length === 0}
                    >
                        🖨️ Imprimir reporte
                    </button>
                </div>
            </div>

            {/* TARJETAS */}
            <div className="estadisticas-grid">

                <div className="estadistica-card">
                    <div className="estadistica-icono icono-total">
                        📦
                    </div>

                    <div>
                        <span className="estadistica-label">
                            Productos
                        </span>

                        <strong className="estadistica-valor">
                            {estadisticas.total}
                        </strong>
                    </div>
                </div>

                <div className="estadistica-card">
                    <div className="estadistica-icono icono-traslado">
                        🚚
                    </div>

                    <div>
                        <span className="estadistica-label">
                            Trasladar
                        </span>

                        <strong className="estadistica-valor">
                            {estadisticas.trasladar}
                        </strong>
                    </div>
                </div>

                <div className="estadistica-card">
                    <div className="estadistica-icono icono-comprar">
                        🛒
                    </div>

                    <div>
                        <span className="estadistica-label">
                            Por comprar
                        </span>

                        <strong className="estadistica-valor">
                            {estadisticas.comprar}
                        </strong>
                    </div>
                </div>

                <div className="estadistica-card">
                    <div className="estadistica-icono icono-agotado">
                        ⚠️
                    </div>

                    <div>
                        <span className="estadistica-label">
                            Agotados
                        </span>

                        <strong className="estadistica-valor">
                            {estadisticas.agotados}
                        </strong>
                    </div>
                </div>

                <div className="estadistica-card">
                    <div className="estadistica-icono icono-unidades">
                        ↗
                    </div>

                    <div>
                        <span className="estadistica-label">
                            Unidades a traer
                        </span>

                        <strong className="estadistica-valor">
                            {estadisticas.unidadesATraer}
                        </strong>
                    </div>
                </div>

            </div>

            {/* PANEL DE FILTROS */}
            {mostrarFiltros && (
                <div className="filtros-panel">

                    <div className="filtros-header">
                        <div>
                            <h3>Filtros de búsqueda</h3>
                            <p>
                                Personaliza la información que deseas consultar.
                            </p>
                        </div>

                        <button
                            className="btn-limpiar"
                            onClick={limpiarFiltros}
                        >
                            Limpiar filtros
                        </button>
                    </div>

                    <div className="filtros-grid">

                        <div className="filtro-grupo">
                            <label>Buscar producto</label>

                            <div className="input-busqueda">
                                <span>🔍</span>

                                <input
                                    type="text"
                                    placeholder="Nombre o código..."
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="filtro-grupo">
                            <label>Estado</label>

                            <select
                                value={estadoFiltro}
                                onChange={(e) => setEstadoFiltro(e.target.value)}
                            >
                                <option value="TODOS">Todos los estados</option>
                                <option value="NORMAL">Normal</option>
                                <option value="TRASLADAR A TIENDA">
                                    Trasladar a tienda
                                </option>
                                <option value="COMPRAR">
                                    Por comprar
                                </option>
                                <option value="AGOTADO">
                                    Agotado
                                </option>
                            </select>
                        </div>

                        <div className="filtro-grupo">
                            <label>Ubicación</label>

                            <select
                                value={ubicacionFiltro}
                                onChange={(e) => setUbicacionFiltro(e.target.value)}
                            >
                                <option value="TODOS">Todas las ubicaciones</option>
                                <option value="tienda">Tienda</option>
                                <option value="bodega">Bodega</option>
                            </select>
                        </div>

                    </div>
                </div>
            )}

            {/* MENSAJE DE ERROR */}
            {error && (
                <div className="reporte-error">
                    ⚠️ {error}
                </div>
            )}

            {/* TABLA */}
            <div className="reporte-card">

                <div className="tabla-header">

                    <div>
                        <h2>
                            Abastecimiento de productos
                        </h2>

                        <p>
                            {productosFiltrados.length} productos encontrados
                        </p>
                    </div>

                    <div className="resultado-contador">
                        {productosFiltrados.length}
                    </div>

                </div>

                {cargando ? (
                    <div className="reporte-loading">
                        <div className="spinner"></div>
                        <p>Cargando información...</p>
                    </div>
                ) : productosFiltrados.length === 0 ? (

                    <div className="reporte-vacio">
                        <div className="vacio-icono">
                            🔎
                        </div>

                        <h3>
                            No se encontraron productos
                        </h3>

                        <p>
                            Intenta cambiar los filtros de búsqueda.
                        </p>

                        <button
                            className="btn-limpiar-principal"
                            onClick={limpiarFiltros}
                        >
                            Limpiar filtros
                        </button>
                    </div>

                ) : (

                    <div className="tabla-wrapper">

                        <table className="tabla-reporte">

                            <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th>Código</th>
                                    <th>Tienda</th>
                                    <th>Bodega</th>
                                    <th>Objetivo</th>
                                    <th>A traer</th>
                                    <th>Faltante</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>

                            <tbody>

                                {productosFiltrados.map((producto, index) => (

                                    <tr key={producto["id"] || index}>

                                        <td>
                                            <div className="producto-info">


                                                <div>
                                                    <strong>
                                                        {producto.description || "Sin nombre"}
                                                    </strong>

                                                    <span>
                                                        ID: {producto["id"] || "-"}
                                                    </span>
                                                </div>

                                            </div>
                                        </td>

                                        <td>
                                            <span className="codigo-producto">
                                                {producto["code"] || "-"}
                                            </span>
                                        </td>

                                        <td>
                                            <strong>
                                                {producto.stock_tienda ?? 0}
                                            </strong>
                                        </td>

                                        <td>
                                            <strong>
                                                {producto.stock_bodega ?? 0}
                                            </strong>
                                        </td>

                                        <td>
                                            <span className="objetivo">
                                                {producto.stock_objetivo_tienda ?? 0}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="cantidad-destacada">
                                                {producto.cantidad_a_traer ?? 0}
                                            </span>
                                        </td>

                                        <td>
                                            {Number(producto.faltante_bodega || 0) > 0 ? (
                                                <span className="faltante">
                                                    {producto.faltante_bodega}
                                                </span>
                                            ) : (
                                                <span className="sin-faltante">
                                                    0
                                                </span>
                                            )}
                                        </td>

                                        <td>
                                            <span
                                                className={obtenerClaseEstado(
                                                    producto.estado_abastecimiento
                                                )}
                                            >
                                                <span className="estado-punto"></span>

                                                {producto.estado_abastecimiento ||
                                                    "SIN ESTADO"}
                                            </span>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
};



export default Reporte;

