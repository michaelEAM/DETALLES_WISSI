# 📊 EJEMPLOS DE REPORTES Y QUERIES SQL

## 1. REPORTE DE VENTAS POR DÍA

### Query SQL
```sql
SELECT 
  DATE(fecha) AS fecha,
  COUNT(*) AS total_transacciones,
  SUM(cantidad) AS total_productos_vendidos,
  ROUND(SUM(cantidad * 
    (SELECT price FROM products WHERE products.id = movimientos.producto_id)), 2) AS ingresos_totales
FROM movimientos
WHERE tipo = 'VENTA'
  AND fecha >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY DATE(fecha)
ORDER BY fecha DESC;
```

### Resultado Esperado
```
fecha       | total_transacciones | total_productos_vendidos | ingresos_totales
2026-06-04  | 3                   | 15                       | 4500.00
2026-06-03  | 5                   | 28                       | 8900.00
```

---

## 2. REPORTE DE PRODUCTOS MÁS VENDIDOS

### Query SQL
```sql
SELECT 
  p.id,
  p.name,
  p.price,
  COUNT(m.id) AS total_ventas,
  SUM(m.cantidad) AS unidades_vendidas,
  ROUND(SUM(m.cantidad * p.price), 2) AS ingresos_totales
FROM products p
LEFT JOIN movimientos m ON p.id = m.producto_id AND m.tipo = 'VENTA'
WHERE m.fecha >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY p.id, p.name, p.price
HAVING SUM(m.cantidad) > 0
ORDER BY unidades_vendidas DESC
LIMIT 10;
```

---

## 3. REPORTE DE ESTADO DE INVENTARIO

### Query SQL
```sql
SELECT 
  id,
  name,
  code,
  stock_bodega,
  stock_tienda,
  stock,
  price,
  ROUND(stock_tienda * price, 2) AS valor_tienda,
  ROUND(stock_bodega * price, 2) AS valor_bodega,
  ROUND(stock * price, 2) AS valor_total,
  CASE 
    WHEN stock_tienda = 0 THEN 'Sin stock'
    WHEN stock_tienda < 5 THEN 'Stock bajo'
    WHEN stock_tienda < 10 THEN 'Stock moderado'
    ELSE 'Stock normal'
  END AS estado
FROM products
ORDER BY stock_tienda ASC, name;
```

### Resultado Esperado
```
name            | stock_bodega | stock_tienda | estado          | valor_tienda
iPad Pro        | 50           | 0            | Sin stock       | 0.00
iPhone 14       | 100          | 3            | Stock bajo      | 2400.00
AirPods Max     | 80           | 15           | Stock moderado  | 3750.00
MacBook Air     | 120          | 45           | Stock normal    | 54000.00
```

---

## 4. REPORTE DE TRASLADOS BODEGA → TIENDA

### Query SQL
```sql
SELECT 
  m.fecha::DATE AS fecha,
  p.name AS producto,
  p.code AS codigo,
  m.cantidad AS unidades_trasladadas,
  m.stock_bodega_anterior,
  m.stock_bodega_nuevo,
  m.stock_tienda_anterior,
  m.stock_tienda_nuevo,
  m.observaciones
FROM movimientos m
JOIN products p ON m.producto_id = p.id
WHERE m.tipo = 'TRASLADO_BODEGA_TIENDA'
  AND m.fecha >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY m.fecha DESC;
```

---

## 5. ANÁLISIS DE ROTACIÓN (Productos que se venden más)

### Query SQL
```sql
WITH sales_data AS (
  SELECT 
    p.id,
    p.name,
    SUM(m.cantidad) AS total_vendido,
    COUNT(DISTINCT DATE(m.fecha)) AS dias_con_venta
  FROM products p
  JOIN movimientos m ON p.id = m.producto_id
  WHERE m.tipo = 'VENTA'
    AND m.fecha >= CURRENT_DATE - INTERVAL '30 days'
  GROUP BY p.id, p.name
)
SELECT 
  *,
  ROUND(total_vendido::NUMERIC / dias_con_venta, 2) AS promedio_diario
FROM sales_data
ORDER BY total_vendido DESC;
```

---

## 6. REPORTE DE PICOS DE VENTA (Qué hora se vende más)

### Query SQL
```sql
SELECT 
  EXTRACT(HOUR FROM fecha)::INTEGER AS hora,
  COUNT(*) AS total_transacciones,
  SUM(cantidad) AS total_productos,
  ROUND(AVG(cantidad), 2) AS promedio_por_transaccion
FROM movimientos
WHERE tipo = 'VENTA'
  AND fecha >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY EXTRACT(HOUR FROM fecha)
ORDER BY hora;
```

---

## 7. ALERT: PRODUCTOS CON STOCK CRÍTICO

### Query SQL
```sql
SELECT 
  id,
  name,
  code,
  stock_tienda,
  price,
  ROUND(stock_tienda * price, 2) AS valor_actual
FROM products
WHERE stock_tienda <= 3
  OR (stock_tienda < 10 AND price > 1000)
ORDER BY stock_tienda ASC;
```

---

## 8. HISTORIAL COMPLETO DE UN PRODUCTO

### Query SQL
```sql
SELECT 
  m.fecha,
  m.tipo,
  m.cantidad,
  m.stock_bodega_anterior,
  m.stock_bodega_nuevo,
  m.stock_tienda_anterior,
  m.stock_tienda_nuevo,
  m.observaciones
FROM movimientos m
WHERE m.producto_id = $1  -- Reemplazar con ID del producto
ORDER BY m.fecha DESC;
```

### Ejemplo con filtro de fecha
```sql
-- Para un rango específico
WHERE m.producto_id = 'uuid-aqui'
  AND m.fecha BETWEEN '2026-06-01' AND '2026-06-30'
```

---

## 🔧 FUNCIÓN PARA AGREGAR A SUPABASE (Opcional)

Si quieres ejecutar estos reportes directamente desde React:

```javascript
// SupabaseService.js

export async function getReportVentasDiarias(dias = 30) {
  const { data, error } = await supabase
    .rpc('report_ventas_diarias', { dias_atras: dias });
  if (error) throw error;
  return data;
}

export async function getReportProductosMasVendidos(dias = 90) {
  const { data, error } = await supabase
    .rpc('report_productos_vendidos', { dias_atras: dias });
  if (error) throw error;
  return data;
}

export async function getEstadoInventario() {
  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      name,
      code,
      stock_bodega,
      stock_tienda,
      stock,
      price
    `)
    .order('stock_tienda', { ascending: true });
  if (error) throw error;
  return data;
}
```

---

## 📈 CREAR VIEWS EN SUPABASE (Para mejorar performance)

```sql
-- View: Resumen de Inventario
CREATE VIEW v_resumen_inventario AS
SELECT 
  id,
  name,
  code,
  stock_bodega,
  stock_tienda,
  stock,
  price,
  (stock_tienda * price) AS valor_tienda_actual,
  (stock * price) AS valor_total_actual
FROM products;

-- View: Últimas 20 Transacciones
CREATE VIEW v_ultimos_movimientos AS
SELECT 
  m.id,
  p.name,
  m.tipo,
  m.cantidad,
  m.fecha,
  m.observaciones
FROM movimientos m
JOIN products p ON m.producto_id = p.id
ORDER BY m.fecha DESC
LIMIT 20;

-- View: Productos Críticos
CREATE VIEW v_productos_criticos AS
SELECT 
  id,
  name,
  stock_tienda,
  price,
  (stock_tienda * price) AS valor_actual
FROM products
WHERE stock_tienda < 5;
```

Luego consultar:
```javascript
const { data } = await supabase
  .from('v_resumen_inventario')
  .select('*');
```

---

## 💾 EXPORTAR DATOS A CSV

### Función para descargar reporte
```javascript
export function exportarReporte(data, nombreArchivo = 'reporte.csv') {
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escapar comillas en CSV
        return typeof value === 'string' && value.includes(',')
          ? `"${value}"`
          : value;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  a.click();
  window.URL.revokeObjectURL(url);
}

// Uso:
const ventasHoy = await getReportVentasDiarias(1);
exportarReporte(ventasHoy, 'ventas_hoy.csv');
```

---

## 📊 EJEMPLO: DASHBOARD DE REPORTES (COMPONENTE REACT)

```jsx
import React, { useEffect, useState } from 'react';
import * as SupabaseService from '../services/SupabaseService';

function ReportDashboard() {
  const [inventario, setInventario] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReports() {
      try {
        const inv = await SupabaseService.getEstadoInventario();
        setInventario(inv);
      } catch (error) {
        console.error('Error cargando reportes:', error);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  if (loading) return <div>Cargando reportes...</div>;

  const totalInventario = inventario.reduce(
    (sum, p) => sum + (p.stock * p.price), 0
  );

  const productosConStock = inventario.filter(p => p.stock_tienda > 0).length;

  return (
    <div className="report-dashboard">
      <h2>📊 Dashboard de Inventarios</h2>
      
      <div className="metrics">
        <div className="metric">
          <h3>Valor Total Inventario</h3>
          <p>${totalInventario.toFixed(2)}</p>
        </div>
        
        <div className="metric">
          <h3>Productos Disponibles</h3>
          <p>{productosConStock} de {inventario.length}</p>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Bodega</th>
            <th>Tienda</th>
            <th>Total</th>
            <th>Valor</th>
          </tr>
        </thead>
        <tbody>
          {inventario.map(p => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.stock_bodega}</td>
              <td>{p.stock_tienda}</td>
              <td>{p.stock}</td>
              <td>${(p.stock * p.price).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ReportDashboard;
```

---

## 🔐 PERMISOS EN SUPABASE (Para reportes seguros)

```sql
-- Solo administradores pueden ver todos los movimientos
ALTER TABLE movimientos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can read all movements" ON movimientos
  FOR SELECT
  USING (auth.jwt() ->> 'role' = 'admin');

-- Usuarios normales pueden ver sus propias compras
CREATE POLICY "Users can see own sales" ON movimientos
  FOR SELECT
  USING (auth.uid() = user_id);
```

---

**✅ Todos los reportes están listos para implementar en tu dashboard administrativo.**
