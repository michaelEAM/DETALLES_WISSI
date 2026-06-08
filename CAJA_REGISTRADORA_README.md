# 🛒 CAJA REGISTRADORA - IMPLEMENTACIÓN COMPLETA

## ✅ LO QUE SE CREÓ

### 1️⃣ Componentes React
- **CajaRegistradora.jsx** - Componente principal con:
  - Versión Desktop (2 columnas)
  - Versión Móvil (pantalla completa + botón flotante)
  - Filtrado automático de productos (stock_tienda > 0)
  - Búsqueda por nombre y código
  - Escáner de código de barras integrado
  - Carrito local independiente
  - Modal de factura con opción de descargar PDF

### 2️⃣ Estilos CSS
- **caja-registradora.css** - Estilos completos y responsive:
  - Desktop: Layout 2 columnas (productos izquierda, carrito derecha)
  - Móvil: Pantalla completa con botón flotante del carrito
  - Modal de factura elegante
  - Animaciones suaves
  - Diseño moderno y profesional

### 3️⃣ Funciones Supabase
- **finalizarVentaCaja()** en SupabaseService.js:
  - Registra venta en tabla `ventas`
  - Registra detalles en tabla `detalle_ventas`
  - Decrementa `stock_tienda` (NO bodega)
  - Actualiza `stock` total
  - Registra movimiento de tipo "VENTA_CAJA"
  - Genera número de factura único

### 4️⃣ Rutas React Router
- `/caja` - Nueva ruta agregada en App.js
- Botón "Caja Registradora" en Home.js

### 5️⃣ Tablas Supabase (pendiente crear)
- `ventas` - Registro principal de ventas
- `detalle_ventas` - Detalles de cada venta

---

## 📋 CARACTERÍSTICAS IMPLEMENTADAS

### 🔍 Búsqueda y Filtrado
- ✅ Filtro automático: solo productos con `stock_tienda > 0`
- ✅ Búsqueda por nombre o descripción
- ✅ Búsqueda por código de barras
- ✅ Escáner de código integrado (reutiliza BarcodeScanner)

### 🛒 Carrito
- ✅ Agregar/quitar productos
- ✅ Aumentar/disminuir cantidad
- ✅ Validación de stock máximo
- ✅ Cálculo de subtotal y total
- ✅ Eliminar items individuales
- ✅ Limpiar carrito completo

### 💳 Venta y Factura
- ✅ Finalizar venta con validaciones
- ✅ Generación automática de número de factura
- ✅ Registro en BD (ventas + detalles)
- ✅ Descuento automático de stock_tienda
- ✅ Actualización de stock total
- ✅ Registro de movimiento

### 📄 Factura Visual
- ✅ Modal elegante con información de venta
- ✅ Tabla de productos con cantidades y precios
- ✅ Total calculado
- ✅ Número de factura y fecha
- ✅ Botón "Descargar PDF" (requiere jsPDF)

### 📱 Responsive Design
- ✅ Desktop (768px+): Layout 2 columnas
- ✅ Móvil (<768px): Pantalla completa + botón flotante
- ✅ Detecta cambios de tamaño automáticamente
- ✅ Modal del carrito en móviles

---

## 🚀 PRÓXIMOS PASOS

### ⚠️ PASO 1: Instalar jsPDF (Requerido)

```bash
npm install jspdf
```

### ⚠️ PASO 2: Crear Tablas en Supabase

1. Abre tu consola de Supabase: https://app.supabase.com
2. Ve a **SQL Editor** → **New Query**
3. Copia y pega el SQL de `CAJA_REGISTRADORA_SETUP.md`
4. Ejecuta la consulta
5. Verifica que las tablas se crearon en **Table Editor**

### ✅ PASO 3: Prueba la Aplicación

1. Ve a Home.js
2. Haz clic en "🛒 Caja Registradora"
3. Navega a `/caja`
4. Deberías ver:
   - Lista de productos con `stock_tienda > 0`
   - Buscadores funcionales
   - Botón para escanear códigos
   - Carrito actualizado

### ✅ PASO 4: Realiza una Venta de Prueba

1. Busca un producto
2. Haz clic en "+ Agregar"
3. Ajusta la cantidad en el carrito
4. Haz clic en "Finalizar Venta"
5. Verifica la factura
6. Descarga el PDF
7. Revisa que el `stock_tienda` se decrementó en la BD

---

## 📊 VALIDACIONES IMPLEMENTADAS

### En Frontend (CajaRegistradora.jsx)
- ✅ No mostrar productos con stock_tienda ≤ 0
- ✅ Validar cantidad máxima al agregar
- ✅ Validar cantidad máxima en input
- ✅ Permitir solo números positivos
- ✅ Deshabilitar botón de agregar si no hay stock

### En Backend (SupabaseService.js)
- ✅ Validar existencia del producto
- ✅ Validar stock suficiente en tienda
- ✅ Validar cantidad válida
- ✅ Transacción atómica (todo o nada)
- ✅ Registrar todas las operaciones en movimientos

---

## 🔄 FLUJO COMPLETO DE VENTA

```
ANTES:
├─ Producto X
├─ stock_bodega: 100
├─ stock_tienda: 20
└─ stock total: 120

USUARIO VENDE 5 UNIDADES:
├─ Ve solo productos con stock_tienda > 0 ✓
├─ Agrega 5 unidades al carrito ✓
├─ Finaliza venta ✓
└─ Sistema:
   ├─ Crea registro en tabla `ventas` ✓
   ├─ Crea 1 registro en `detalle_ventas` ✓
   ├─ stock_tienda: 20 → 15 (DECREMENTA) ✓
   ├─ stock total: 120 → 115 (ACTUALIZA) ✓
   ├─ Registra movimiento tipo "VENTA_CAJA" ✓
   └─ Muestra factura con número único ✓

DESPUÉS:
├─ Producto X
├─ stock_bodega: 100 (SIN CAMBIOS)
├─ stock_tienda: 15 (DECREMENTADO)
└─ stock total: 115 (ACTUALIZADO)

REGISTRO EN MOVIMIENTOS:
├─ tipo: "VENTA_CAJA"
├─ cantidad: 5
├─ stock_bodega_anterior: 100
├─ stock_bodega_nuevo: 100 (SIN CAMBIOS)
├─ stock_tienda_anterior: 20
├─ stock_tienda_nuevo: 15
└─ observaciones: "Venta Caja Registradora - 5 unidad(es) - Factura: FAC-..."
```

---

## 📁 ARCHIVOS CREADOS/MODIFICADOS

### Nuevos Archivos ✨
- ✅ `src/components/CajaRegistradora.jsx` (600+ líneas)
- ✅ `src/components/caja-registradora.css` (800+ líneas)
- ✅ `CAJA_REGISTRADORA_SETUP.md` (Setup instructions)

### Archivos Modificados 📝
- ✅ `src/App.js` - Agregada ruta `/caja`
- ✅ `src/components/Home.js` - Agregado botón "Caja Registradora"
- ✅ `src/services/SupabaseService.js` - Agregada función `finalizarVentaCaja()`

---

## 🔑 PUNTOS IMPORTANTES

### ✅ Stock_Tienda
- **Solo se decrementa en venta** (stock_tienda -= cantidad)
- Representa lo vendido/en caja
- Debe tener stock > 0 para vender

### ✅ Stock_Bodega
- **Jamás se decrementa en venta**
- Solo se modifica en traslados bodega→tienda
- Representa inventario real

### ✅ Stock Total
- **Siempre se actualiza** (stock = bodega + tienda)
- Se mantiene consistente
- Auditado en tabla movimientos

### ✅ Número de Factura
- Generado automáticamente con timestamp
- Formato: `FAC-{timestamp}`
- Único por venta
- Se guarda en BD

### ✅ Carrito
- **Independiente** del carrito global de ProductList
- Usa estado local del componente
- Solo válido para vendedores en caja

---

## 🎨 DISEÑO

### Desktop (≥768px)
```
┌─────────────────────────────────────────────────┐
│ 🛒 Caja Registradora          [Volver]         │
├────────────────────────┬──────────────────────┤
│                        │                      │
│  Productos Disponibles │  🛒 Carrito         │
│                        │                      │
│  [Búsqueda]            │  [Items...]         │
│  [Escanear]            │                      │
│                        │  Subtotal: $X       │
│  [Producto 1]          │  Total:    $X       │
│  [Producto 2]          │                      │
│  [Producto 3]          │  [Finalizar Venta]  │
│  ...                   │                      │
│                        │                      │
└────────────────────────┴──────────────────────┘
```

### Móvil (<768px)
```
┌──────────────────────────────┐
│ Caja Registradora      [←]    │
├──────────────────────────────┤
│ [Búsqueda] [📷 Escanear]    │
├──────────────────────────────┤
│                              │
│  [Producto 1]        [+]    │
│  [Producto 2]        [+]    │
│  [Producto 3]        [+]    │
│  ...                        │
│                              │
│              🛒 (badge: 5)  │
│              ↑              │
│         Botón flotante      │
│                              │
└──────────────────────────────┘

Al tocar 🛒:
┌──────────────────────────────┐
│ Carrito (5)            [✕]   │
├──────────────────────────────┤
│ [Item 1] 2x $50.00    −[2]+  │
│ [Item 2] 3x $30.00    −[3]+  │
├──────────────────────────────┤
│ Total: $250.00              │
│ [Comprar]                   │
│ [Limpiar]                   │
└──────────────────────────────┘
```

---

## 🧪 TESTING

### Test 1: Crear un Producto
1. Ve a Dashboard
2. Crea producto con stock=20
3. stock_bodega debería ser 20
4. stock_tienda debería ser 0

### Test 2: Acceder a Caja
1. Ve a Home.js
2. Click "Caja Registradora"
3. Deberías ver productos SOLO si stock_tienda > 0

### Test 3: Realizar Venta
1. Agrega producto(s) al carrito
2. Finaliza venta
3. Verifica:
   - Factura aparece ✓
   - Número único ✓
   - Tabla de productos ✓
   - Total correcto ✓

### Test 4: Validar Stock
1. Abre BD después de venta
2. Verifica `products`:
   - stock_tienda disminuyó ✓
   - stock_bodega sin cambios ✓
   - stock se actualizó ✓
3. Verifica `movimientos`:
   - tipo="VENTA_CAJA" ✓
   - valores correctos ✓
4. Verifica `ventas`:
   - registro creado ✓
   - número único ✓
5. Verifica `detalle_ventas`:
   - registros creados ✓
   - cantidad y precios correctos ✓

---

## 🐛 TROUBLESHOOTING

### Error: "Tablas no encontradas"
→ Ejecuta el SQL de CAJA_REGISTRADORA_SETUP.md

### Error: "jsPDF no está instalado"
→ Ejecuta: `npm install jspdf`

### PDF no descarga
→ Verifica consola (F12) para errores
→ Asegúrate que jsPDF está instalado

### Productos no aparecen
→ Verifica que tengan stock_tienda > 0
→ Abre consola para ver logs de debug

### Stock no se actualiza
→ Verifica permisos de Supabase RLS
→ Revisa console para errores de BD

---

## 📞 SOPORTE

Si encuentras problemas:
1. Abre consola (F12)
2. Revisa los logs de error
3. Verifica que las tablas existen
4. Comprueba que jsPDF está instalado
5. Revisa que los productos tienen stock_tienda > 0

---

## ✨ CARACTERÍSTICAS FUTURAS (Opcionales)

- Descuentos/promociones
- Impuestos
- Métodos de pago
- Devoluciones
- Reportes de venta
- Auditoría de usuario
- Backup automático

¡Todo listo para usar! 🚀
