import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import './Inventario.css';
import './inventario-filters.css'; // ➕ NUEVO: estilos de filtros (archivo aparte, no toca Inventario.css)
import { ajustarInventarioFisico } from '../services/SupabaseService';
import * as XLSX from 'xlsx';
import { Html5QrcodeScanner } from 'html5-qrcode';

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

/* ============================================================
   ➕ NUEVO: constantes y ayudas de filtros
============================================================ */

const PRODUCTOS_POR_PAGINA = 50;

const ORDENES = [
    ['nombre', 'Nombre (orden original)'],
    ['precio_asc', 'Precio: menor a mayor'],
    ['precio_desc', 'Precio: mayor a menor'],
    ['stock_asc', 'Stock sistema: menor a mayor'],
    ['stock_desc', 'Stock sistema: mayor a menor'],
    ['dif_falt', 'Diferencia: faltantes primero'],
    ['dif_sobr', 'Diferencia: sobrantes primero']
];

const EXISTENCIAS = [
    ['todas', 'Todas'],
    ['pocas', 'Pocas existencias'],
    ['con', 'Con stock']
];

const OPERADORES = [
    ['', 'Sin filtro'],
    ['eq', 'Igual a'],
    ['gt', 'Mayor que'],
    ['lt', 'Menor que']
];

const FILTROS_INICIALES = {
    categoria: '',
    precioMin: '',
    precioMax: '',
    existencias: 'todas',
    umbral: 5,
    cantOp: '',
    cantVal: '',
    orden: 'nombre',
    mostrarSinStock: false
};

/* Ignora mayúsculas, tildes y signos: "lapiz" encuentra "Lápiz" */
const normalizarTexto = (texto = '') =>
    String(texto)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

/* Páginas con "…" para que no haya cientos de botones */
function paginasVisibles(actual, total) {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const set = new Set([1, total, actual - 1, actual, actual + 1]);
    const nums = [...set]
        .filter((n) => n >= 1 && n <= total)
        .sort((a, b) => a - b);
    const res = [];
    nums.forEach((n, i) => {
        if (i > 0 && n - nums[i - 1] > 1) {
            res.push('…');
        }
        res.push(n);
    });
    return res;
}

function Inventario() {

    const [productos, setProductos] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [modoBusqueda, setModoBusqueda] = useState('producto'); // 'producto' | 'codigo'
    const [mostrarEscaner, setMostrarEscaner] = useState(false);
    const [ubicacion, setUbicacion] = useState('bodega');

    const [cantidadesFisicas, setCantidadesFisicas] = useState({});

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const [filtroEstado, setFiltroEstado] = useState('todos');

    /* ➕ NUEVO: filtros adicionales */
    const [categorias, setCategorias] = useState([]);
    const [filtros, setFiltros] = useState(FILTROS_INICIALES);
    const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
    const [paginaActual, setPaginaActual] = useState(1);

    const setF = (cambios) =>
        setFiltros((f) => ({ ...f, ...cambios }));


    /* ============================================================
       ESCÁNER: se enciende al abrirlo y se apaga al cerrarlo
    ============================================================ */

    useEffect(() => {

        if (!mostrarEscaner) return;

        let escaner = null;

        const espera = setTimeout(() => {

            if (!document.getElementById('lector-inventario')) return;

            escaner = new Html5QrcodeScanner(
                'lector-inventario',
                { fps: 10, qrbox: 250 }
            );

            escaner.render(
                (textoLeido) => {
                    setBusqueda(textoLeido);
                    setModoBusqueda('codigo');
                    setMostrarEscaner(false);
                },
                () => { /* se ignoran los intentos de lectura fallidos */ }
            );

        }, 100);

        return () => {
            clearTimeout(espera);
            if (escaner) {
                escaner.clear().catch((err) =>
                    console.warn('No se pudo cerrar el escáner:', err)
                );
            }
        };

    }, [mostrarEscaner]);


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


    /* ➕ NUEVO: cargar categorías (una sola vez; si falla, el inventario sigue funcionando) */

    useEffect(() => {

        let cancelado = false;

        async function cargarCategorias() {

            try {

                const { data, error } = await supabase
                    .from('categories')
                    .select('id, name')
                    .order('name', { ascending: true });

                if (error) {
                    throw error;
                }

                if (!cancelado) {
                    setCategorias(data || []);
                }

            } catch (err) {

                console.warn(
                    '⚠️ No se pudieron cargar las categorías:',
                    err
                );

            }

        }

        cargarCategorias();

        return () => {
            cancelado = true;
        };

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
                        image_url,
                        category_id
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
       ➕ NUEVO: BÚSQUEDA Y FILTROS
    ============================================================ */

    /* Texto normalizado una sola vez por producto */
    const indice = useMemo(
        () =>
            productos.map((p) => {
                const texto = normalizarTexto(
                    `${p.name || ''} ${p.description || ''} ${p.code || ''}`
                );
                return {
                    p,
                    texto,
                    compacto: texto.replace(/ /g, '')
                };
            }),
        [productos]
    );

    const nombreCategoriaDe = useMemo(() => {
        const m = new Map(
            categorias.map((c) => [String(c.id), c.name])
        );
        return (producto) =>
            m.get(String(producto.category_id ?? '')) || '';
    }, [categorias]);

    const conteoCategorias = useMemo(() => {
        const m = new Map();
        productos.forEach((p) => {
            const k = String(p.category_id ?? '');
            m.set(k, (m.get(k) || 0) + 1);
        });
        return m;
    }, [productos]);

    const productosFiltrados = useMemo(() => {

        const codigoBuscado =
            modoBusqueda === 'codigo'
                ? busqueda.trim().toLowerCase()
                : '';

        const tokens =
            modoBusqueda === 'producto'
                ? normalizarTexto(busqueda).split(' ').filter(Boolean)
                : [];

        const min = filtros.precioMin === '' ? null : Number(filtros.precioMin);
        const max = filtros.precioMax === '' ? null : Number(filtros.precioMax);
        const limite = Number(filtros.umbral) || 0;
        const cant = filtros.cantVal === '' ? null : Number(filtros.cantVal);

        const fisicoDe = (producto) => {
            const crudo = cantidadesFisicas[producto.id];
            return crudo !== undefined && crudo !== ''
                ? Number(crudo)
                : null;
        };

        const resultado = indice.filter(({ p, texto, compacto }) => {

            /* BÚSQUEDA (varias palabras, sin tildes) */

            if (
                tokens.length > 0 &&
                !tokens.every(
                    (t) => texto.includes(t) || compacto.includes(t)
                )
            ) {
                return false;
            }

            /* BÚSQUEDA POR CÓDIGO (exacta) */

            if (
                codigoBuscado &&
                String(p.code || '').trim().toLowerCase() !== codigoBuscado
            ) {
                return false;
            }

            const stockSistema = obtenerStockSistema(p);

            /* UBICACIÓN: por defecto solo productos con stock en esa ubicación.
               Con "Mostrar sin stock" o el botón "Sin stock" también aparecen los de 0 */

            if (
                stockSistema <= 0 &&
                !filtros.mostrarSinStock &&
                !codigoBuscado && // al buscar un código se muestra aunque tenga 0
                filtroEstado !== 'sin-stock'
            ) {
                return false;
            }

            /* ESTADO (los botones de siempre) */

            const fisico = fisicoDe(p);

            if (filtroEstado === 'sin-stock' && stockSistema !== 0) return false;
            if (filtroEstado === 'revisados' && fisico === null) return false;
            if (filtroEstado === 'diferencias' && !(fisico !== null && fisico !== stockSistema)) return false;
            if (filtroEstado === 'correctos' && !(fisico !== null && fisico === stockSistema)) return false;

            /* CATEGORÍA */

            if (
                filtros.categoria &&
                String(p.category_id ?? '') !== filtros.categoria
            ) {
                return false;
            }

            /* PRECIO */

            const precio = Number(p.price || 0);
            if (min !== null && precio < min) return false;
            if (max !== null && precio > max) return false;

            /* EXISTENCIAS DEL SISTEMA */

            if (filtros.existencias === 'pocas' && !(stockSistema > 0 && stockSistema <= limite)) return false;
            if (filtros.existencias === 'con' && stockSistema <= 0) return false;

            if (filtros.cantOp && cant !== null) {
                if (filtros.cantOp === 'eq' && stockSistema !== cant) return false;
                if (filtros.cantOp === 'gt' && !(stockSistema > cant)) return false;
                if (filtros.cantOp === 'lt' && !(stockSistema < cant)) return false;
            }

            return true;

        });

        /* ORDEN */

        const porNombre = (a, b) =>
            String(a.p.name || '').localeCompare(String(b.p.name || ''), 'es');

        const diferenciaDe = (item) => {
            const f = fisicoDe(item.p);
            return f === null ? null : f - obtenerStockSistema(item.p);
        };

        switch (filtros.orden) {

            case 'precio_asc':
                resultado.sort((a, b) => Number(a.p.price || 0) - Number(b.p.price || 0) || porNombre(a, b));
                break;

            case 'precio_desc':
                resultado.sort((a, b) => Number(b.p.price || 0) - Number(a.p.price || 0) || porNombre(a, b));
                break;

            case 'stock_asc':
                resultado.sort((a, b) => obtenerStockSistema(a.p) - obtenerStockSistema(b.p) || porNombre(a, b));
                break;

            case 'stock_desc':
                resultado.sort((a, b) => obtenerStockSistema(b.p) - obtenerStockSistema(a.p) || porNombre(a, b));
                break;

            case 'dif_falt':
                /* los no contados quedan al final */
                resultado.sort((a, b) => {
                    const da = diferenciaDe(a);
                    const db = diferenciaDe(b);
                    return (da === null ? Infinity : da) - (db === null ? Infinity : db) || porNombre(a, b);
                });
                break;

            case 'dif_sobr':
                resultado.sort((a, b) => {
                    const da = diferenciaDe(a);
                    const db = diferenciaDe(b);
                    return (db === null ? -Infinity : db) - (da === null ? -Infinity : da) || porNombre(a, b);
                });
                break;

            default:
                /* "nombre": se respeta el orden original (ya viene ordenado por nombre) */
                break;

        }

        return resultado.map((i) => i.p);

    }, [
        indice,
        busqueda,
        modoBusqueda,
        ubicacion,
        cantidadesFisicas,
        filtroEstado,
        filtros
    ]);

    /* Volver a la página 1 cuando cambia la búsqueda, ubicación o filtros */

    useEffect(() => {
        setPaginaActual(1);
    }, [busqueda, modoBusqueda, ubicacion, filtroEstado, filtros]);

    /* Chips de filtros activos */

    const chips = [];

    if (busqueda.trim()) chips.push({ id: 'busqueda', label: `${modoBusqueda === 'codigo' ? 'Código' : 'Búsqueda'}: "${busqueda.trim()}"` });

    if (filtroEstado !== 'todos') {
        const nombres = {
            revisados: 'Revisados',
            correctos: 'Correctos',
            diferencias: 'Diferencias',
            'sin-stock': 'Sin stock'
        };
        chips.push({ id: 'estado', label: `Estado: ${nombres[filtroEstado]}` });
    }

    if (filtros.categoria) {
        chips.push({
            id: 'categoria',
            label: `Categoría: ${categorias.find((c) => String(c.id) === filtros.categoria)?.name || filtros.categoria}`
        });
    }

    if (filtros.precioMin !== '' || filtros.precioMax !== '') {
        chips.push({
            id: 'precio',
            label: `Precio: ${filtros.precioMin !== '' ? '$' + filtros.precioMin : 'sin mínimo'} – ${filtros.precioMax !== '' ? '$' + filtros.precioMax : 'sin máximo'}`
        });
    }

    if (filtros.existencias !== 'todas') {
        chips.push({
            id: 'existencias',
            label: filtros.existencias === 'pocas'
                ? `Pocas existencias (1 a ${filtros.umbral})`
                : 'Con stock'
        });
    }

    if (filtros.cantOp && filtros.cantVal !== '') {
        chips.push({
            id: 'cant',
            label: `Stock sistema ${filtros.cantOp === 'eq' ? '=' : filtros.cantOp === 'gt' ? '>' : '<'} ${filtros.cantVal}`
        });
    }

    if (filtros.mostrarSinStock) chips.push({ id: 'sinstock', label: 'Incluye stock 0' });

    if (filtros.orden !== 'nombre') {
        chips.push({ id: 'orden', label: `Orden: ${ORDENES.find((o) => o[0] === filtros.orden)[1]}` });
    }

    const quitarChip = (id) => {
        if (id === 'busqueda') setBusqueda('');
        if (id === 'estado') setFiltroEstado('todos');
        if (id === 'categoria') setF({ categoria: '' });
        if (id === 'precio') setF({ precioMin: '', precioMax: '' });
        if (id === 'existencias') setF({ existencias: 'todas' });
        if (id === 'cant') setF({ cantOp: '', cantVal: '' });
        if (id === 'sinstock') setF({ mostrarSinStock: false });
        if (id === 'orden') setF({ orden: 'nombre' });
    };

    const limpiarFiltros = () => {
        setBusqueda('');
        setFiltroEstado('todos');
        setFiltros(FILTROS_INICIALES);
    };

    const rangoInvalido =
        filtros.precioMin !== '' &&
        filtros.precioMax !== '' &&
        Number(filtros.precioMin) > Number(filtros.precioMax);

    const filtrosActivos = chips.filter(
        (c) => c.id !== 'busqueda' && c.id !== 'estado'
    ).length;

    /* Paginación de la tabla */

    const totalPaginas = Math.max(
        1,
        Math.ceil(productosFiltrados.length / PRODUCTOS_POR_PAGINA)
    );

    const paginaSegura = Math.min(paginaActual, totalPaginas);

    const productosVisibles = productosFiltrados.slice(
        (paginaSegura - 1) * PRODUCTOS_POR_PAGINA,
        paginaSegura * PRODUCTOS_POR_PAGINA
    );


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

    /* ============================================================
       LIMPIAR CONTEO
    ============================================================ */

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

                <div className="inventario-filters">

                    <button
                        type="button"
                        className={
                            modoBusqueda === 'producto'
                                ? 'filter-button active'
                                : 'filter-button'
                        }
                        onClick={() => setModoBusqueda('producto')}
                    >
                        🔍 Producto
                    </button>

                    <button
                        type="button"
                        className={
                            modoBusqueda === 'codigo'
                                ? 'filter-button active'
                                : 'filter-button'
                        }
                        onClick={() => setModoBusqueda('codigo')}
                    >
                        🔢 Código
                    </button>

                    <button
                        type="button"
                        className="button-secondary"
                        onClick={() => setMostrarEscaner((v) => !v)}
                    >
                        {mostrarEscaner ? '✖ Cerrar escáner' : '📷 Escanear'}
                    </button>

                </div>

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
                        placeholder={
                            modoBusqueda === 'codigo'
                                ? 'Escanear o escribir código...'
                                : 'Buscar por nombre, descripción o código...'
                        }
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


            {mostrarEscaner && <div id="lector-inventario"></div>}


            {/* ======================================================
                ➕ NUEVO: FILTROS AVANZADOS
            ====================================================== */}

            <div className="iv-filters">

                <button
                    type="button"
                    className="iv-toggle"
                    aria-expanded={filtrosAbiertos}
                    aria-controls="iv-panel"
                    onClick={() => setFiltrosAbiertos((v) => !v)}
                >
                    ⚙️ Filtros y orden
                    {filtrosActivos > 0 && (
                        <span className="iv-badge">{filtrosActivos}</span>
                    )}
                </button>

                <div
                    id="iv-panel"
                    className={`iv-panel ${filtrosAbiertos ? 'is-open' : ''}`}
                >

                    <label className="iv-field">
                        <span>Categoría</span>
                        <select
                            value={filtros.categoria}
                            onChange={(e) => setF({ categoria: e.target.value })}
                        >
                            <option value="">Todas las categorías</option>
                            {categorias.map((c) => (
                                <option key={c.id} value={String(c.id)}>
                                    {c.name} ({conteoCategorias.get(String(c.id)) || 0})
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="iv-field">
                        <span>Ordenar por</span>
                        <select
                            value={filtros.orden}
                            onChange={(e) => setF({ orden: e.target.value })}
                        >
                            {ORDENES.map(([v, label]) => (
                                <option key={v} value={v}>{label}</option>
                            ))}
                        </select>
                    </label>

                    <div className="iv-field">
                        <span>Precio (rango)</span>
                        <div className="iv-range">
                            <input
                                type="number" min="0" inputMode="numeric"
                                placeholder="Mínimo" aria-label="Precio mínimo"
                                value={filtros.precioMin}
                                onChange={(e) => setF({ precioMin: e.target.value })}
                            />
                            <i aria-hidden="true">–</i>
                            <input
                                type="number" min="0" inputMode="numeric"
                                placeholder="Máximo" aria-label="Precio máximo"
                                value={filtros.precioMax}
                                onChange={(e) => setF({ precioMax: e.target.value })}
                            />
                        </div>
                        {rangoInvalido && (
                            <small className="iv-warn">El mínimo es mayor que el máximo.</small>
                        )}
                    </div>

                    <div className="iv-field iv-field-wide">
                        <span>Existencias del sistema ({ubicacion === 'bodega' ? 'bodega' : 'tienda'})</span>
                        <div className="iv-seg" role="group" aria-label="Existencias del sistema">
                            {EXISTENCIAS.map(([v, label]) => (
                                <button
                                    key={v}
                                    type="button"
                                    className={filtros.existencias === v ? 'is-active' : ''}
                                    aria-pressed={filtros.existencias === v}
                                    onClick={() => setF({ existencias: v })}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {filtros.existencias === 'pocas' && (
                            <label className="iv-inline">
                                Se consideran pocas de 1 hasta
                                <input
                                    type="number" min="1" inputMode="numeric"
                                    value={filtros.umbral}
                                    onChange={(e) => setF({ umbral: e.target.value })}
                                />
                                unidades
                            </label>
                        )}
                    </div>

                    <div className="iv-field">
                        <span>Cantidad específica</span>
                        <div className="iv-range">
                            <select
                                aria-label="Condición de cantidad"
                                value={filtros.cantOp}
                                onChange={(e) => setF({ cantOp: e.target.value })}
                            >
                                {OPERADORES.map(([v, label]) => (
                                    <option key={v} value={v}>{label}</option>
                                ))}
                            </select>
                            <input
                                type="number" min="0" inputMode="numeric"
                                placeholder="Cantidad" aria-label="Cantidad"
                                value={filtros.cantVal}
                                disabled={!filtros.cantOp}
                                onChange={(e) => setF({ cantVal: e.target.value })}
                            />
                        </div>
                    </div>

                    <label className="iv-check">
                        <input
                            type="checkbox"
                            checked={filtros.mostrarSinStock}
                            onChange={(e) => setF({ mostrarSinStock: e.target.checked })}
                        />
                        Mostrar también productos con stock 0 en el sistema
                    </label>

                </div>

            </div>


            {/* ======================================================
                INFORMACIÓN
            ====================================================== */}

            <div className="inventario-info">

                <span aria-live="polite">

                    Mostrando{' '}

                    <strong>
                        {
                            productosFiltrados.length
                        }
                    </strong>{' '}

                    productos

                    {totalPaginas > 1 && (
                        <> · página {paginaSegura} de {totalPaginas}</>
                    )}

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

            {chips.length > 0 && (

                <div className="iv-chips" aria-label="Filtros activos">

                    {chips.map((c) => (
                        <span key={c.id} className="iv-chip">
                            {c.label}
                            <button
                                type="button"
                                onClick={() => quitarChip(c.id)}
                                aria-label={`Quitar filtro: ${c.label}`}
                            >
                                ×
                            </button>
                        </span>
                    ))}

                    <button
                        type="button"
                        className="iv-clear"
                        onClick={limpiarFiltros}
                    >
                        Limpiar todo
                    </button>

                </div>

            )}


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


                        {productosVisibles.map(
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

                                const nombreCategoria =
                                    nombreCategoriaDe(producto);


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
                                                        loading="lazy"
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

                                                        {nombreCategoria && (
                                                            <> · {nombreCategoria}</>
                                                        )}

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
                            Intenta buscar con otro nombre o código, o quita algún filtro.
                        </p>

                        <button
                            onClick={limpiarFiltros}
                        >
                            Mostrar todos
                        </button>

                    </div>

                )}


            </div>


            {/* ======================================================
                ➕ NUEVO: PAGINACIÓN
            ====================================================== */}

            {totalPaginas > 1 && (

                <div className="iv-pagination">

                    <button
                        type="button"
                        onClick={() => setPaginaActual(paginaSegura - 1)}
                        disabled={paginaSegura === 1}
                    >
                        Anterior
                    </button>

                    {paginasVisibles(paginaSegura, totalPaginas).map((pagina, i) =>
                        pagina === '…' ? (
                            <span key={`gap-${i}`} className="iv-gap" aria-hidden="true">…</span>
                        ) : (
                            <button
                                type="button"
                                key={pagina}
                                className={paginaSegura === pagina ? 'active' : ''}
                                aria-current={paginaSegura === pagina ? 'page' : undefined}
                                onClick={() => setPaginaActual(pagina)}
                            >
                                {pagina}
                            </button>
                        )
                    )}

                    <button
                        type="button"
                        onClick={() => setPaginaActual(paginaSegura + 1)}
                        disabled={paginaSegura === totalPaginas}
                    >
                        Siguiente
                    </button>

                </div>

            )}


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
