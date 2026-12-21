/* ganancias.js — Dashboard de ganancias para Supabase (sin librerías extra).
 *
 * Uso:
 *   import { initGanancias } from './ganancias.js';
 *   const limpiar = initGanancias(supabase, '#ganancias');   // supabase = tu cliente createClient(...)
 *
 * Tablas que lee: detalle_ventas (con ventas), categories.
 * Columnas de detalle_ventas: venta_id, producto_id, cantidad, precio_unitario, subtotal,
 *   nombre_producto, categoria, costo_unitario, ingreso, ganancia.
 * Columnas de ventas: fecha, metodo_pago, descuento, numero_factura.
 */

const TZ = 'America/Bogota';
const TZ_OFFSET = '-05:00'; // Colombia no usa horario de verano

/* ---------- Utilidades ---------- */
const fmtMoney = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const num = (v) => Number(v) || 0;
const money = (v) => fmtMoney.format(num(v));
const int = (v) => num(v).toLocaleString('es-CO', { maximumFractionDigits: 0 });
const pct = (v) => (isFinite(v) ? v : 0).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' %';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (d) => d.toLocaleDateString('en-CA', { timeZone: TZ }); // AAAA-MM-DD en hora de Colombia

function addDays(str, k) {
  const d = new Date(str + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + k);
  return d.toISOString().slice(0, 10);
}
const diffDays = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);

function presetRange(preset) {
  const t = ymd(new Date());
  const [y, m] = t.split('-').map(Number);
  switch (preset) {
    case 'hoy': return [t, t];
    case '7d': return [addDays(t, -6), t];
    case '30d': return [addDays(t, -29), t];
    case 'mes': return [t.slice(0, 8) + '01', t];
    case 'mes_pasado': {
      const first = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
      const last = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);
      return [first, last];
    }
    case 'anio': return [`${y}-01-01`, t];
    default: return null;
  }
}

const PRESETS = [
  ['hoy', 'Hoy'], ['7d', '7 días'], ['30d', '30 días'], ['mes', 'Este mes'],
  ['mes_pasado', 'Mes pasado'], ['anio', 'Este año'],
];

/* ---------- Datos ---------- */
const SELECT =
  'id, venta_id, producto_id, cantidad, precio_unitario, costo_unitario, subtotal, ingreso, ganancia, ' +
  'nombre_producto, categoria, ventas!inner(fecha, metodo_pago, descuento, numero_factura)';

async function fetchRows(supabase, from, to) {
  const desde = `${from}T00:00:00${TZ_OFFSET}`;
  const hasta = `${to}T23:59:59.999${TZ_OFFSET}`;
  const size = 1000; // Supabase devuelve máximo 1000 filas por consulta: paginamos
  let all = [];
  for (let page = 0; ; page++) {
    const { data, error } = await supabase
      .from('detalle_ventas')
      .select(SELECT)
      .gte('ventas.fecha', desde)
      .lte('ventas.fecha', hasta)
      .order('id')
      .range(page * size, page * size + size - 1);
    if (error) throw error;
    all = all.concat(data);
    if (data.length < size) break;
  }
  return all;
}

/* Convierte las filas de la base en filas limpias y reparte el descuento de cada factura entre sus líneas */
function prepare(rows, catMap = new Map()) {
  const lines = rows.map((r) => {
    const v = r.ventas || {};
    const cantidad = num(r.cantidad);
    const ingreso = r.ingreso != null ? num(r.ingreso) : r.subtotal != null ? num(r.subtotal) : cantidad * num(r.precio_unitario);
    const sinCosto = r.costo_unitario == null;
    const costo = sinCosto ? 0 : cantidad * num(r.costo_unitario);
    const ganancia = sinCosto ? 0 : r.ganancia != null ? num(r.ganancia) : ingreso - costo;
    return {
      venta_id: r.venta_id,
      key: r.producto_id ?? r.nombre_producto,
      nombre: r.nombre_producto || 'Sin nombre',
      categoria: r.categoria || catMap.get(String(r.producto_id)) || 'Sin categoría',
      cantidad, ingreso, costo, ganancia, sinCosto,
      fecha: ymd(new Date(v.fecha)),
      metodo: v.metodo_pago || 'Sin dato',
      descVenta: num(v.descuento),
      desc: 0,
    };
  });
  const totalVenta = new Map();
  lines.forEach((l) => totalVenta.set(l.venta_id, (totalVenta.get(l.venta_id) || 0) + l.ingreso));
  lines.forEach((l) => {
    const t = totalVenta.get(l.venta_id) || 0;
    l.desc = t ? l.descVenta * (l.ingreso / t) : 0; // descuento proporcional a cada línea
  });
  return lines;
}

/* ---------- Cálculos ---------- */
function resumen(rows) {
  const facturas = new Set();
  const r = { ingreso: 0, costo: 0, ganancia: 0, desc: 0, unidades: 0, sinCosto: 0 };
  rows.forEach((l) => {
    r.ingreso += l.ingreso; r.costo += l.costo; r.ganancia += l.ganancia;
    r.desc += l.desc; r.unidades += l.cantidad;
    if (l.sinCosto) r.sinCosto++;
    facturas.add(l.venta_id);
  });
  r.facturas = facturas.size;
  r.neta = r.ganancia - r.desc;
  r.margen = r.ingreso ? (r.ganancia / r.ingreso) * 100 : 0;
  r.margenNeto = r.ingreso ? (r.neta / r.ingreso) * 100 : 0;
  r.ticket = r.facturas ? r.ingreso / r.facturas : 0;
  return r;
}

function agrupar(rows, keyFn, extra = () => ({})) {
  const map = new Map();
  rows.forEach((l) => {
    const k = keyFn(l);
    if (!map.has(k)) map.set(k, { k, ingreso: 0, costo: 0, ganancia: 0, cantidad: 0, desc: 0, ...extra(l) });
    const g = map.get(k);
    g.ingreso += l.ingreso; g.costo += l.costo; g.ganancia += l.ganancia; g.cantidad += l.cantidad; g.desc += l.desc;
  });
  return [...map.values()].map((g) => ({
    ...g,
    margen: g.ingreso ? (g.ganancia / g.ingreso) * 100 : 0,
    gpu: g.cantidad ? g.ganancia / g.cantidad : 0,
  }));
}

function bucketKey(fecha, modo) {
  if (modo === 'mes') return fecha.slice(0, 7);
  if (modo === 'semana') {
    const dow = (new Date(fecha + 'T12:00:00Z').getUTCDay() + 6) % 7; // lunes = 0
    return addDays(fecha, -dow);
  }
  return fecha;
}

function porPeriodo(rows, from, to, modo) {
  const keys = [];
  for (let d = from, i = 0; d <= to && i < 800; d = addDays(d, 1), i++) {
    const k = bucketKey(d, modo);
    if (keys[keys.length - 1] !== k) keys.push(k);
  }
  const map = new Map(keys.map((k) => [k, { k, ingreso: 0, ganancia: 0 }]));
  rows.forEach((l) => {
    const b = map.get(bucketKey(l.fecha, modo));
    if (b) { b.ingreso += l.ingreso; b.ganancia += l.ganancia; }
  });
  return keys.map((k) => ({ ...map.get(k), label: modo === 'mes' ? k : k.slice(5) }));
}

/* ---------- Piezas de HTML ---------- */
function delta(actual, anterior, esPuntos = false) {
  if (esPuntos) {
    const d = actual - anterior;
    if (!isFinite(d) || Math.abs(d) < 0.05) return '<span class="g-kpi-delta">Igual que el período anterior</span>';
    return `<span class="g-kpi-delta ${d > 0 ? 'g-up' : 'g-down'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toLocaleString('es-CO', { maximumFractionDigits: 1 })} pts vs. período anterior</span>`;
  }
  if (!anterior) return '<span class="g-kpi-delta">Sin datos del período anterior</span>';
  const d = ((actual - anterior) / Math.abs(anterior)) * 100;
  return `<span class="g-kpi-delta ${d >= 0 ? 'g-up' : 'g-down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toLocaleString('es-CO', { maximumFractionDigits: 1 })} % vs. período anterior</span>`;
}

const kpi = (label, value, deltaHtml, cls = '') =>
  `<div class="g-card"><div class="g-kpi-label">${label}</div><div class="g-kpi-value ${cls}">${value}</div>${deltaHtml}</div>`;

function rankHTML(items, valueFn, labelFn, barClass = '') {
  if (!items.length) return '<p class="g-msg">Sin datos</p>';
  const max = Math.max(...items.map(valueFn), 1);
  return `<div class="g-rank">${items.map((it) => `
    <div>
      <div class="g-rank-top"><span>${esc(it.nombre ?? it.k)}</span><span>${labelFn(it)}</span></div>
      <div class="g-track"><div class="g-fill ${barClass}" style="width:${Math.max(0, (valueFn(it) / max) * 100)}%"></div></div>
    </div>`).join('')}</div>`;
}

function chartHTML(buckets) {
  const max = Math.max(...buckets.map((b) => b.ingreso), 1);
  return `<div class="g-legend"><span><i class="g-dot" style="background:#2a3a30"></i>Ingresos</span><span><i class="g-dot" style="background:#4ade80"></i>Ganancia</span></div>
  <div class="g-chart">${buckets.map((b) => `
    <div class="g-col" title="${esc(b.label)} · Ingresos ${money(b.ingreso)} · Ganancia ${money(b.ganancia)}">
      <div class="g-bars">
        <div class="g-bar g-bar-ing" style="height:${(b.ingreso / max) * 100}%"></div>
        <div class="g-bar g-bar-gan" style="height:${(Math.max(b.ganancia, 0) / max) * 100}%"></div>
      </div>
      <span class="g-lbl">${esc(b.label)}</span>
    </div>`).join('')}</div>`;
}

const pillClass = (m, umbral) => (m < umbral ? 'is-bad' : m >= 30 ? 'is-good' : 'is-ok');

const COLS = [
  ['nombre', 'Producto'], ['categoria', 'Categoría'], ['cantidad', 'Unidades'], ['ingreso', 'Ingresos'],
  ['costo', 'Costo'], ['ganancia', 'Ganancia'], ['margen', 'Margen'], ['part', '% de la ganancia'], ['gpu', 'Gan. / unidad'],
];

/* ---------- Componente principal ---------- */
export function initGanancias(supabase, selector) {
  const root = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!root) throw new Error('initGanancias: no encontré el contenedor ' + selector);

  const [from0, to0] = presetRange('mes');
  const state = {
    preset: 'mes', from: from0, to: to0, categoria: '', q: '', agrupar: 'auto', umbral: 15,
    sort: { key: 'ganancia', dir: -1 }, cur: [], prev: [], categorias: [], catByProduct: new Map(), loading: true, error: null, req: 0,
  };

  root.innerHTML = `
  <div class="g-app">
    <header class="g-head">
      <div><h1>Ganancias</h1><p class="g-sub" id="g-sub"></p></div>
      <button class="g-btn" type="button" data-act="csv">Exportar CSV</button>
    </header>
    <section class="g-filters" aria-label="Filtros">
      <div class="g-presets" id="g-presets"></div>
      <label class="g-field">Desde<input type="date" id="g-from"></label>
      <label class="g-field">Hasta<input type="date" id="g-to"></label>
      <label class="g-field">Categoría<select id="g-cat"><option value="">Todas</option></select></label>
      <label class="g-field">Agrupar por<select id="g-group">
        <option value="auto">Automático</option><option value="dia">Día</option>
        <option value="semana">Semana</option><option value="mes">Mes</option></select></label>
      <label class="g-field">Buscar producto<input type="search" id="g-q" placeholder="Nombre del producto"></label>
      <label class="g-field">Alerta si margen &lt; (%)<input type="number" id="g-umbral" min="0" max="100" value="15"></label>
    </section>
    <div id="g-body"></div>
  </div>`;

  const $ = (id) => root.querySelector('#' + id);
  const body = $('g-body');
  const ac = new AbortController();
  let destroyed = false;

  function renderPresets() {
    $('g-presets').innerHTML = PRESETS.map(([k, label]) =>
      `<button type="button" class="g-btn ${state.preset === k ? 'is-active' : ''}" data-preset="${k}">${label}</button>`).join('');
    $('g-from').value = state.from;
    $('g-to').value = state.to;
  }

  function renderCategorias() {
    const set = new Set(state.categorias);
    state.cur.forEach((l) => set.add(l.categoria));
    const opts = [...set].sort((a, b) => a.localeCompare(b, 'es'));
    $('g-cat').innerHTML = '<option value="">Todas</option>' +
      opts.map((c) => `<option value="${esc(c)}" ${c === state.categoria ? 'selected' : ''}>${esc(c)}</option>`).join('');
  }

  const filtrar = (rows) => rows.filter((l) =>
    (!state.categoria || l.categoria === state.categoria) &&
    (!state.q || l.nombre.toLowerCase().includes(state.q.toLowerCase())));

  function productos(rows) {
    const total = rows.reduce((s, l) => s + l.ganancia, 0);
    return agrupar(rows, (l) => l.key, (l) => ({ nombre: l.nombre, categoria: l.categoria }))
      .map((p) => ({ ...p, part: total ? (p.ganancia / total) * 100 : 0 }));
  }

  function renderBody() {
    $('g-sub').textContent = `${state.from} a ${state.to}` + (state.categoria ? ` · ${state.categoria}` : '');
    if (state.loading) { body.innerHTML = '<p class="g-msg">Cargando datos…</p>'; return; }
    if (state.error) {
      body.innerHTML = `<div class="g-warn"><strong>No se pudieron cargar los datos.</strong><br>${esc(state.error)}<br>
        Revisa que el usuario tenga permiso de lectura (RLS) en <code>detalle_ventas</code>, <code>ventas</code> y <code>categories</code>.</div>`;
      return;
    }
    const cur = filtrar(state.cur);
    const prev = filtrar(state.prev);
    if (!cur.length) { body.innerHTML = '<p class="g-msg">No hay ventas con esos filtros. Prueba con otro rango de fechas o categoría.</p>'; return; }

    const R = resumen(cur), P = resumen(prev);
    const dias = diffDays(state.from, state.to) + 1;
    const modo = state.agrupar === 'auto' ? (dias <= 31 ? 'dia' : dias <= 120 ? 'semana' : 'mes') : state.agrupar;
    const prods = productos(cur);
    const ordenados = [...prods].sort((a, b) => {
      const { key, dir } = state.sort;
      const va = a[key], vb = b[key];
      return (typeof va === 'string' ? va.localeCompare(vb, 'es') : va - vb) * dir;
    });
    const cats = agrupar(cur, (l) => l.categoria).sort((a, b) => b.ganancia - a.ganancia);
    const gananciaTotal = R.ganancia;
    const metodos = agrupar(cur, (l) => l.metodo).sort((a, b) => b.ingreso - a.ingreso);
    const topVend = [...prods].sort((a, b) => b.cantidad - a.cantidad).slice(0, 8);
    const topGan = [...prods].sort((a, b) => b.ganancia - a.ganancia).slice(0, 8);
    const bajos = prods.filter((p) => p.margen < state.umbral).sort((a, b) => a.margen - b.margen).slice(0, 8);

    body.innerHTML = `
    ${R.sinCosto ? `<div class="g-warn"><strong>${int(R.sinCosto)} líneas de venta no tienen costo_unitario.</strong> Su ganancia se cuenta como $0. Revisa que esos productos tengan <code>costo_actual</code> en <code>products</code>.</div>` : ''}

    <section class="g-kpis" aria-label="Resumen">
      ${kpi('Ingresos', money(R.ingreso), delta(R.ingreso, P.ingreso))}
      ${kpi('Ganancia bruta', money(R.ganancia), delta(R.ganancia, P.ganancia), 'g-up')}
      ${kpi('Margen bruto', pct(R.margen), delta(R.margen, P.margen, true))}
      ${kpi('Ganancia neta (con descuentos)', money(R.neta), delta(R.neta, P.neta), R.neta >= 0 ? 'g-up' : 'g-down')}
      ${kpi('Unidades vendidas', int(R.unidades), delta(R.unidades, P.unidades))}
      ${kpi('Facturas', int(R.facturas), delta(R.facturas, P.facturas))}
      ${kpi('Ticket promedio', money(R.ticket), delta(R.ticket, P.ticket))}
    </section>

    <section class="g-card"><h2>Ingresos y ganancia por ${modo === 'dia' ? 'día' : modo}</h2>${chartHTML(porPeriodo(cur, state.from, state.to, modo))}</section>

    <section class="g-grid-2">
      <div class="g-card"><h2>Balance del período</h2>
        <table class="g-balance"><tbody>
          <tr><td>Ingresos por ventas</td><td>${money(R.ingreso)}</td></tr>
          <tr><td>− Costo de lo vendido</td><td>${money(R.costo)}</td></tr>
          <tr class="is-total"><td>= Ganancia bruta (${pct(R.margen)})</td><td class="g-up">${money(R.ganancia)}</td></tr>
          <tr><td>− Descuentos otorgados</td><td>${money(R.desc)}</td></tr>
          <tr class="is-total"><td>= Ganancia neta (${pct(R.margenNeto)})</td><td class="${R.neta >= 0 ? 'g-up' : 'g-down'}">${money(R.neta)}</td></tr>
        </tbody></table>
        <p class="g-kpi-label" style="margin-top:12px">La ganancia neta aún no resta gastos fijos (arriendo, nómina, servicios). Ver recomendaciones.</p>
      </div>
      <div class="g-card"><h2>Por método de pago</h2>
        ${rankHTML(metodos, (m) => m.ingreso, (m) => `${money(m.ingreso)} · ${pct(R.ingreso ? (m.ingreso / R.ingreso) * 100 : 0)}`, 'is-blue')}
      </div>
    </section>

    <section class="g-card"><h2>Ganancia por categoría</h2>
      <div class="g-table-wrap"><table class="g-table" style="min-width:640px">
        <thead><tr><th>Categoría</th><th></th><th>Unidades</th><th>Ingresos</th><th>Ganancia</th><th>Margen</th><th>% de la ganancia</th></tr></thead>
        <tbody>${cats.map((c) => `<tr>
          <td>${esc(c.k)}</td><td></td><td>${int(c.cantidad)}</td><td>${money(c.ingreso)}</td>
          <td class="is-strong">${money(c.ganancia)}</td>
          <td><span class="g-pill ${pillClass(c.margen, state.umbral)}">${pct(c.margen)}</span></td>
          <td>${pct(gananciaTotal ? (c.ganancia / gananciaTotal) * 100 : 0)}<span class="g-minibar"><i style="width:${gananciaTotal ? Math.max(0, (c.ganancia / gananciaTotal) * 100) : 0}%"></i></span></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </section>

    <section class="g-grid-3">
      <div class="g-card"><h2>Más vendidos (unidades)</h2>${rankHTML(topVend, (p) => p.cantidad, (p) => int(p.cantidad))}</div>
      <div class="g-card"><h2>Los que más ganancia dejan</h2>${rankHTML(topGan, (p) => p.ganancia, (p) => money(p.ganancia), 'is-blue')}</div>
      <div class="g-card"><h2>Margen bajo (&lt; ${state.umbral} %)</h2>
        ${bajos.length ? rankHTML(bajos, (p) => Math.max(p.margen, 1), (p) => pct(p.margen), 'is-red') : '<p class="g-msg">Ningún producto está por debajo del umbral.</p>'}
      </div>
    </section>

    <section class="g-card"><h2>Detalle por producto (${int(prods.length)})</h2>
      <div class="g-table-wrap"><table class="g-table">
        <thead><tr>${COLS.map(([k, label]) => `<th aria-sort="${state.sort.key === k ? (state.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${k}">${label}${state.sort.key === k ? (state.sort.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('')}</tr></thead>
        <tbody>${ordenados.map((p) => `<tr>
          <td>${esc(p.nombre)}</td><td>${esc(p.categoria)}</td><td>${int(p.cantidad)}</td>
          <td>${money(p.ingreso)}</td><td>${money(p.costo)}</td><td class="is-strong">${money(p.ganancia)}</td>
          <td><span class="g-pill ${pillClass(p.margen, state.umbral)}">${pct(p.margen)}</span></td>
          <td>${pct(p.part)}</td><td>${money(p.gpu)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </section>`;
  }

  // Trae las categorías y la categoría de cada producto (por si la venta se guardó sin categoría)
  async function cargarCategorias() {
    try {
      const { data: cats } = await supabase.from('categories').select('id, name').order('name');
      const nombres = new Map((cats || []).map((c) => [c.id, c.name]));
      state.categorias = (cats || []).map((c) => c.name);
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from('products').select('id, category_id').order('id').range(from, from + 999);
        if (error || !data) break;
        data.forEach((p) => {
          if (nombres.has(p.category_id)) state.catByProduct.set(String(p.id), nombres.get(p.category_id));
        });
        if (data.length < 1000) break;
      }
    } catch (e) {
      console.warn('No se pudieron cargar las categorías:', e);
    }
  }

  async function load() {
    const my = ++state.req;
    state.loading = true; state.error = null; renderBody();
    try {
      await catsReady;
      const dias = diffDays(state.from, state.to) + 1;
      const prevTo = addDays(state.from, -1);
      const prevFrom = addDays(prevTo, -(dias - 1));
      const [cur, prev] = await Promise.all([
        fetchRows(supabase, state.from, state.to),
        fetchRows(supabase, prevFrom, prevTo),
      ]);
      if (my !== state.req) return; // llegó una consulta más nueva
      state.cur = prepare(cur, state.catByProduct);
      state.prev = prepare(prev, state.catByProduct);
    } catch (e) {
      if (my !== state.req) return;
      state.error = e.message || String(e);
    }
    state.loading = false;
    renderCategorias();
    renderBody();
  }

  function exportCSV() {
    const prods = productos(filtrar(state.cur));
    const head = ['Producto', 'Categoría', 'Unidades', 'Ingresos', 'Costo', 'Ganancia', 'Margen %', '% de la ganancia', 'Ganancia por unidad'];
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = prods.map((p) => [q(p.nombre), q(p.categoria), p.cantidad, Math.round(p.ingreso), Math.round(p.costo),
      Math.round(p.ganancia), p.margen.toFixed(1), p.part.toFixed(1), Math.round(p.gpu)].join(';'));
    const blob = new Blob(['\ufeff' + [head.join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ganancias_${state.from}_a_${state.to}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /* ---------- Eventos ---------- */
  root.addEventListener('click', (e) => {
    const p = e.target.closest('[data-preset]');
    if (p) {
      state.preset = p.dataset.preset;
      [state.from, state.to] = presetRange(state.preset);
      renderPresets(); load(); return;
    }
    const s = e.target.closest('[data-sort]');
    if (s) {
      const k = s.dataset.sort;
      state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'nombre' || k === 'categoria' ? 1 : -1) };
      renderBody(); return;
    }
    if (e.target.closest('[data-act="csv"]')) exportCSV();
  }, { signal: ac.signal });

  const onDates = () => {
    const f = $('g-from').value, t = $('g-to').value;
    if (!f || !t || f > t) return;
    state.from = f; state.to = t; state.preset = 'custom';
    renderPresets(); load();
  };
  $('g-from').addEventListener('change', onDates);
  $('g-to').addEventListener('change', onDates);
  $('g-cat').addEventListener('change', (e) => { state.categoria = e.target.value; renderBody(); });
  $('g-group').addEventListener('change', (e) => { state.agrupar = e.target.value; renderBody(); });
  $('g-q').addEventListener('input', (e) => { state.q = e.target.value.trim(); renderBody(); });
  $('g-umbral').addEventListener('input', (e) => { state.umbral = num(e.target.value); renderBody(); });

  /* ---------- Inicio ---------- */
  renderPresets();
  const catsReady = cargarCategorias();
  load();

  // Devuelve una función para limpiar (la usa React al desmontar)
  return () => { destroyed = true; state.req = -1; ac.abort(); root.innerHTML = ''; };
}