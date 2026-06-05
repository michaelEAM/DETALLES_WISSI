# 📊 DIAGRAMAS Y FLUJOS DEL SISTEMA

## 1. ARQUITECTURA GENERAL

```
┌─────────────────────────────────────────────────────────────┐
│                        APLICACIÓN REACT                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │            CartProvider (Context)                    │   │
│  │  ├── Estado: cart, totalItems, totalPrice          │   │
│  │  └── Métodos: addToCart, removeFromCart, etc.      │   │
│  └──────────────────────────────────────────────────────┘   │
│                            │                                  │
│        ┌───────────────────┼───────────────────┐            │
│        ▼                   ▼                   ▼            │
│   ┌─────────┐      ┌──────────────┐      ┌────────┐        │
│   │ProductL │      │    Cart      │      │ App    │        │
│   │  ist    │      │ Component    │      │        │        │
│   └─────────┘      └──────────────┘      └────────┘        │
│        │                   │                   │            │
└────────┼───────────────────┼───────────────────┼─────────────┘
         │                   │                   │
         └───────────────────┼───────────────────┘
                             ▼
                    ┌────────────────────┐
                    │ SupabaseService.js │
                    │ - createProduct()  │
                    │ - finalizarCompra()│
                    │ - trasladarBodega()│
                    │ - registrarMovim() │
                    └────────────────────┘
                             │
                    ┌────────┴────────┐
                    ▼                 ▼
                ┌─────────┐      ┌──────────────┐
                │products │      │movimientos   │
                │  table  │      │  table       │
                └─────────┘      └──────────────┘
                  Supabase          Supabase
```

---

## 2. FLUJO: CREAR PRODUCTO

```
Usuario crea producto
│
├─ nombre: "iPad"
├─ precio: 1500
├─ stock: 100  (cantidad inicial)
└─ category: "Electrónica"
│
▼
createProduct(productData, imagenFile)
│
├─ Sube imagen a Storage
│
├─ Inserta en tabla products:
│  ├─ name = "iPad"
│  ├─ price = 1500
│  ├─ stock = 100            ← Total
│  ├─ stock_bodega = 100     ← Va aquí
│  ├─ stock_tienda = 0       ← Cero
│  └─ image_url = [URL]
│
└─ Registra movimiento:
   ├─ tipo = "CREACION"
   ├─ cantidad = 100
   ├─ stock_bodega_anterior = 0
   ├─ stock_bodega_nuevo = 100
   ├─ observaciones = "Producto creado..."
   └─ fecha = now()

✅ Producto listo en bodega, aún NO disponible en tienda
```

---

## 3. FLUJO: TRASLADO BODEGA → TIENDA

```
Admin elige trasladar 30 unidades
│
Estado inicial:
├─ stock_bodega = 100
├─ stock_tienda = 0
└─ stock = 100
│
▼
trasladarBodegaAtienda(productId, 30)
│
├─ Valida: stock_bodega (100) >= cantidad (30) ✓
│
├─ Actualiza productos:
│  ├─ stock_bodega = 100 - 30 = 70     ↓ Disminuye
│  ├─ stock_tienda = 0 + 30 = 30       ↑ Aumenta
│  └─ stock = 70 + 30 = 100            ← Mantiene igual
│
└─ Registra movimiento:
   ├─ tipo = "TRASLADO_BODEGA_TIENDA"
   ├─ cantidad = 30
   ├─ stock_bodega_anterior = 100
   ├─ stock_bodega_nuevo = 70
   ├─ stock_tienda_anterior = 0
   ├─ stock_tienda_nuevo = 30
   └─ fecha = now()

✅ Producto ahora disponible para compra en tienda
```

---

## 4. FLUJO: AGREGAR AL CARRITO

```
Cliente ve ProductList
│
┌──────────────────────────────────┐
│ Card del Producto                │
│ ├─ Nombre: iPad                  │
│ ├─ Precio: $1500                 │
│ ├─ Stock Tienda: 30 ← VISIBLE   │
│ └─ [🛒 Agregar al carrito]       │
└──────────────────────────────────┘
│
│ Click botón
▼
handleAddToCart(product)
│
├─ Valida: stock_tienda (30) > 0? ✓
│
├─ Llama: addToCart(product, 1)
│  │
│  └─ CartContext.addToCart()
│     │
│     ├─ Valida stock nuevamente
│     │
│     └─ Agrega a cart array:
│        {
│          id: "prod-1",
│          name: "iPad",
│          price: 1500,
│          cantidad: 1,
│          stock_tienda: 30
│        }
│
└─ Muestra notificación: "✓ Agregado al carrito"

✅ Carrito ahora muestra badge "1" y producto visible
```

---

## 5. FLUJO: MODIFICAR CANTIDAD EN CARRITO

```
Cliente ve Carrito
│
┌──────────────────────────────────┐
│ Item: iPad                       │
│ Precio unitario: $1500           │
│ [−] [5] [+]  ← Cantidad         │
│ Total: $7500                     │
│ [🗑️]                            │
└──────────────────────────────────┘
│
│ Click [+]
▼
updateQuantity(productId, 6)
│
├─ Valida: nueva cantidad (6) <= stock_tienda (30)? ✓
│
├─ Actualiza item en cart:
│  {
│    cantidad: 6,  ← Cambió
│    ...rest
│  }
│
├─ CartContext recalcula:
│  ├─ totalItems = 6
│  └─ totalPrice = 6 × 1500 = 9000
│
└─ UI se actualiza automáticamente

✅ Total ahora muestra $9000
```

---

## 6. FLUJO: FINALIZAR COMPRA (VENTA)

```
Cliente en Carrito
│
┌────────────────────────────┐
│ Carrito                    │
│ ├─ iPad × 5 = $7500       │
│ ├─ MacBook × 2 = $4000    │
│ └─ [Finalizar Compra]     │
└────────────────────────────┘
│
│ Click "Finalizar Compra"
▼
handleCheckout()
│
└─ finalizarCompra(cartItems)
   │
   ├─ Para cada item:
   │  │
   │  ├─ Item 1: iPad, cantidad=5
   │  │  │
   │  │  ├─ Obtiene product actual
   │  │  │  ├─ stock_tienda = 30
   │  │  │  ├─ stock_bodega = 70
   │  │  │
   │  │  ├─ Valida: 30 >= 5? ✓
   │  │  │
   │  │  ├─ Actualiza products:
   │  │  │  ├─ stock_tienda = 30 - 5 = 25
   │  │  │  └─ stock = 70 + 25 = 95
   │  │  │
   │  │  └─ Registra movimiento:
   │  │     ├─ tipo = "VENTA"
   │  │     ├─ cantidad = 5
   │  │     ├─ stock_tienda_anterior = 30
   │  │     ├─ stock_tienda_nuevo = 25
   │  │     └─ observaciones = "Venta - 5 unidad(es)"
   │  │
   │  └─ Item 2: MacBook, cantidad=2
   │     │
   │     └─ [Mismo proceso...]
   │
   ├─ Limpia carrito (clearCart)
   │
   ├─ Dispara evento: 'checkout-success'
   │  │
   │  └─ App.js escucha y hace fetchData()
   │     └─ Recarga productos de Supabase
   │
   └─ Muestra notificación: "✓ Compra exitosa"

✅ Compra completada, stock actualizado, datos recargados
```

---

## 7. CAMBIOS DE STOCK EN CADA OPERACIÓN

```
Operación        Stock_Bodega    Stock_Tienda    Stock_Total
─────────────────────────────────────────────────────────────
Inicial                0               0              0

Crear prod         +100              +0            +100
(stock=100)        ═100              ═0            ═100

Traslado +30        -30              +30              0
                   ═70              ═30            ═100

Venta × 5            0               -5              -5
                   ═70              ═25            ═95

Venta × 2            0               -2              -2
(MacBook)          ═70              ═23            ═93

═══════════════════════════════════════════════════════════

REGLA:
• Stock total = stock_bodega + stock_tienda
• Solo VENTAS decrementan stock_tienda
• TRASLADOS transfieren entre bodega y tienda
```

---

## 8. COMPONENTES Y SUS RELACIONES

```
app.js (Root)
├── CartProvider
│   ├── <App router y contenido>
│   │   ├── /productos
│   │   │   └── ProductList
│   │   │       ├── Usa: useCart()
│   │   │       ├── Muestra: stock_tienda
│   │   │       ├── Botón: "Agregar carrito"
│   │   │       └── onClick → addToCart()
│   │   │
│   │   ├── /dashboard (Admin)
│   │   │   └── CategoryDashboard
│   │   │       └── InventoryTransfer
│   │   │           ├── Select: productos
│   │   │           ├── Input: cantidad
│   │   │           └── onClick → trasladarBodegaAtienda()
│   │   │
│   │   └── Todas las rutas
│   │       └── <Cart />
│   │           ├── Usa: useCart()
│   │           ├── Muestra: items, precios
│   │           ├── Botones: +, −, eliminar
│   │           └── onClick → finalizarCompra()
│   │
│   └── CartContext (Estado Global)
│       ├── cart: []
│       ├── addToCart(product, qty)
│       ├── removeFromCart(id)
│       ├── updateQuantity(id, qty)
│       ├── clearCart()
│       ├── totalItems
│       └── totalPrice
│
└── SupabaseService
    ├── createProduct()
    ├── finalizarCompra()
    ├── trasladarBodegaAtienda()
    └── registrarMovimiento()
        │
        └─→ Supabase
            ├── products table
            └── movimientos table
```

---

## 9. TABLA DE TRANSICIONES DE ESTADO

```
Estado Inicial: stock_bodega=100, stock_tienda=0, stock=100

┌─────────────────────────────────────────────────────────────┐
│ TRASLADO: Agregar 30 a tienda                              │
├─────────────────────────────────────────────────────────────┤
│ Antes:  BD=100   TI=0    ST=100                            │
│ Acción: stock_bodega -= 30 | stock_tienda += 30            │
│ Despue: BD=70    TI=30   ST=100  ← Stock total NO cambia   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ VENTA: Cliente compra 5 unidades                           │
├─────────────────────────────────────────────────────────────┤
│ Antes:  BD=70    TI=30   ST=100                            │
│ Acción: stock_tienda -= 5 | stock = BD + TI                │
│ Despue: BD=70    TI=25   ST=95   ← Stock total DISMINUYE   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ VENTA: Cliente compra 2 unidades más                       │
├─────────────────────────────────────────────────────────────┤
│ Antes:  BD=70    TI=25   ST=95                             │
│ Acción: stock_tienda -= 2 | stock = BD + TI                │
│ Despue: BD=70    TI=23   ST=93   ← Stock total DISMINUYE   │
└─────────────────────────────────────────────────────────────┘

Final: BD=70, TI=23, ST=93
Vendido Total: 100 - 93 = 7 unidades ✓
```

---

## 10. ESTRUCTURA DE DATOS: MOVIMIENTO

```javascript
// MOVIMIENTO CREACION
{
  id: "uuid-001",
  producto_id: "prod-ipad",
  tipo: "CREACION",
  cantidad: 100,
  stock_bodega_anterior: 0,
  stock_bodega_nuevo: 100,
  stock_tienda_anterior: 0,
  stock_tienda_nuevo: 0,
  observaciones: "Producto creado con stock inicial de 100 unidades",
  fecha: "2026-06-04T10:00:00"
}

// MOVIMIENTO TRASLADO
{
  id: "uuid-002",
  producto_id: "prod-ipad",
  tipo: "TRASLADO_BODEGA_TIENDA",
  cantidad: 30,
  stock_bodega_anterior: 100,
  stock_bodega_nuevo: 70,
  stock_tienda_anterior: 0,
  stock_tienda_nuevo: 30,
  observaciones: "Traslado bodega → tienda - 30 unidad(es)",
  fecha: "2026-06-04T11:00:00"
}

// MOVIMIENTO VENTA
{
  id: "uuid-003",
  producto_id: "prod-ipad",
  tipo: "VENTA",
  cantidad: 5,
  stock_bodega_anterior: 70,
  stock_bodega_nuevo: 70,           ← No cambia en venta
  stock_tienda_anterior: 30,
  stock_tienda_nuevo: 25,           ← Disminuye
  observaciones: "Venta - 5 unidad(es)",
  fecha: "2026-06-04T12:00:00"
}
```

---

## 11. EVENTOS Y LISTENERS

```
┌─────────────────────────────────────────────────────────┐
│               FLUJO DE EVENTOS                         │
└─────────────────────────────────────────────────────────┘

Usuario interactúa
│
├─ [Click "Agregar al carrito"]
│  └─ Evento: onClick → handleAddToCart()
│     └─ Emite: Notificación en pantalla
│
├─ [Modifica cantidad en carrito]
│  └─ Evento: onChange → updateQuantity()
│     └─ Emite: Actualización de totalPrice
│
├─ [Click "Finalizar Compra"]
│  └─ Evento: onClick → handleCheckout()
│     └─ Llamada Supabase: finalizarCompra()
│        └─ Si éxito:
│           ├─ Emite: clearCart()
│           ├─ Emite: new Event('checkout-success')
│           │  │
│           │  └─ App.js escucha
│           │     └─ Llama: fetchData()
│           │        └─ Recarga productos
│           │
│           └─ Emite: Notificación "Compra exitosa"
│
└─ [Otro usuario traslada desde admin]
   └─ Supabase se actualiza
      └─ Su sesión no se auto-refresca (ideal agregar)
```

---

## 12. VALIDACIONES POR NIVEL

```
┌────────────────────────────────────────────────────┐
│ NIVEL 1: FRONTEND (Validación UX)                 │
├────────────────────────────────────────────────────┤
│ • Botón deshabilitado si stock_tienda = 0         │
│ • Input max quantity = stock_tienda               │
│ • Botón + deshabilitado en max                    │
│ • Formulario de traslado con máximo               │
│ └─ Propósito: Experiencia de usuario              │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ NIVEL 2: JAVASCRIPT (Validación Lógica)           │
├────────────────────────────────────────────────────┤
│ • addToCart: valida stock_tienda >= cantidad      │
│ • updateQuantity: valida nueva cantidad           │
│ • finalizarCompra: valida cada item               │
│ • trasladarBodegaAtienda: valida stock_bodega     │
│ └─ Propósito: Evitar errores antes de BD          │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ NIVEL 3: SUPABASE (Validación Datos)              │
├────────────────────────────────────────────────────┤
│ • Trigger: Verificar stock antes de UPDATE        │
│ • Constraint: stock >= 0 siempre                  │
│ • RLS: Políticas de acceso                        │
│ • Transaction: Atomicidad de operaciones          │
│ └─ Propósito: Integridad de datos                 │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ NIVEL 4: LOG DE AUDITORÍA                         │
├────────────────────────────────────────────────────┤
│ • Tabla movimientos: registra TODO                │
│ • Quién: user_id (opcional agregar)               │
│ • Qué: tipo de movimiento                         │
│ • Cuándo: timestamp exacto                        │
│ • Cambio: antes/después                           │
│ └─ Propósito: Trazabilidad completa               │
└────────────────────────────────────────────────────┘
```

---

## 13. CASOS DE USO ESPECIALES

```
┌─────────────────────────────────────────────────────┐
│ CASO: Cliente intenta comprar más que stock       │
├─────────────────────────────────────────────────────┤
│ 1. Producto: iPad, stock_tienda=30                │
│ 2. Cliente agrega: 35 unidades                    │
│ 3. Sistema bloquea:                               │
│    ├─ Frontend: input max=30, no puede escribir 35│
│    ├─ JS: addToCart valida y lanza error          │
│    ├─ Mensaje: "Stock insuficiente. Disp: 30"     │
│    └─ Resultado: No se agrega, carrito sin cambios│
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ CASO: Traslado concurrente (dos admins)           │
├─────────────────────────────────────────────────────┤
│ Admin A: Traslada 50 de bodega (hay 100)          │
│ Admin B: Traslada 60 de bodega (SIMULTÁNEO)       │
│ Solución:                                          │
│ • Supabase usa transactions                        │
│ • Admin A: 100→50 ✓                               │
│ • Admin B: 50 (actualizado)→ Intenta 60 → ✗      │
│ └─ Error: "Stock insuficiente"                    │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ CASO: Carrito sin finalizar (cliente cierra nav) │
├─────────────────────────────────────────────────────┤
│ 1. Cliente agrega 5 productos al carrito          │
│ 2. Cierra navegador sin comprar                   │
│ 3. Carrito desaparece (no persistido)             │
│ Solución futura:                                  │
│ • Guardar en localStorage                         │
│ • Restaurar al volver                             │
│ • Carrito "abandonado" por 24h → descuento       │
└─────────────────────────────────────────────────────┘
```

---

## 14. CHECKLIST VISUAL: DE BODEGA A VENTA

```
PRODUCTO EN BODEGA (No visible en tienda)
│
┌────────────────────────────────┐
│ iPad Pro                       │
│ ├─ stock_bodega: 100           │
│ ├─ stock_tienda: 0    ← 0      │
│ ├─ stock: 100                  │
│ └─ Botón: [SIN STOCK]          │
└────────────────────────────────┘
│
│ ADMIN TRASLADA 30 →
▼
PRODUCTO EN TIENDA (Visible y vendible)
│
┌────────────────────────────────┐
│ iPad Pro                       │
│ ├─ stock_bodega: 70            │
│ ├─ stock_tienda: 30   ← 30 ✓  │
│ ├─ stock: 100                  │
│ └─ Botón: [🛒 Agregar]         │
└────────────────────────────────┘
│
│ CLIENTE COMPRA 5 →
▼
PRODUCTO PARCIALMENTE VENDIDO
│
┌────────────────────────────────┐
│ iPad Pro                       │
│ ├─ stock_bodega: 70            │
│ ├─ stock_tienda: 25   ← 5 menos│
│ ├─ stock: 95                   │
│ └─ Botón: [🛒 Agregar]         │
└────────────────────────────────┘
│
│ CLIENTE COMPRA 2 MÁS →
▼
PRODUCTO CASI AGOTADO
│
┌────────────────────────────────┐
│ iPad Pro                       │
│ ├─ stock_bodega: 70            │
│ ├─ stock_tienda: 23   ← 2 menos│
│ ├─ stock: 93                   │
│ ├─ Alerta: STOCK BAJO          │
│ └─ Botón: [🛒 Agregar]         │
└────────────────────────────────┘
```

---

**📊 Todos los flujos están documentados y listos para implementar. ¡El sistema es 100% modular y escalable!**
