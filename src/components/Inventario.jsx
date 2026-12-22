import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import './Inventario.css';
import { ajustarInventarioFisico } from '../services/SupabaseService';
import * as XLSX from 'xlsx';

/* ============================================================
   IMAGEN POR DEFECTO
   No depende de Internet ni de via.placeholder.com
============================================================ */

const IMAGEN_DEFAULT =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
            <rect width="300" height="300" fill="#f1f5f9"/>
            <rect x="75" y="75" width="150" height="150" rx="16" fill="#e2e8f0"/>
            <path d="M105 190 L140 150 L165 175 L185 155 L215 190 Z"
                  fill="#94a3b8"/>
            <circle cx="145" cy="130" r="14" fill="#94a3b8"/>
            <text x="150" y="245"
                  text-anchor="middle"
                  font-family="Arial, sans-serif"
                  font-size="18"
                  fill="#64748b">
                Sin imagen
            </text>
        </svg>
    `);

const CLAVE_INVENTARIO = 'WISSI2026';

function Inventario() {

    const [productos, setProductos] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [ubicacion, setUbicacion] = useState('bodega');

    const [cantidadesFisicas, setCantidadesFisicas] = useState({});

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const [filtroEstado, setFiltroEstado] = useState('todos');


    /* ============================================================
       RECUPERAR PROGRESO AL ABRIR INVENTARIO
    ============================================================ */

    useEffect(() => {

        try {

            const guardado =
                localStorage.getItem(CLAVE_INVENTARIO);

            if (!guardado) {
                return;
            }

            const progreso = JSON.parse(guardado);

            if (progreso && progreso[ubicacion]) {

                setCantidadesFisicas(
                    progreso[ubicacion]
                );

            }

            console.log(
                '✅ Progreso de inventario recuperado:',
                ubicacion
            );

        } catch (error) {

            console.error(
                '❌ Error recuperando progreso del inventario:',
                error
            );

        }

    }, [ubicacion]);


    /* ============================================================
       GUARDAR INVENTARIO EN SUPABASE
    ============================================================ */

    const verificarClaveYGuardar = async () => {

        const clave = window.prompt(
            '🔐 Ingrese la clave para guardar el inventario:'
        );

        /* Canceló */

        if (clave === null) {
            return;
        }

        /* Clave incorrecta */

        if (clave !== CLAVE_INVENTARIO) {

            alert(
                '❌ Clave incorrecta.\n\n' +
                'El inventario NO fue modificado.'
            );

            return;
        }

        try {

            setCargando(true);

            console.log('=================================');
            console.log('GUARDANDO INVENTARIO REAL');
            console.log('=================================');

            console.log(
                'Ubicación:',
                ubicacion
            );

            console.log(
                'Cantidades físicas:',
                cantidadesFisicas
            );

            let productosGuardados = 0;


            /* ====================================================
               RECORRER PRODUCTOS CONTADOS
            ==================================================== */

            for (
                const [
                    productId,
                    cantidadFisica
                ] of Object.entries(cantidadesFisicas)
            ) {

                /* No guardar campos vacíos */

                if (
                    cantidadFisica === '' ||
                    cantidadFisica === null ||
                    cantidadFisica === undefined
                ) {
                    continue;
                }

                const cantidad =
                    Number(cantidadFisica);

                /* Validar cantidad */

                if (
                    !Number.isFinite(cantidad) ||
                    cantidad < 0
                ) {

                    throw new Error(
                        `Cantidad inválida para el producto ${productId}.`
                    );

                }

                console.log(
                    '📦 Ajustando producto:',
                    productId,
                    'Cantidad física:',
                    cantidad,
                    'Ubicación:',
                    ubicacion
                );


                /* =================================================
                   GUARDAR EN SUPABASE
                ================================================= */

                await ajustarInventarioFisico(
                    productId,
                    cantidad,
                    ubicacion
                );

                productosGuardados++;

            }


            /* ====================================================
               LIMPIAR PROGRESO LOCAL
            ==================================================== */

            localStorage.removeItem(
                CLAVE_INVENTARIO
            );

            setCantidadesFisicas({});


            /* ====================================================
               RECARGAR PRODUCTOS
            ==================================================== */

            await cargarProductos();


            /* ====================================================
               MENSAJE FINAL
            ==================================================== */

            alert(
                '✅ INVENTARIO GUARDADO CORRECTAMENTE\n\n' +
                `Productos actualizados: ${productosGuardados}\n` +
                `Ubicación: ${ubicacion === 'bodega'
                    ? 'Bodega'
                    : 'Tienda'
                }\n\n` +
                'Los cambios fueron guardados en Supabase y registrados en movimientos.'
            );

        } catch (error) {

            console.error(
                '❌ Error guardando inventario:',
                error
            );

            alert(
                '❌ NO SE PUDO GUARDAR EL INVENTARIO\n\n' +
                (error?.message ||
                    'Ocurrió un error inesperado.')
            );

        } finally {

            setCargando(false);

        }

    };


    /* ============================================================
       GUARDAR AUTOMÁTICAMENTE CADA CAMBIO
    ============================================================ */

    useEffect(() => {

        try {

            const guardado =
                localStorage.getItem(
                    CLAVE_INVENTARIO
                );

            let progreso = {
                tienda: {},
                bodega: {}
            };

            if (guardado) {

                try {

                    progreso =
                        JSON.parse(guardado);

                } catch {

                    progreso = {
                        tienda: {},
                        bodega: {}
                    };

                }

            }

            /* Asegurar estructura */

            if (!progreso.tienda) {
                progreso.tienda = {};
            }

            if (!progreso.bodega) {
                progreso.bodega = {};
            }


            /* Guardar cantidades de ubicación actual */

            progreso[ubicacion] =
                cantidadesFisicas;


            localStorage.setItem(
                CLAVE_INVENTARIO,
                JSON.stringify(progreso)
            );


            console.log(
                `💾 Progreso guardado automáticamente: ${ubicacion}`
            );

        } catch (error) {

            console.error(
                '❌ Error guardando progreso del inventario:',
                error
            );

        }

    }, [
        cantidadesFisicas,
        ubicacion
    ]);


    /* ============================================================
       CARGAR PRODUCTOS
    ============================================================ */

    useEffect(() => {

        cargarProductos();

    }, []);


    const cargarProductos = async () => {

        try {

            setCargando(true);
            setError('');


            const tamanoBloque = 1000;
            const todos = [];
            let desde = 0;

            while (true) {

                const { data, error } = await supabase
                    .from('products')
                    .select(`
                        id,
                        name,
                        description,
                        code,
                        price,
                        stock,
                        stock_tienda,
                        stock_bodega,
                        image_url
                    `)
                    .order('name', { ascending: true })
                    .order('id', { ascending: true }) // desempate: evita repetidos o saltados entre bloques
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

            if (error) {
                throw error;
            }


           setProductos(todos); 

        } catch (err) {

            console.error(
                '❌ Error cargando productos:',
                err
            );

            setError(
                'No fue posible cargar los productos.'
            );

        } finally {

            setCargando(false);

        }

    };


    /* ============================================================
       STOCK SEGÚN UBICACIÓN
    ============================================================ */

    const obtenerStockSistema = (producto) => {

        if (ubicacion === 'bodega') {

            return Number(
                producto.stock_bodega || 0
            );

        }

        return Number(
            producto.stock_tienda || 0
        );

    };


    /* ============================================================
       BÚSQUEDA Y FILTRO
    ============================================================ */

    const productosFiltrados = useMemo(() => {

        const texto =
            busqueda
                .trim()
                .toLowerCase();


        return productos.filter(
            (producto) => {

                const nombre =
                    String(
                        producto.name || ''
                    ).toLowerCase();

                const descripcion =
                    String(
                        producto.description || ''
                    ).toLowerCase();

                const codigo =
                    String(
                        producto.code || ''
                    ).toLowerCase();


                /* =================================================
                   BÚSQUEDA
                ================================================= */

                const coincideBusqueda =
                    !texto ||
                    nombre.includes(texto) ||
                    descripcion.includes(texto) ||
                    codigo.includes(texto);


                /* =================================================
                   UBICACIÓN
                ================================================= */

                let coincideUbicacion =
                    true;


                if (
                    ubicacion === 'tienda'
                ) {

                    coincideUbicacion =
                        Number(
                            producto.stock_tienda || 0
                        ) > 0;

                }


                if (
                    ubicacion === 'bodega'
                ) {

                    coincideUbicacion =
                        Number(
                            producto.stock_bodega || 0
                        ) > 0;

                }

                /* =================================================
                   STOCK SISTEMA
                ================================================= */

                const stockSistema =
                    obtenerStockSistema(
                        producto
                    );


                /* =================================================
                   CANTIDAD FÍSICA
                ================================================= */

                const cantidadFisica =
                    cantidadesFisicas[
                        producto.id
                    ] !== undefined
                        ? Number(
                            cantidadesFisicas[
                            producto.id
                            ]
                        )
                        : null;


                /* =================================================
                   FILTRO ESTADO
                ================================================= */

                let coincideEstado =
                    true;


                if (
                    filtroEstado ===
                    'sin-stock'
                ) {

                    coincideEstado =
                        stockSistema === 0;

                }


                if (
                    filtroEstado ===
                    'revisados'
                ) {

                    coincideEstado =
                        cantidadFisica !== null;

                }


                if (
                    filtroEstado ===
                    'diferencias'
                ) {

                    coincideEstado =
                        cantidadFisica !== null &&
                        cantidadFisica !==
                        stockSistema;

                }


                if (
                    filtroEstado ===
                    'correctos'
                ) {

                    coincideEstado =
                        cantidadFisica !== null &&
                        cantidadFisica ===
                        stockSistema;

                }


                return (
                    coincideBusqueda &&
                    coincideUbicacion &&
                    coincideEstado
                );

            }
        );

    }, [
        productos,
        busqueda,
        ubicacion,
        cantidadesFisicas,
        filtroEstado
    ]);


    /* ============================================================
       CAMBIAR CANTIDAD FÍSICA
    ============================================================ */

    const cambiarCantidadFisica = (
        productoId,
        valor
    ) => {

        if (valor === '') {

            setCantidadesFisicas(
                (prev) => ({
                    ...prev,
                    [productoId]: ''
                })
            );

            return;
        }


        const cantidad =
            Math.max(
                0,
                Number(valor)
            );


        setCantidadesFisicas(
            (prev) => ({
                ...prev,
                [productoId]:
                    Number.isFinite(cantidad)
                        ? cantidad
                        : 0
            })
        );

    };


    /* ============================================================
       DIFERENCIA
    ============================================================ */

    const obtenerDiferencia = (
        producto
    ) => {

        const stockSistema =
            obtenerStockSistema(
                producto
            );


        if (
            cantidadesFisicas[
            producto.id
            ] === undefined ||
            cantidadesFisicas[
            producto.id
            ] === ''
        ) {

            return null;

        }


        const cantidadFisica =
            Number(
                cantidadesFisicas[
                producto.id
                ]
            );


        return (
            cantidadFisica -
            stockSistema
        );

    };


    /* ============================================================
       ESTADÍSTICAS
    ============================================================ */

    const estadisticas = useMemo(() => {

        let revisados = 0;
        let correctos = 0;
        let diferencias = 0;
        let faltantes = 0;
        let sobrantes = 0;


        productos.forEach(
            (producto) => {

                if (
                    cantidadesFisicas[
                    producto.id
                    ] === undefined ||
                    cantidadesFisicas[
                    producto.id
                    ] === ''
                ) {

                    return;

                }


                revisados++;


                const diferencia =
                    obtenerDiferencia(
                        producto
                    );


                if (
                    diferencia === 0
                ) {

                    correctos++;

                }


                if (
                    diferencia !== 0
                ) {

                    diferencias++;

                }


                if (
                    diferencia < 0
                ) {

                    faltantes++;

                }


                if (
                    diferencia > 0
                ) {

                    sobrantes++;

                }

            }
        );


        return {

            total:
                productos.length,

            revisados,

            correctos,

            diferencias,

            faltantes,

            sobrantes

        };

    }, [
        productos,
        cantidadesFisicas,
        ubicacion
    ]);


    /* ============================================================
       LIMPIAR CONTEO
    ============================================================ */

    /* ============================================================
   DESCARGAR INVENTARIO EN EXCEL
============================================================ */

    const descargarExcel = () => {

        const nombreUbicacion =
            ubicacion === 'bodega' ? 'Bodega' : 'Tienda';

        const filas = productos.map((p) => {

            const stockSistema = obtenerStockSistema(p);

            const valorFisico = cantidadesFisicas[p.id];
            const contado =
                valorFisico !== undefined && valorFisico !== '';

            const fisico = contado ? Number(valorFisico) : '';

            return {
                'Código': p.code || '',
                'Nombre': p.name || '',
                'Descripción': p.description || '',
                'Precio': Number(p.price || 0),
                'Stock bodega': Number(p.stock_bodega || 0),
                'Stock tienda': Number(p.stock_tienda || 0),
                'Stock total': Number(p.stock || 0),
                [`Conteo físico (${nombreUbicacion})`]: fisico,
                'Diferencia': contado ? fisico - stockSistema : ''
            };
        });

        const hoja = XLSX.utils.json_to_sheet(filas);

        hoja['!cols'] = [
            { wch: 16 }, { wch: 35 }, { wch: 40 }, { wch: 12 },
            { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 22 }, { wch: 12 }
        ];

        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, 'Inventario');

        const fecha = new Date().toISOString().slice(0, 10);
        XLSX.writeFile(libro, `inventario_${nombreUbicacion}_${fecha}.xlsx`);

    };

    const limpiarConteo = () => {

        const confirmar =
            window.confirm(
                '¿Está seguro de limpiar el conteo actual de esta ubicación?'
            );


        if (!confirmar) {
            return;
        }


        setCantidadesFisicas({});

    };


    /* ============================================================
       MANEJAR ERROR DE IMAGEN
    ============================================================ */

    const manejarErrorImagen = (
        event
    ) => {

        /*
         * Evitamos un ciclo infinito:
         * si la imagen por defecto también fallara,
         * no intentamos volver a cambiarla.
         */

        if (
            event.currentTarget.dataset.defaultImage ===
            'true'
        ) {

            return;

        }


        event.currentTarget.dataset.defaultImage =
            'true';

        event.currentTarget.src =
            IMAGEN_DEFAULT;

    };


    /* ============================================================
       CARGANDO
    ============================================================ */

    if (cargando) {

        return (

            <div className="inventario-container">

                <div className="inventario-loading">

                    <div className="inventario-spinner"></div>

                    <p>
                        Cargando inventario...
                    </p>

                </div>

            </div>

        );

    }


    /* ============================================================
       ERROR
    ============================================================ */

    if (error) {

        return (

            <div className="inventario-container">

                <div className="inventario-error">

                    <span>⚠️</span>

                    <h3>
                        Error al cargar el inventario
                    </h3>

                    <p>
                        {error}
                    </p>

                    <button
                        onClick={
                            cargarProductos
                        }
                    >
                        🔄 Intentar nuevamente
                    </button>

                </div>

            </div>

        );

    }


    /* ============================================================
       RENDER
    ============================================================ */

    return (

        <div className="inventario-container">


            {/* ======================================================
                ENCABEZADO
            ====================================================== */}

            <div className="inventario-header">

                <div className="inventario-title">

                    <div className="inventario-title-icon">
                        📦
                    </div>

                    <div>

                        <h1>
                            Inventario
                        </h1>

                        <p>
                            Control físico de productos de WISSI
                        </p>

                    </div>

                </div>


                <button
                    className="inventario-refresh"
                    onClick={
                        cargarProductos
                    }
                    title="Actualizar productos"
                >
                    🔄 Actualizar
                </button>

            </div>


            {/* ======================================================
                UBICACIÓN
            ====================================================== */}

            <div className="inventario-location">

                <button
                    className={
                        ubicacion === 'tienda'
                            ? 'location-button active'
                            : 'location-button'
                    }
                    onClick={() =>
                        setUbicacion(
                            'tienda'
                        )
                    }
                >

                    <span className="location-icon">
                        🏪
                    </span>

                    <span>

                        <strong>
                            Tienda
                        </strong>

                        <small>
                            Stock de tienda
                        </small>

                    </span>

                </button>


                <button
                    className={
                        ubicacion === 'bodega'
                            ? 'location-button active'
                            : 'location-button'
                    }
                    onClick={() =>
                        setUbicacion(
                            'bodega'
                        )
                    }
                >

                    <span className="location-icon">
                        📦
                    </span>

                    <span>

                        <strong>
                            Bodega
                        </strong>

                        <small>
                            Stock de bodega
                        </small>

                    </span>

                </button>

            </div>


            {/* ======================================================
                ESTADÍSTICAS
            ====================================================== */}

            <div className="inventario-stats">


                <div className="stat-card">

                    <div className="stat-icon blue">
                        📦
                    </div>

                    <div>

                        <span>
                            Productos
                        </span>

                        <strong>
                            {estadisticas.total}
                        </strong>

                    </div>

                </div>


                <div className="stat-card">

                    <div className="stat-icon green">
                        ✓
                    </div>

                    <div>

                        <span>
                            Revisados
                        </span>

                        <strong>
                            {estadisticas.revisados}
                        </strong>

                    </div>

                </div>


                <div className="stat-card">

                    <div className="stat-icon orange">
                        ⚠️
                    </div>

                    <div>

                        <span>
                            Diferencias
                        </span>

                        <strong>
                            {estadisticas.diferencias}
                        </strong>

                    </div>

                </div>


                <div className="stat-card">

                    <div className="stat-icon red">
                        −
                    </div>

                    <div>

                        <span>
                            Faltantes
                        </span>

                        <strong>
                            {estadisticas.faltantes}
                        </strong>

                    </div>

                </div>


                <div className="stat-card">

                    <div className="stat-icon purple">
                        +
                    </div>

                    <div>

                        <span>
                            Sobrantes
                        </span>

                        <strong>
                            {estadisticas.sobrantes}
                        </strong>

                    </div>

                </div>


            </div>


            {/* ======================================================
                BUSCADOR
            ====================================================== */}

            <div className="inventario-tools">


                <div className="inventario-search">

                    <span className="search-icon">
                        🔎
                    </span>

                    <input
                        type="text"
                        value={
                            busqueda
                        }
                        onChange={(e) =>
                            setBusqueda(
                                e.target.value
                            )
                        }
                        placeholder="Buscar por nombre o código..."
                    />


                    {busqueda && (

                        <button
                            className="clear-search"
                            onClick={() =>
                                setBusqueda('')
                            }
                        >
                            ×
                        </button>

                    )}

                </div>


                <div className="inventario-filters">


                    <button
                        className={
                            filtroEstado === 'todos'
                                ? 'filter-button active'
                                : 'filter-button'
                        }
                        onClick={() =>
                            setFiltroEstado(
                                'todos'
                            )
                        }
                    >
                        Todos
                    </button>


                    <button
                        className={
                            filtroEstado === 'revisados'
                                ? 'filter-button active'
                                : 'filter-button'
                        }
                        onClick={() =>
                            setFiltroEstado(
                                'revisados'
                            )
                        }
                    >
                        ✓ Revisados
                    </button>


                    <button
                        className={
                            filtroEstado === 'correctos'
                                ? 'filter-button active'
                                : 'filter-button'
                        }
                        onClick={() =>
                            setFiltroEstado(
                                'correctos'
                            )
                        }
                    >
                        ✓ Correctos
                    </button>


                    <button
                        className={
                            filtroEstado === 'diferencias'
                                ? 'filter-button active warning'
                                : 'filter-button'
                        }
                        onClick={() =>
                            setFiltroEstado(
                                'diferencias'
                            )
                        }
                    >
                        ⚠ Diferencias
                    </button>


                    <button
                        className={
                            filtroEstado === 'sin-stock'
                                ? 'filter-button active danger'
                                : 'filter-button'
                        }
                        onClick={() =>
                            setFiltroEstado(
                                'sin-stock'
                            )
                        }
                    >
                        🔴 Sin stock
                    </button>

<button
                                            className="button-secondary"
                                            onClick={descargarExcel}
                                        >
                                            📥 Descargar Excel
                                        </button>

                </div>

            </div>


            {/* ======================================================
                INFORMACIÓN
            ====================================================== */}

            <div className="inventario-info">

                <span>

                    Mostrando{' '}

                    <strong>
                        {
                            productosFiltrados.length
                        }
                    </strong>{' '}

                    productos

                </span>


                {busqueda && (

                    <span>

                        Resultado para:{' '}

                        <strong>
                            "{busqueda}"
                        </strong>

                    </span>

                )}

            </div>


            {/* ======================================================
                TABLA
            ====================================================== */}

            <div className="inventario-table-container">

                <table className="inventario-table">

                    <thead>

                        <tr>

                            <th>
                                Producto
                            </th>

                            <th>
                                Stock sistema
                            </th>

                            <th>
                                Conteo físico
                            </th>

                            <th>
                                Diferencia
                            </th>

                            <th>
                                Estado
                            </th>

                        </tr>

                    </thead>


                    <tbody>


                        {productosFiltrados.map(
                            (producto) => {

                                const stockSistema =
                                    obtenerStockSistema(
                                        producto
                                    );


                                const diferencia =
                                    obtenerDiferencia(
                                        producto
                                    );


                                const revisado =
                                    cantidadesFisicas[
                                    producto.id
                                    ] !== undefined &&
                                    cantidadesFisicas[
                                    producto.id
                                    ] !== '';


                                return (

                                    <tr
                                        key={
                                            producto.id
                                        }
                                    >


                                        {/* PRODUCTO */}

                                        <td>

                                            <div className="producto-cell">


                                                <div className="producto-imagen">

                                                    <img
                                                        src={
                                                            producto.image_url ||
                                                            IMAGEN_DEFAULT
                                                        }
                                                        alt={
                                                            producto.description ||
                                                            producto.name ||
                                                            'Producto'
                                                        }
                                                        onError={
                                                            manejarErrorImagen
                                                        }
                                                    />

                                                </div>


                                                <div className="producto-info">

                                                    <strong>

                                                        {
                                                            producto.description ||
                                                            producto.name ||
                                                            'Sin nombre'
                                                        }

                                                    </strong>


                                                    <span>

                                                        CD:{' '}

                                                        {
                                                            producto.code ||
                                                            'Sin código'
                                                        }

                                                    </span>

                                                </div>


                                            </div>

                                        </td>


                                        {/* STOCK SISTEMA */}

                                        <td>

                                            <span
                                                className={
                                                    stockSistema === 0
                                                        ? 'stock-number zero'
                                                        : 'stock-number'
                                                }
                                            >

                                                {
                                                    stockSistema
                                                }

                                            </span>

                                        </td>


                                        {/* CONTEO FÍSICO */}

                                        <td>

                                            <div className="conteo-input">

                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    value={
                                                        cantidadesFisicas[
                                                        producto.id
                                                        ] ?? ''
                                                    }
                                                    onChange={(e) =>
                                                        cambiarCantidadFisica(
                                                            producto.id,
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Contar"
                                                />

                                                <span>
                                                    unid.
                                                </span>

                                            </div>

                                        </td>


                                        {/* DIFERENCIA */}

                                        <td>


                                            {!revisado ? (

                                                <span className="sin-revisar">
                                                    —
                                                </span>

                                            ) : diferencia === 0 ? (

                                                <span className="diferencia correcta">
                                                    0
                                                </span>

                                            ) : diferencia > 0 ? (

                                                <span className="diferencia sobrante">

                                                    +{diferencia}

                                                </span>

                                            ) : (

                                                <span className="diferencia faltante">

                                                    {diferencia}

                                                </span>

                                            )}


                                        </td>


                                        {/* ESTADO */}

                                        <td>


                                            {!revisado ? (

                                                <span className="estado pendiente">
                                                    Pendiente
                                                </span>

                                            ) : diferencia === 0 ? (

                                                <span className="estado correcto">
                                                    ✓ Correcto
                                                </span>

                                            ) : diferencia > 0 ? (

                                                <span className="estado sobrante">
                                                    + Sobrante
                                                </span>

                                            ) : (

                                                <span className="estado faltante">
                                                    ⚠ Faltante
                                                </span>

                                            )}


                                        </td>


                                         </tr>


                                );

                            }
                        )}


                    </tbody>

                </table>


                {/* ==================================================
                    SIN RESULTADOS
                ================================================== */}

                {productosFiltrados.length === 0 && (

                    <div className="inventario-empty">

                        <div className="empty-icon">
                            🔎
                        </div>

                        <h3>
                            No encontramos productos
                        </h3>

                        <p>
                            Intenta buscar con otro nombre o código.
                        </p>

                        <button
                            onClick={() => {

                                setBusqueda('');

                                setFiltroEstado(
                                    'todos'
                                );

                            }}
                        >
                            Mostrar todos
                        </button>

                    </div>

                )}


            </div>


            {/* ======================================================
                ACCIONES
            ====================================================== */}

            <div className="inventario-actions">


                <button
                    className="button-secondary"
                    onClick={
                        limpiarConteo
                    }
                >
                    🗑️ Limpiar conteo
                </button>


                <button
                    type="button"
                    className="save-inventory-button"
                    onClick={
                        verificarClaveYGuardar
                    }
                    disabled={cargando}
                >
                    🔐 Guardar inventario
                </button>


            </div>


        </div>

    );

}

export default Inventario;