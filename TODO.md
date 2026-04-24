# Plan: Agregar opción de cámara para subir imágenes

## Objetivo
Permitir que el usuario pueda **tomar una foto directamente desde la cámara** del dispositivo (celular, tablet, laptop) además de elegir archivos de la galería, en todos los formularios donde se suben imágenes de productos.

## Archivos a editar
1. [x] `src/components/ProductForm.js` — Formulario independiente de agregar producto
2. [x] `src/components/CategoryDetail.js` — Modal de agregar/editar producto en el dashboard
3. [x] `src/components/product-styles.css` — Estilos para los nuevos botones

## Detalle técnico
- Usar inputs ocultos (`display:none`) con `accept="image/*"` y `capture="environment"`.
- Activar los inputs mediante botones visibles con `ref.current.click()`.
- En móviles: el botón "Tomar foto" abre la cámara nativa; "Elegir archivo" abre la galería.
- En desktop: ambos actúan como selector de archivo (degradado elegante).
- No se instala ninguna librería adicional; usa APIs nativas de HTML5.

