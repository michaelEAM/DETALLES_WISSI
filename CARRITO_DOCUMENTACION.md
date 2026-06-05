# 🛒 DOCUMENTACIÓN - SISTEMA DE CARRITO Y GESTIÓN DE INVENTARIOS

## 📋 Tabla de Contenidos
1. [Descripción General](#descripción-general)
2. [Archivos Creados/Modificados](#archivos-creadosmodificados)
3. [Flujo de Datos](#flujo-de-datos)
4. [Guía de Uso](#guía-de-uso)
5. [Ejemplos de Código](#ejemplos-de-código)
6. [Estructura de BD](#estructura-de-bd)

---

## 📌 Descripción General

Se ha implementado un **sistema completo de carrito de compras con gestión de inventarios** en React + Supabase sin necesidad de backend adicional. El sistema gestiona:

✅ **Carrito de compras** - Agregar/eliminar/modificar cantidad  
✅ **Gestión de stock** - Validaciones de disponibilidad  
✅ **Registros de movimientos** - Auditoría de operaciones  
✅ **Traslado bodega → tienda** - Para administradores  
✅ **Finalizacion de ventas** - Descuento automático de stock  

---

## 📁 Archivos Creados/Modificados

### ✨ Archivos NUEVOS:

```
src/
├── contexts/
│   └── CartContext.jsx          (Context para manejo global del carrito)
├── components/
│   ├── Cart.jsx                 (Componente visual del carrito)
│   ├── cart-styles.css          (Estilos del carrito)
│   ├── InventoryTransfer.jsx    (Componente para traslados bodega→tienda)
│   └── inventory-transfer-styles.css
```

### 🔧 Archivos MODIFICADOS:

```
src/
├── services/
│   └── SupabaseService.js       (+ 3 nuevas funciones para carrito/movimientos)
├── components/
│   └── ProductList.js           (+ botón "Agregar al carrito")
│   └── product-styles.css       (+ estilos del botón y mensajes)
└── App.js                       (+ CartProvider + Cart component + evento checkout)
```

---

## 🔄 Flujo de Datos

### 1️⃣ Creación de Producto
```
Usuario crea producto con stock = 100
    ↓
createProduct() en SupabaseService
    ↓
Inserta: stock_bodega=100, stock_tienda=0, stock=100
    ↓
Registra movimiento tipo "CREACION"
```

### 2️⃣ Agregar al Carrito
```
Usuario ve ProductList → Click "Agregar al carrito"
    ↓
useCart() → addToCart(product)
    ↓
Valida stock_tienda disponible
    ↓
Agrega a estado del carrito (Cart Context)
    ↓
Muestra notificación de éxito
```

### 3️⃣ Finalizar Compra
```
Usuario click "Finalizar Compra" en el carrito
    ↓
finalizarCompra(cartItems) en SupabaseService
    ↓
Para cada producto:
  - Valida stock_tienda ≥ cantidad
  - Descuenta: stock_tienda = stock_tienda - cantidad
  - Actualiza: stock = stock_bodega + stock_tienda
  - Registra movimiento tipo "VENTA"
    ↓
Limpia carrito
    ↓
Dispara evento 'checkout-success' → App.js recarga datos
```

### 4️⃣ Traslado Bodega → Tienda
```
Admin usa InventoryTransfer component
    ↓
trasladarBodegaAtienda(productId, cantidad)
    ↓
Valida stock_bodega ≥ cantidad
    ↓
Actualiza:
  - stock_bodega = stock_bodega - cantidad
  - stock_tienda = stock_tienda + cantidad
  - stock = stock_bodega + stock_tienda (no cambia)
    ↓
Registra movimiento tipo "TRASLADO_BODEGA_TIENDA"
```

---

## 🚀 Guía de Uso

### Paso 1: Ya Integrado ✓
El sistema está completamente integrado en tu App.js:
- CartProvider envuelve toda la aplicación
- Componente Cart visible en todas las rutas
- ProductList con botón "Agregar al carrito"

### Paso 2: Mostrar InventoryTransfer (Opcional - Para Admin)
En CategoryDashboard.js o donde quieras:

```jsx
import InventoryTransfer from '../components/InventoryTransfer';

function CategoryDashboard({ products, ...props }) {
  const handleTransferSuccess = () => {
    // Recargar productos si es necesario
  };

  return (
    <div>
      {/* ... tu código existente ... */}
      <InventoryTransfer 
        products={products} 
        onTransferSuccess={handleTransferSuccess}
      />
    </div>
  );
}
```

### Paso 3: Usar el Hook useCart en Otros Componentes
```jsx
import { useCart } from '../contexts/CartContext';

function MiComponente() {
  const { cart, addToCart, removeFromCart, totalPrice } = useCart();
  
  return <div>Total: ${totalPrice.toFixed(2)}</div>;
}
```

---

## 💻 Ejemplos de Código

### Ejemplo 1: Agregar Producto (ProductList.js)
```jsx
function handleAddToCart(product) {
  try {
    const stockTienda = product.stock_tienda || 0;
    
    if (stockTienda <= 0) {
      throw new Error('Sin stock disponible');
    }
    
    addToCart(product, 1);
    setMessageCart({
      type: 'success',
      text: `✓ ${product.name} agregado al carrito`
    });
  } catch (error) {
    setMessageCart({ type: 'error', text: error.message });
  }
}
```

### Ejemplo 2: Finalizar Compra (Cart.jsx)
```jsx
async function handleCheckout() {
  setIsLoading(true);
  
  try {
    const cartItems = cart.map(item => ({
      product_id: item.id,
      cantidad: item.cantidad
    }));
    
    const result = await SupabaseService.finalizarCompra(cartItems);
    
    setMessage({ type: 'success', text: result.message });
    clearCart();
    
    // Recargar productos
    window.dispatchEvent(new Event('checkout-success'));
  } catch (error) {
    setMessage({ type: 'error', text: error.message });
  } finally {
    setIsLoading(false);
  }
}
```

### Ejemplo 3: Usar CartContext Hook
```jsx
import { useCart } from '../contexts/CartContext';

function MiCarrito() {
  const { 
    cart,              // Array de items
    addToCart,         // (product, cantidad) → agregar
    removeFromCart,    // (productId) → eliminar
    updateQuantity,    // (productId, newQty) → modificar
    clearCart,         // () → vaciar
    totalItems,        // number
    totalPrice         // number
  } = useCart();

  return (
    <div>
      <h3>Mi Carrito ({totalItems} items)</h3>
      <p>Total: ${totalPrice.toFixed(2)}</p>
    </div>
  );
}
```

### Ejemplo 4: Crear Producto con Stock Inicial
```jsx
// En tu componente de creación de producto:
const productData = {
  nombre: "Producto Test",
  descripcion: "Descripción...",
  precio: 100,
  stock: 150,        // ← Stock inicial → se pone en stock_bodega
  category_id: "cat-1",
  codigo: "PRD-001"
};

await SupabaseService.createProduct(productData, imageFile);
// Resultado:
// - stock_bodega = 150
// - stock_tienda = 0
// - stock = 150
// - Movimiento registrado automáticamente
```

---

## 📊 Estructura de Base de Datos

### Tabla: products
```sql
- id (UUID)
- name (VARCHAR)
- code (VARCHAR)
- description (TEXT)
- price (NUMERIC)
- stock (INTEGER)              -- Total: bodega + tienda
- stock_bodega (INTEGER)       -- Inventario en bodega
- stock_tienda (INTEGER)       -- Inventario disponible en tienda
- category_id (UUID FK)
- image_url (VARCHAR)
- created_at (TIMESTAMP)
```

### Tabla: movimientos
```sql
- id (UUID)
- producto_id (UUID FK)
- tipo (VARCHAR)               -- CREACION, VENTA, TRASLADO_BODEGA_TIENDA
- cantidad (INTEGER)
- stock_bodega_anterior (INTEGER)
- stock_bodega_nuevo (INTEGER)
- stock_tienda_anterior (INTEGER)
- stock_tienda_nuevo (INTEGER)
- observaciones (TEXT)
- fecha (TIMESTAMP)
```

---

## 🔒 Validaciones Implementadas

### Stock_tienda
✓ No se puede vender más que stock_tienda disponible  
✓ Al crear producto, stock_tienda = 0  
✓ Solo se incrementa con traslados desde bodega  

### Stock_bodega
✓ Contiene el inventario principal  
✓ No se decrementa por ventas  
✓ Se decrementa por traslados a tienda  

### Stock Total
✓ Siempre = stock_bodega + stock_tienda  
✓ Se actualiza automáticamente en cada operación  

---

## ⚙️ Funciones en SupabaseService.js

### 1. finalizarCompra(cartItems)
```javascript
/**
 * Procesa la venta y descuenta stock_tienda
 * @param {Array} cartItems - [{product_id, cantidad}, ...]
 * @returns {Object} {success, message, movimientos}
 */
await SupabaseService.finalizarCompra([
  { product_id: 'prod-1', cantidad: 5 },
  { product_id: 'prod-2', cantidad: 3 }
]);
```

### 2. trasladarBodegaAtienda(productId, cantidad)
```javascript
/**
 * Traslada inventario de bodega a tienda
 * @param {string} productId
 * @param {number} cantidad
 * @returns {Object} {success, message, nuevoStockBodega, nuevoStockTienda}
 */
await SupabaseService.trasladarBodegaAtienda('prod-1', 50);
```

### 3. registrarMovimiento(movimientoData)
```javascript
/**
 * Registra cualquier movimiento manual
 * @param {Object} movimientoData
 */
await SupabaseService.registrarMovimiento({
  producto_id: 'prod-1',
  tipo: 'AJUSTE_MANUAL',
  cantidad: 10,
  stock_bodega_anterior: 100,
  stock_bodega_nuevo: 110,
  stock_tienda_anterior: 20,
  stock_tienda_nuevo: 20,
  observaciones: 'Ajuste manual por inventario'
});
```

---

## 🎨 Componentes Visuales

### Cart.jsx
- ✓ Carrito flotante (fixed, bottom-right)
- ✓ Colapsable
- ✓ Lista de items con cantidad ajustable
- ✓ Resumen de precios
- ✓ Botón finalizar compra
- ✓ Mensajes de éxito/error

### InventoryTransfer.jsx
- ✓ Selector de producto
- ✓ Mostrar stock bodega/tienda actual
- ✓ Input cantidad con máximo
- ✓ Validaciones en tiempo real
- ✓ Mensajes de resultado

### ProductList.jsx (Actualizado)
- ✓ Botón "Agregar al carrito" por producto
- ✓ Muestra stock_tienda (no stock total)
- ✓ Notificaciones de éxito/error
- ✓ Deshabilitado si sin stock

---

## 📱 Responsividad

Todos los componentes son responsive:
- ✓ Mobile: Carrito ajusta a 90vw
- ✓ Tablet: Grid de 2-3 columnas
- ✓ Desktop: Layout óptimo

---

## 🐛 Manejo de Errores

El sistema valida:
- ❌ Stock insuficiente → Error claro
- ❌ Cantidad inválida → Bloquea formulario
- ❌ Producto no encontrado → Error en BD
- ✅ Transacción exitosa → Notificación
- ✅ Datos recargados automáticamente

---

## 🔄 Flujo Completo: Caso de Uso

```
1. INICIO
   Productos en BD: iPad (stock_bodega=50, stock_tienda=0)

2. TRASLADO
   Admin: "Trasladar 20 iPads a tienda"
   → stock_bodega=30, stock_tienda=20
   → Movimiento registrado

3. COMPRA
   Cliente: "Agrego 5 iPads al carrito"
   → Cliente ve stock_tienda=20, puede agregar
   → Carrito muestra total: $5,000
   → Click "Finalizar Compra"

4. VENTA
   Sistema:
   - Valida: 5 ≤ 20 ✓
   - Descuenta: stock_tienda=20-5=15
   - Actualiza: stock=30+15=45
   - Registra movimiento VENTA

5. RESULTADO
   BD ahora: stock_bodega=30, stock_tienda=15, stock=45
   Carrito: vacío
   Notificación: "Compra exitosa"
```

---

## 📞 Soporte

**Preguntas frecuentes:**

**P: ¿El carrito se persiste?**  
R: No, se limpia al recargar. Para persistencia, agregar localStorage en CartContext.

**P: ¿Puedo ver historial de movimientos?**  
R: Sí, todos están en tabla `movimientos`. Crear componente para listar.

**P: ¿Cómo reportar ventas?**  
R: Filtrar movimientos donde tipo='VENTA' y agrupar por rango de fechas.

**P: ¿Se pueden hacer devoluciones?**  
R: Fácil de agregar: crear movimiento tipo 'DEVOLUCION' que incremente stock_tienda.

---

**✅ Sistema completamente implementado y listo para usar.**
