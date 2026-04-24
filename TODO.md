# TODO: Dashboard Categorías con Productos Filtrados por ID

## Plan aprobado ✅

**Información Recopilada:**
```
App.js: 
- products[] con category_id ✅
- /dashboard → CategoryDashboard(categories) ❌ necesita products
CategoryDashboard.js:
- category-grid con cards simples 
- Solo muestra cat.name + count (0) ❌
- Click → /category/:id OK
```

**1. ✅ App.js - Pasar products a Dashboard**
```
<Route path=\"/dashboard\" element={<CategoryDashboard categories={categories} products={products} onAddCategory={...} />} />
```

**2. ✅ CategoryDashboard.js - Recibir + Filtrar**
```
✅ Receive products
✅ category.products = products.filter(p => p.category_id === cat.id)
✅ Card muestra: nombre + count + 1-3 miniaturas
✅ Click → /category/:id (existente)
```

**3. ✅ UI CategoryCard**
```
┌─ [Foto producto 1]
│  Nombre: Peluches (3)
│  [Foto 2] [Foto 3]
└─ [Ir a categoría →]
```

**Dependientes:**
```
✅ App.js (Route)
✅ CategoryDashboard.js (filtrado + UI)
❌ CategoryCard.css (estilos nuevos)
```

**Pasos siguientes:**
```
1. Editar App.js ✅
2. Refactor CategoryDashboard.js ✓
3. Test localhost:3000/dashboard
4. Estilos opcionales
```

**Estado:** Esperando aprobación para ejecutar edits
