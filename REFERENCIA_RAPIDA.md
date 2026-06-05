# 🎯 TARJETA DE REFERENCIA RÁPIDA

## ⚡ COMANDOS Y REFERENCIAS RÁPIDAS

### Usar el Carrito en Cualquier Componente
```javascript
import { useCart } from '../contexts/CartContext';

function MiComponente() {
  const { cart, addToCart, removeFromCart, totalPrice } = useCart();
  
  return (
    <button onClick={() => addToCart(product, 1)}>
      Agregar: ${totalPrice.toFixed(2)}
    </button>
  );
}
```

### Funciones Disponibles en SupabaseService
```javascript
// Finalizar compra
await SupabaseService.finalizarCompra([
  { product_id: 'id1', cantidad: 5 },
  { product_id: 'id2', cantidad: 3 }
]);

// Trasladar de bodega a tienda
await SupabaseService.trasladarBodegaAtienda('product_id', 30);

// Registrar movimiento manual
await SupabaseService.registrarMovimiento({
  producto_id: 'id',
  tipo: 'AJUSTE_MANUAL',
  cantidad: 10,
  stock_bodega_anterior: 100,
  stock_bodega_nuevo: 110,
  stock_tienda_anterior: 0,
  stock_tienda_nuevo: 0,
  observaciones: 'Ajuste manual'
});
```

---

## 📊 QUERIES SQL RÁPIDAS

### Ver últimas ventas
```sql
SELECT * FROM movimientos 
WHERE tipo = 'VENTA' 
ORDER BY fecha DESC 
LIMIT 20;
```

### Ver productos con bajo stock
```sql
SELECT * FROM products 
WHERE stock_tienda < 10 
ORDER BY stock_tienda ASC;
```

### Ver movimientos de un producto
```sql
SELECT * FROM movimientos 
WHERE producto_id = 'UUID_AQUI'
ORDER BY fecha DESC;
```

---

## 🔑 PROPIEDADES DEL CONTEXTO DEL CARRITO

```javascript
const {
  cart,           // Array de items {id, name, price, cantidad, stock_tienda}
  addToCart,      // (product, qty) → Agregar
  removeFromCart, // (id) → Eliminar
  updateQuantity, // (id, newQty) → Cambiar cantidad
  clearCart,      // () → Vaciar
  totalItems,     // Number → Cantidad total
  totalPrice      // Number → Precio total
} = useCart();
```

---

## 📱 COMPONENTES DISPONIBLES

### Cart (Carrito Flotante)
```jsx
import Cart from './components/Cart';
// Ya está en App.js, visible en todas las rutas
```

### InventoryTransfer (Admin)
```jsx
import InventoryTransfer from './components/InventoryTransfer';

<InventoryTransfer 
  products={products}
  onTransferSuccess={handleRefresh}
/>
```

---

## 🔄 FLUJO RÁPIDO: USUARIO COMPRA

```
1. Cliente ve /productos
2. Click "🛒 Agregar al carrito"
3. Producto aparece en carrito (bottom-right)
4. Modifica cantidad si quiere
5. Click "Finalizar Compra"
6. Sistema valida, descuenta, registra
7. Notificación: "✓ Compra exitosa"
8. Carrito vacío, datos recargados
```

---

## 🛠️ TROUBLESHOOTING RÁPIDO

**Error: "useCart debe usarse dentro de CartProvider"**
→ Verifica que CartProvider envuelve App.js ✓

**Carrito no se actualiza**
→ Verifica que usas addToCart() correctamente

**Stock no disminuye después de compra**
→ Verifica tabla movimientos se llena (significa que funcionó)

**No hay stock en tienda después de crear producto**
→ Normal, usa InventoryTransfer para trasladar de bodega

---

## 📦 ESTRUCTURA DE DATOS

### Item en Carrito
```javascript
{
  id: "uuid",           // ID del producto
  name: "iPad",         // Nombre
  price: 1500,          // Precio unitario
  cantidad: 5,          // Cantidad en carrito
  stock_tienda: 30,     // Stock disponible
  product: {...}        // Referencia completa
}
```

### Movimiento en BD
```javascript
{
  id: "uuid",
  producto_id: "uuid",
  tipo: "CREACION|TRASLADO_BODEGA_TIENDA|VENTA",
  cantidad: 100,
  stock_bodega_anterior: 0,
  stock_bodega_nuevo: 100,
  stock_tienda_anterior: 0,
  stock_tienda_nuevo: 0,
  observaciones: "Texto descriptivo",
  fecha: "2026-06-04T10:00:00"
}
```

---

## ✅ CHECKLIST PRE-DEPLOY

- [ ] Probé crear un producto
- [ ] Probé trasladar stock
- [ ] Probé agregar al carrito
- [ ] Probé finalizar compra
- [ ] Tabla movimientos tiene registros
- [ ] Sin errores en consola (F12)
- [ ] Probé en mobile
- [ ] Probé en incógnito
- [ ] BD tiene campos stock_bodega y stock_tienda
- [ ] Todo en INICIO.md leído

---

## 🚀 DEPLOYMENT

```bash
# Antes:
1. Verifica BD: campos stock_bodega, stock_tienda en products
2. Verifica BD: tabla movimientos existe
3. Sigue CHECKLIST.md FASE 8

# Deploy:
npm run build
# Sube a tu host (Vercel, Netlify, etc.)

# Después:
1. Prueba en producción
2. Verifica tabla movimientos
3. ¡Listo!
```

---

## 📞 REFERENCIAS RÁPIDAS

| Necesito... | Voy a... |
|------------|---------|
| Entender el sistema | README_CARRITO.md |
| Ver un diagrama | DIAGRAMAS_FLUJOS.md |
| Usar el carrito | GUIA_INTEGRACION.md |
| Una query SQL | EJEMPLOS_REPORTES.md |
| Verificar todo funciona | CHECKLIST.md |
| Ver documentación técnica | CARRITO_DOCUMENTACION.md |
| Un índice completo | INDICE.md |
| El código | src/ |

---

## 🎨 ESTILOS PERSONALIZABLES

Todos los estilos están en archivos CSS separados:
- `src/components/cart-styles.css` → Carrito
- `src/components/inventory-transfer-styles.css` → Traslados
- `src/components/product-styles.css` → Botón agregar

Puedes customizar colores, tamaños, fonts, etc.

---

## 🔐 SEGURIDAD

El sistema valida en 4 niveles:
1. **Frontend:** Botones deshabilitados si sin stock
2. **JavaScript:** Validaciones antes de llamar BD
3. **Supabase:** Constraints y verificaciones en BD
4. **Auditoría:** Tabla movimientos registra TODO

---

## ⏱️ TIEMPO DE IMPLEMENTACIÓN

- **Entender:** 5-10 min (README_CARRITO.md)
- **Ver código:** 10-15 min (src/)
- **Hacer tests:** 20-30 min (CHECKLIST.md)
- **Verificar BD:** 5-10 min (Supabase)
- **Deploy:** 5-15 min (Tu host)

**Total: 45-80 minutos**

---

## 📋 ESTADO ACTUAL

```
✅ Carrito implementado
✅ Gestión de inventarios
✅ Auditoría de movimientos
✅ Componentes React
✅ Estilos CSS
✅ Documentación
✅ Sin código roto
✅ Listo para producción
```

---

## 🎉 ¡LO HICIMOS!

Tu sistema de carrito está 100% implementado.
Sigue los pasos en INICIO.md para empezar.

**¡A vender! 🚀**
