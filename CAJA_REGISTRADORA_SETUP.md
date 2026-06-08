# 📋 INSTRUCCIONES PARA CREAR TABLAS EN SUPABASE

## ⚠️ IMPORTANTE: Ejecuta este SQL en la Consola de Supabase

Copia y pega el siguiente código en: **SQL Editor → New Query** en tu proyecto Supabase

```sql
-- ═══════════════════════════════════════════════════════════
-- CREAR TABLA: ventas
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS ventas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_factura VARCHAR(255) NOT NULL UNIQUE,
  fecha TIMESTAMP NOT NULL DEFAULT NOW(),
  total DECIMAL(10, 2) NOT NULL,
  cantidad_productos INT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════
-- CREAR TABLA: detalle_ventas
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS detalle_ventas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venta_id UUID NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════
-- CREAR ÍNDICES PARA MEJOR RENDIMIENTO
-- ═══════════════════════════════════════════════════════════
CREATE INDEX idx_ventas_fecha ON ventas(fecha);
CREATE INDEX idx_ventas_numero_factura ON ventas(numero_factura);
CREATE INDEX idx_detalle_ventas_venta_id ON detalle_ventas(venta_id);
CREATE INDEX idx_detalle_ventas_producto_id ON detalle_ventas(producto_id);

-- ═══════════════════════════════════════════════════════════
-- HABILITACIÓN DE POLÍTICAS RLS (si es necesario)
-- ═══════════════════════════════════════════════════════════
-- Si tienes RLS habilitado, descomenta las siguientes líneas:

-- ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE detalle_ventas ENABLE ROW LEVEL SECURITY;

-- CREATE POLICY "Enable read access for all users" ON ventas
--   FOR SELECT USING (true);

-- CREATE POLICY "Enable insert for authenticated users" ON ventas
--   FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- CREATE POLICY "Enable read access for all users" ON detalle_ventas
--   FOR SELECT USING (true);

-- CREATE POLICY "Enable insert for authenticated users" ON detalle_ventas
--   FOR INSERT WITH CHECK (auth.role() = 'authenticated');
```

## 📝 PASOS:

1. **Abre tu consola Supabase:**
   - Ve a https://app.supabase.com
   - Selecciona tu proyecto
   - Haz clic en "SQL Editor"

2. **Crea una nueva consulta:**
   - Click en "+ New Query"

3. **Copia y pega el SQL anterior**

4. **Ejecuta la consulta:**
   - Click en "Run" o presiona `Ctrl+Enter`

5. **Verifica que se crearon las tablas:**
   - Ve a "Table Editor"
   - Deberías ver:
     - `ventas`
     - `detalle_ventas`

## ✅ ESTRUCTURA DE TABLAS

### Tabla: `ventas`
| Campo | Tipo | Descripción |
|-------|------|-----------|
| id | UUID | ID único de la venta |
| numero_factura | VARCHAR | Número de factura único |
| fecha | TIMESTAMP | Fecha y hora de la venta |
| total | DECIMAL | Total de la venta |
| cantidad_productos | INT | Cantidad de productos vendidos |
| created_at | TIMESTAMP | Fecha de creación |

### Tabla: `detalle_ventas`
| Campo | Tipo | Descripción |
|-------|------|-----------|
| id | UUID | ID único del detalle |
| venta_id | UUID | FK a tabla ventas |
| producto_id | UUID | FK a tabla products |
| cantidad | INT | Cantidad vendida |
| precio_unitario | DECIMAL | Precio por unidad |
| subtotal | DECIMAL | cantidad × precio_unitario |
| created_at | TIMESTAMP | Fecha de creación |

## 🔗 RELACIONES

```
ventas (1) ──── (n) detalle_ventas
   ↓
   └─── (n) products
```

## 📦 INSTALAR JSPDF

En tu terminal, ejecuta:

```bash
npm install jspdf
```

O si usas yarn:

```bash
yarn add jspdf
```

## 🎯 VERIFICACIÓN

Después de crear las tablas, deberías poder:

✅ Acceder a /caja en la app
✅ Ver productos con stock_tienda > 0
✅ Agregar productos al carrito
✅ Finalizar venta
✅ Ver factura con número único
✅ Descargar PDF
✅ Ver stock_tienda decrementado en products

## 🚀 FLUJO COMPLETO

1. Usuario navega a `/caja`
2. Ve productos donde `stock_tienda > 0`
3. Agrega productos al carrito
4. Finaliza venta
5. Sistema:
   - ✅ Crea registro en `ventas`
   - ✅ Crea registros en `detalle_ventas`
   - ✅ Decrementa `stock_tienda`
   - ✅ Registra en `movimientos`
   - ✅ Muestra factura con PDF
6. Usuario descarga PDF

¡Listo! 🎉
