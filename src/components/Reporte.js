import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient";
import "./Reporte.css";
import QZTrayService from "../services/QZTrayService";
import * as XLSX from "xlsx";

// ➕ Calcula los estados de forma independiente (un producto puede tener varios)
const calcularFlags = (p) => {
    const bodega = Number(p.stock_bodega ?? 0);
    const minimo = Number(p.stock_minimo_bodega ?? 0);
    const aTraer = Number(p.cantidad_a_traer ?? 0);

    return {
        trasladar: aTraer > 0,
        agotado: bodega <= 0,
        comprar: bodega > 0 && bodega < minimo,
    };
};

const Reporte = () => {
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    // Filtros
    const [mostrarFiltros, setMostrarFiltros] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [tipoFiltro, setTipoFiltro] = useState("TODOS"); // TODOS | TRASLADAR | COMPRAR | AGOTADO

    // Cargar información
    const cargarReporte = async () => {
                try {
            setCargando(true);
            setError("");

            const tamanoBloque = 1000;
            const todos = [];
            let desde = 0;

            while (true) {
                const { data, error } = await supabase
                    .from("inventario_abastecimiento")
                    .select("*")
                    .order("name", { ascending: true })
                    .order("id", { ascending: true }) // desempate para que los bloques no se repitan ni se salten
                    .range(desde, desde + tamanoBloque - 1);

                if (error) {
                    throw error;
                }

                const bloque = data || [];
                todos.push(...bloque);

                // Si llegaron menos de 1000, ya no hay más
                if (bloque.length < tamanoBloque) {
                    break;
                }

                desde += tamanoBloque;
            }

            console.log("📦 Reporte cargado:", todos.length);
            setProductos(todos);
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

    // ➕ Solo productos que requieren acción (trasladar, agotado o comprar) + flags
    const productosReporte = useMemo(() => {
        return productos
            .map((p) => ({ ...p, flags: calcularFlags(p) }))
            .filter((p) => p.flags.trasladar || p.flags.agotado || p.flags.comprar)
            .sort((a, b) => {
                // prioridad: agotados, luego trasladar, luego comprar; después por nombre
                const prioridad = (x) =>
                    x.flags.agotado ? 0 : x.flags.trasladar ? 1 : 2;
                const diff = prioridad(a) - prioridad(b);
                if (diff !== 0) return diff;
                return String(a.description || a.name || "").localeCompare(
                    String(b.description || b.name || "")
                );
            });
    }, [productos]);

    // Filtrar productos del reporte
    const productosFiltrados = useMemo(() => {
        const texto = busqueda.toLowerCase().trim();

        return productosReporte.filter((producto) => {
            const coincideBusqueda =
                texto === "" ||
                String(producto.name || "").toLowerCase().includes(texto) ||
                String(producto.description || "").toLowerCase().includes(texto) ||
                String(producto.code || "").toLowerCase().includes(texto);

            const coincideTipo =
                tipoFiltro === "TODOS" ||
                (tipoFiltro === "TRASLADAR" && producto.flags.trasladar) ||
                (tipoFiltro === "COMPRAR" && producto.flags.comprar) ||
                (tipoFiltro === "AGOTADO" && producto.flags.agotado);

            return coincideBusqueda && coincideTipo;
        });
    }, [productosReporte, busqueda, tipoFiltro]);

    // Estadísticas (sobre todo el reporte, no sobre el filtro activo)
    const estadisticas = useMemo(() => {
        return {
            total: productosReporte.length,
            trasladar: productosReporte.filter((p) => p.flags.trasladar).length,
            comprar: productosReporte.filter((p) => p.flags.comprar).length,
            agotados: productosReporte.filter((p) => p.flags.agotado).length,
            unidadesATraer: productosReporte.reduce(
                (total, p) => total + Number(p.cantidad_a_traer || 0),
                0
            ),
        };
    }, [productosReporte]);

    // ➕ Texto de estados para imprimir
    const textoEstados = (p) => {
        const estados = [];
        if (p.flags.agotado) estados.push("AGOTADO");
        if (p.flags.trasladar) estados.push("TRASLADAR");
        if (p.flags.comprar) estados.push("COMPRAR");
        return estados.join(" / ");
    };

    const imprimirReporte = async () => {
        try {
            if (productosFiltrados.length === 0) {
                alert("No hay productos para imprimir.");
                return;
            }

            const titulos = {
                TODOS: "GENERAL",
                TRASLADAR: "PARA TRASLADAR",
                COMPRAR: "POR COMPRAR",
                AGOTADO: "AGOTADOS",
            };

            let ticket = "";

            // Inicializar impresora
            ticket += "\x1B\x40";

            // Centrar
            ticket += "\x1B\x61\x01";

            ticket += "DETALLES WISSI\n";
            ticket += "REPORTE DE ABASTECIMIENTO\n";
            ticket += `${titulos[tipoFiltro]}\n`;
            ticket += `${new Date().toLocaleString("es-CO")}\n`;
            ticket += "==============================\n";

            // Alinear a la izquierda
            ticket += "\x1B\x61\x00";

            ticket += `Productos: ${productosFiltrados.length}\n`;
            ticket += `Unidades a traer: ${productosFiltrados.reduce(
                (t, p) => t + Number(p.cantidad_a_traer || 0),
                0
            )}\n`;
            ticket += "==============================\n";

            for (let i = 0; i < productosFiltrados.length; i++) {
                const producto = productosFiltrados[i];

                ticket += `Producto: ${producto.description || producto.name || "-"}\n`;
                ticket += `Codigo: ${producto.code || "-"}\n`;
                ticket += `Bodega: ${producto.stock_bodega ?? 0}\n`;
                ticket += `A traer: ${producto.cantidad_a_traer ?? 0}\n`;
                ticket += `Estado: ${textoEstados(producto)}\n`;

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

            alert(error.message || "No fue posible imprimir el reporte.");
        }
    };

        // ➕ Exportar a Excel lo que se ve en el reporte (con filtros aplicados)
    const exportarExcel = () => {
        if (productosFiltrados.length === 0) {
            alert("No hay productos para exportar.");
            return;
        }

        const titulos = {
            TODOS: "General",
            TRASLADAR: "Trasladar",
            COMPRAR: "Por comprar",
            AGOTADO: "Agotados",
        };

        const filas = productosFiltrados.map((p) => ({
            Producto: p.description || p.name || "",
            Código: p.code || "",
            Tienda: Number(p.stock_tienda ?? 0),
            Bodega: Number(p.stock_bodega ?? 0),
            Objetivo: Number(p.stock_objetivo_tienda ?? 0),
            "A traer": Number(p.cantidad_a_traer ?? 0),
            Faltante: Number(p.faltante_bodega ?? 0),
            Estado: textoEstados(p),
        }));

        const hoja = XLSX.utils.json_to_sheet(filas);

        hoja["!cols"] = [
            { wch: 45 }, { wch: 16 }, { wch: 10 }, { wch: 10 },
            { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 28 },
        ];

        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, "Reporte");

        const fecha = new Date().toISOString().slice(0, 10);
        XLSX.writeFile(
            libro,
            `reporte_abastecimiento_${titulos[tipoFiltro]}_${fecha}.xlsx`
        );
    };

    // Limpiar filtros
    const limpiarFiltros = () => {
        setBusqueda("");
        setTipoFiltro("TODOS");
    };

    // ➕ Estilos para tarjetas que actúan como filtro
    const estiloTarjeta = (tipo) => ({
        cursor: "pointer",
        outline: tipoFiltro === tipo ? "2px solid #2563eb" : "none",
        outlineOffset: "2px",
    });

    return (
        <div className="reporte-container">

            {/* ENCABEZADO */}
            <div className="reporte-header">
                <div>
                    <span className="reporte-subtitulo">GESTIÓN DE INVENTARIO</span>

                    <h1 className="reporte-titulo">
                        Reporte de abastecimiento
                    </h1>

                    <p className="reporte-descripcion">
                        Productos por trasladar a la tienda, por comprar y agotados.
                    </p>
                </div>

                <div className="reporte-header-actions">
                    <button
                        className={`btn-filtros ${mostrarFiltros ? "activo" : ""}`}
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
                        className="btn-actualizar"
                        onClick={exportarExcel}
                        disabled={cargando || productosFiltrados.length === 0}
                    >
                        📥 Exportar Excel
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

            {/* TARJETAS (clic para filtrar) */}
            <div className="estadisticas-grid">

                <div
                    className="estadistica-card"
                    style={estiloTarjeta("TODOS")}
                    onClick={() => setTipoFiltro("TODOS")}
                >
                    <div className="estadistica-icono icono-total">📋</div>
                    <div>
                        <span className="estadistica-label">En el reporte</span>
                        <strong className="estadistica-valor">
                            {estadisticas.total}
                        </strong>
                    </div>
                </div>

                <div
                    className="estadistica-card"
                    style={estiloTarjeta("TRASLADAR")}
                    onClick={() => setTipoFiltro("TRASLADAR")}
                >
                    <div className="estadistica-icono icono-traslado">🚚</div>
                    <div>
                        <span className="estadistica-label">Trasladar</span>
                        <strong className="estadistica-valor">
                            {estadisticas.trasladar}
                        </strong>
                    </div>
                </div>

                <div
                    className="estadistica-card"
                    style={estiloTarjeta("COMPRAR")}
                    onClick={() => setTipoFiltro("COMPRAR")}
                >
                    <div className="estadistica-icono icono-comprar">🛒</div>
                    <div>
                        <span className="estadistica-label">Por comprar</span>
                        <strong className="estadistica-valor">
                            {estadisticas.comprar}
                        </strong>
                    </div>
                </div>

                <div
                    className="estadistica-card"
                    style={estiloTarjeta("AGOTADO")}
                    onClick={() => setTipoFiltro("AGOTADO")}
                >
                    <div className="estadistica-icono icono-agotado">⚠️</div>
                    <div>
                        <span className="estadistica-label">Agotados</span>
                        <strong className="estadistica-valor">
                            {estadisticas.agotados}
                        </strong>
                    </div>
                </div>

                <div className="estadistica-card">
                    <div className="estadistica-icono icono-unidades">↗</div>
                    <div>
                        <span className="estadistica-label">Unidades a traer</span>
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

                        <button className="btn-limpiar" onClick={limpiarFiltros}>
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
                            <label>Mostrar</label>

                            <select
                                value={tipoFiltro}
                                onChange={(e) => setTipoFiltro(e.target.value)}
                            >
                                <option value="TODOS">Todo el reporte</option>
                                <option value="TRASLADAR">Trasladar a tienda</option>
                                <option value="COMPRAR">Por comprar</option>
                                <option value="AGOTADO">Agotados</option>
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
                        <h2>Detalle del reporte</h2>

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
                            {productosReporte.length === 0 ? "✅" : "🔎"}
                        </div>

                        <h3>
                            {productosReporte.length === 0
                                ? "Todo el inventario está en orden"
                                : "No se encontraron productos"}
                        </h3>

                        <p>
                            {productosReporte.length === 0
                                ? "No hay productos por trasladar, comprar ni agotados."
                                : "Intenta cambiar los filtros de búsqueda."}
                        </p>

                        {productosReporte.length > 0 && (
                            <button
                                className="btn-limpiar-principal"
                                onClick={limpiarFiltros}
                            >
                                Limpiar filtros
                            </button>
                        )}
                    </div>

                ) : (

                    <div className="tabla-wrapper">

                        <table className="tabla-reporte">

                            <thead>
                                <tr>
                                    <th>Producto</th>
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

                                    <tr key={producto.id || index}>

                                        {/* ➕ Producto: descripción completa + código (sin ID) */}
                                        <td
                                            style={{
                                                minWidth: 240,
                                                maxWidth: "none",
                                                whiteSpace: "normal",
                                            }}
                                        >
                                            <div
                                                className="producto-info"
                                                style={{ maxWidth: "none", width: "100%" }}
                                            >
                                                <div style={{ minWidth: 0, maxWidth: "none" }}>
                                                    <strong
                                                        style={{
                                                            display: "block",
                                                            whiteSpace: "normal",
                                                            overflow: "visible",
                                                            textOverflow: "clip",
                                                            WebkitLineClamp: "unset",
                                                            maxWidth: "none",
                                                            maxHeight: "none",
                                                            wordBreak: "break-word",
                                                            lineHeight: 1.3,
                                                        }}
                                                    >
                                                        {producto.description || producto.name || "Sin nombre"}
                                                    </strong>

                                                    <span
                                                        style={{
                                                            display: "block",
                                                            marginTop: 2,
                                                            fontSize: 12,
                                                            color: "#6b7280",
                                                            whiteSpace: "normal",
                                                            overflow: "visible",
                                                            textOverflow: "clip",
                                                        }}
                                                    >
                                                        Código: {producto.code || "-"}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <strong>{producto.stock_tienda ?? 0}</strong>
                                        </td>

                                        <td>
                                            <strong>{producto.stock_bodega ?? 0}</strong>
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
                                                <span className="sin-faltante">0</span>
                                            )}
                                        </td>

                                        {/* Varios estados a la vez */}
                                        <td>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    flexWrap: "wrap",
                                                    gap: 6,
                                                }}
                                            >
                                                {producto.flags.agotado && (
                                                    <span className="estado estado-agotado">
                                                        <span className="estado-punto"></span>
                                                        AGOTADO
                                                    </span>
                                                )}

                                                {producto.flags.trasladar && (
                                                    <span className="estado estado-trasladar">
                                                        <span className="estado-punto"></span>
                                                        TRASLADAR
                                                    </span>
                                                )}

                                                {producto.flags.comprar && (
                                                    <span className="estado estado-comprar">
                                                        <span className="estado-punto"></span>
                                                        COMPRAR
                                                    </span>
                                                )}
                                            </div>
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
