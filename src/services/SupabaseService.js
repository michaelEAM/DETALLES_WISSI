import { supabase } from '../supabaseClient'

// ✅ SUPABASE SERVICE - Funciones limpias y probadas
// Upload image to Storage
// =========================================================
// AJUSTAR INVENTARIO FÍSICO
// =========================================================

export async function ajustarInventarioFisico(
  productId,
  cantidadFisica,
  ubicacion
) {
  try {
    // 1. Buscar producto actual
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select(`
        id,
        name,
        stock,
        stock_bodega,
        stock_tienda
      `)
      .eq('id', productId)
      .single();

    if (fetchError) {
      throw new Error(
        `Error obteniendo producto: ${fetchError.message}`
      );
    }

    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // =======================================================
    // STOCKS ANTERIORES
    // =======================================================

    const stockAnterior =
      Number(product.stock || 0);

    const stockBodegaAnterior =
      Number(product.stock_bodega || 0);

    const stockTiendaAnterior =
      Number(product.stock_tienda || 0);

    const cantidad =
      Number(cantidadFisica);

    if (!Number.isFinite(cantidad) || cantidad < 0) {
      throw new Error(
        `Cantidad física inválida para ${product.name}`
      );
    }

    // =======================================================
    // CALCULAR NUEVOS STOCKS
    // =======================================================

    let nuevoStockBodega =
      stockBodegaAnterior;

    let nuevoStockTienda =
      stockTiendaAnterior;

    if (ubicacion === 'bodega') {

      nuevoStockBodega =
        cantidad;

    } else if (ubicacion === 'tienda') {

      nuevoStockTienda =
        cantidad;

    } else {

      throw new Error(
        `Ubicación inválida: ${ubicacion}`
      );

    }

    // El stock total es bodega + tienda
    const nuevoStock =
      nuevoStockBodega +
      nuevoStockTienda;

    // =======================================================
    // CALCULAR DIFERENCIA
    // =======================================================

    const stockUbicacionAnterior =
      ubicacion === 'bodega'
        ? stockBodegaAnterior
        : stockTiendaAnterior;

    const diferencia =
      cantidad -
      stockUbicacionAnterior;

    // =======================================================
    // ACTUALIZAR PRODUCTO
    // =======================================================

    const { data: productoActualizado, error: updateError } =
      await supabase
        .from('products')
        .update({
          stock: nuevoStock,
          stock_bodega: nuevoStockBodega,
          stock_tienda: nuevoStockTienda
        })
        .eq('id', productId)
        .select()
        .single();

    if (updateError) {
      throw new Error(
        `Error actualizando inventario: ${updateError.message}`
      );
    }

    // =======================================================
    // REGISTRAR MOVIMIENTO
    // =======================================================

    const tipoMovimiento =
      diferencia === 0
        ? 'AJUSTE_INVENTARIO'
        : diferencia > 0
          ? 'AJUSTE_ENTRADA'
          : 'AJUSTE_SALIDA';

    await registrarMovimiento({

      producto_id:
        productId,

      tipo:
        tipoMovimiento,

      cantidad:
        Math.abs(diferencia),

      stock_bodega_anterior:
        stockBodegaAnterior,

      stock_bodega_nuevo:
        nuevoStockBodega,

      stock_tienda_anterior:
        stockTiendaAnterior,

      stock_tienda_nuevo:
        nuevoStockTienda,

      observaciones:
        `Conteo físico - ${ubicacion}. ` +
        `Stock anterior: ${stockUbicacionAnterior}. ` +
        `Stock contado: ${cantidad}. ` +
        `Diferencia: ${diferencia}.`

    });

    return {
      success: true,

      producto: productoActualizado,

      diferencia,

      stockAnterior,

      nuevoStock,

      stockBodegaAnterior,

      nuevoStockBodega,

      stockTiendaAnterior,

      nuevoStockTienda
    };

  } catch (error) {

    console.error(
      '❌ Error ajustando inventario:',
      error
    );

    throw error;
  }
}


export async function uploadImage(file, categoryId, productName = 'product') {
  if (!file) throw new Error('No file provided');
  if (!categoryId) throw new Error('Category ID required');

  const fileExt = file.name.split('.').pop()
  const safeName = productName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20);
  const fileName = `${safeName}-${Date.now()}.${fileExt}`
  const filePath = `${categoryId}/${fileName}`

  console.log(`📤 Upload: ${filePath}`);

  const { error } = await supabase.storage
    .from('productos')
    .upload(filePath, file)

  if (error) throw new Error(`Upload failed: ${error.message}`)

  const { data: urlData } = supabase.storage.from('productos').getPublicUrl(filePath)
  return urlData?.publicUrl || `https://nupdkgpfgzbhllfsqjgz.supabase.co/storage/v1/object/public/productos/${filePath}`
}

export async function createProduct(productData, file) {
  let imageUrl = null

  if (file) {
    imageUrl = await uploadImage(
      file,
      productData.category_id,
      productData.nombre
    )
  }

  const uniqueCode = `${productData.codigo || 'P' + Date.now()}`.substring(0, 20);
  const stockInicial = Number(productData.stock) || 0;

  // 🔍 DEBUG ANTES DEL INSERT
  console.log('========== CREATE PRODUCT ==========');
  console.log('productData:', productData);
  console.log('stock recibido:', productData.stock);
  console.log('stockInicial:', stockInicial);

const { data, error } = await supabase
  .from('products')
  .insert([{
    name: productData.nombre,
    code: uniqueCode,
    description: productData.descripcion || '',
    price: Number(productData.precio) || 0,
    stock: stockInicial,
    stock_bodega: stockInicial,
    stock_tienda: 0,
    category_id: productData.category_id,
    proveedor: productData.proveedor?.trim() || null, // ➕
    image_url: imageUrl
  }])
  .select('id, name, code, description, price, stock, stock_bodega, stock_tienda, category_id, proveedor, image_url, created_at') // ➕
  .single()

  if (error) throw new Error(`Create product failed: ${error.message}`)

  // 🔍 DEBUG DESPUÉS DEL INSERT
  console.log('========== PRODUCTO GUARDADO ==========');
  console.log(data);
  console.log('stock guardado:', data.stock);
  console.log('stock_bodega guardado:', data.stock_bodega);
  console.log('stock_tienda guardado:', data.stock_tienda);

  try {
    await registrarMovimiento({
      producto_id: data.id,
      tipo: 'CREACION',
      cantidad: stockInicial,
      stock_bodega_anterior: 0,
      stock_bodega_nuevo: stockInicial,
      stock_tienda_anterior: 0,
      stock_tienda_nuevo: 0,
      observaciones: `Producto creado con stock inicial de ${stockInicial} unidades`
    });
  } catch (movError) {
    console.warn('⚠️ Movimiento no registrado:', movError.message);
  }

  return data
}

export async function updateProduct(id, productData) {
  // 1. Leer el stock actual
  const { data: actual, error: fetchError } = await supabase
    .from('products')
    .select('stock_bodega, stock_tienda')
    .eq('id', id)
    .single();

  if (fetchError) {
    throw new Error(`Update product failed: ${fetchError.message}`);
  }

  // 2. Si el formulario no envía cantidad, se conserva la de bodega
  const enviado = productData.stock;
  const stockBodega =
    enviado === undefined || enviado === null || enviado === ''
      ? Number(actual.stock_bodega) || 0
      : Number(enviado);

  if (!Number.isFinite(stockBodega) || stockBodega < 0) {
    throw new Error('La cantidad en bodega no es válida');
  }

  const stockTienda = Number(actual.stock_tienda) || 0;

  const updateData = {
    name: productData.nombre,
    code: productData.codigo,
    description: productData.descripcion || '',
    price: Number(productData.precio) || 0,
    stock_bodega: stockBodega,
    stock: stockBodega + stockTienda, // total = bodega + tienda
    category_id: productData.category_id
  };

  if (productData.proveedor !== undefined) {
    updateData.proveedor = productData.proveedor?.trim() || null;
  }

  if (productData.image_url) {
    updateData.image_url = productData.image_url;
  }

  const { data, error } = await supabase
    .from('products')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Update product failed: ${error.message}`);
  }

  return data;
}




function getPathFromUrl(url) {
  const urlObj = new URL(url);
  return urlObj.pathname.split('/storage/v1/object/public/productos/')[1];
}

export async function deleteProduct(id) {

  const { data: product, error: findError } = await supabase
    .from('products')
    .select('image_url')
    .eq('id', id)
    .single();

  if (findError) {
    throw new Error(findError.message);
  }

  console.log('PRODUCTO:', product);

  // 🔥 borrar imagen primero (si existe)
  if (product?.image_url) {
    try {
      const path = getPathFromUrl(product.image_url);

      console.log('PATH A ELIMINAR:', path);

      const { error: storageError } = await supabase.storage
        .from('productos')
        .remove([path]);

      if (storageError) {
        console.error('Storage error:', storageError);
      }

    } catch (err) {
      console.error('Error extrayendo path:', err.message);
    }
  }

  // 🔥 luego borrar producto
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }

  console.log('✅ Producto eliminado completamente');
}
// CATEGORÍAS
export async function getCategories() {
  // ✅ SIN order by - Evita error 'column created_at does not exist'
  const { data, error } = await supabase
    .from('categories')
    .select('*')

  if (error) throw new Error(`Get categories failed: ${error.message}`)
  return data.map(cat => ({
    id: cat.id,
    name: cat.name,
    description: '',
    products: [] // Frontend maneja productos por categoría
  }))
}

export async function createCategory(categoryData) {
  const { data, error } = await supabase
    .from('categories')
    .insert([{
      name: categoryData.name || categoryData.nombre
    }])
    .select()
    .single()

  if (error) throw new Error(`Create category failed: ${error.message}`)
  return data
}

export async function deleteCategory(id) {
  // 1. Eliminar productos relacionados
  await deleteProductsByCategory(id)
  // 2. Eliminar categoría
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
  if (error) throw new Error(`Delete category failed: ${error.message}`)
}

async function deleteProductsByCategory(categoryId) {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('category_id', categoryId)
  if (error) throw error
}

// 📋 UTILIDADES acac agregar las variable nuevas 
export async function getProductsByCategory(categoryId) {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, code, description, price, stock, stock_bodega, stock_tienda, category_id, image_url, created_at')
    .eq('category_id', categoryId)
  if (error) throw new Error(`Get products failed: ${error.message}`)
  return data
}

// carga los productos 
export async function getProducts() {
  const pageSize = 1000;
  const products = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('products')
.select('id, name, code, description, price, stock, stock_bodega, stock_tienda, category_id, proveedor, image_url, created_at')      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(`Get products failed: ${error.message}`);

    const page = data ?? [];
    products.push(...page);

    if (page.length < pageSize) break;
    from += pageSize;
  }

  console.log('📦 Productos cargados:', products.length);
  return products;
}

// ============================================
// 🛒 CARRITO Y VENTAS
// ============================================

/**
 * Finalizar compra - Descuenta del stock_bodega e incrementa stock_tienda y registra movimiento
 * @param {Array} cartItems - Array de {product_id, cantidad}
 * @returns {Object} - Resultado de la transacción
 */
export async function finalizarCompra(cartItems) {
  try {
    const movimientos = [];
    
    for (const item of cartItems) {
      // 1. Obtener producto actual
      const { data: product, error: fetchError } = await supabase
        .from('products')
        .select('*')
        .eq('id', item.product_id)
        .single();
      
      if (fetchError) throw new Error(`Error obteniendo producto: ${fetchError.message}`);
      
      const stockBodegaAnterior = product.stock_bodega || 0;
      const stockTiendaAnterior = product.stock_tienda || 0;
      const stockAnterior = product.stock || 0;
      
      // Validar que hay stock suficiente en bodega
      if (stockBodegaAnterior < item.cantidad) {
        throw new Error(`Stock insuficiente para ${product.name}. Disponible: ${stockBodegaAnterior}`);
      }
      
      // 2. Actualizar producto
      // Venta: decrementa bodega, incrementa tienda, stock total se mantiene
      const nuevoStockBodega = stockBodegaAnterior - item.cantidad;
      const nuevoStockTienda = stockTiendaAnterior + item.cantidad;
      const nuevoStock = (nuevoStockBodega + nuevoStockTienda); // Debería ser igual a stockAnterior
      
      const { error: updateError } = await supabase
        .from('products')
        .update({
          stock_bodega: nuevoStockBodega,
          stock_tienda: nuevoStockTienda,
          stock: nuevoStock
        })
        .eq('id', item.product_id);
      
      if (updateError) throw new Error(`Error actualizando producto: ${updateError.message}`);
      
      // 3. Registrar movimiento
      const { error: movError } = await supabase
        .from('movimientos')
        .insert([{
          producto_id: item.product_id,
          tipo: 'VENTA',
          cantidad: item.cantidad,
          stock_bodega_anterior: stockBodegaAnterior,
          stock_bodega_nuevo: nuevoStockBodega,
          stock_tienda_anterior: stockTiendaAnterior,
          stock_tienda_nuevo: nuevoStockTienda,
          observaciones: `Venta - ${item.cantidad} unidad(es)`,
          fecha: new Date().toISOString()
        }]);
      
      if (movError) throw new Error(`Error registrando movimiento: ${movError.message}`);
      
      movimientos.push({
        product_id: item.product_id,
        cantidadVendida: item.cantidad
      });
    }
    
    return {
      success: true,
      message: `Compra realizada exitosamente. ${cartItems.length} producto(s) vendido(s).`,
      movimientos
    };
  } catch (error) {
    console.error('❌ Error en finalizarCompra:', error);
    throw error;
  }
}

/**
 * Trasladar inventario de bodega a tienda
 * @param {string} productId - ID del producto
 * @param {number} cantidad - Cantidad a trasladar
 * @returns {Object} - Resultado del traslado
 */
export async function trasladarBodegaAtienda(productId, cantidad) {
  try {
    // 1. Obtener producto actual
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();
    
    if (fetchError) throw new Error(`Error obteniendo producto: ${fetchError.message}`);
    
    const stockBodegaAnterior = product.stock_bodega || 0;
    const stockTiendaAnterior = product.stock_tienda || 0;
    
    // Validar stock en bodega
    if (stockBodegaAnterior < cantidad) {
      throw new Error(`Stock en bodega insuficiente. Disponible: ${stockBodegaAnterior}`);
    }
    
    // 2. Actualizar inventarios
    const nuevoStockBodega = stockBodegaAnterior - cantidad;
    const nuevoStockTienda = stockTiendaAnterior + cantidad;
    const nuevoStock = nuevoStockBodega + nuevoStockTienda; // El total no cambia
    
    const { error: updateError } = await supabase
      .from('products')
      .update({
        stock_bodega: nuevoStockBodega,
        stock_tienda: nuevoStockTienda,
        stock: nuevoStock
      })
      .eq('id', productId);
    
    if (updateError) throw new Error(`Error actualizando producto: ${updateError.message}`);
    
    // 3. Registrar movimiento
    const { error: movError } = await supabase
      .from('movimientos')
      .insert([{
        producto_id: productId,
        tipo: 'TRASLADO_BODEGA_TIENDA',
        cantidad,
        stock_bodega_anterior: stockBodegaAnterior,
        stock_bodega_nuevo: nuevoStockBodega,
        stock_tienda_anterior: stockTiendaAnterior,
        stock_tienda_nuevo: nuevoStockTienda,
        observaciones: `Traslado bodega → tienda - ${cantidad} unidad(es)`,
        fecha: new Date().toISOString()
      }]);
    
    if (movError) throw new Error(`Error registrando movimiento: ${movError.message}`);
    
    return {
      success: true,
      message: `Traslado realizado. ${cantidad} unidad(es) trasladadas a tienda.`,
      nuevoStockBodega,
      nuevoStockTienda
    };
  } catch (error) {
    console.error('❌ Error en trasladarBodegaAtienda:', error);
    throw error;
  }
}

/**
 * Registrar movimiento de producto (creación, ajuste manual, etc.)
 * @param {Object} movimientoData - Datos del movimiento
 * @returns {Object} - Movimiento registrado
 */
export async function registrarMovimiento(movimientoData) {
  const { data, error } = await supabase
    .from('movimientos')
    .insert([{
      producto_id: movimientoData.producto_id,
      tipo: movimientoData.tipo || 'CREACION',
      cantidad: movimientoData.cantidad || 0,
      stock_bodega_anterior: movimientoData.stock_bodega_anterior || 0,
      stock_bodega_nuevo: movimientoData.stock_bodega_nuevo || 0,
      stock_tienda_anterior: movimientoData.stock_tienda_anterior || 0,
      stock_tienda_nuevo: movimientoData.stock_tienda_nuevo || 0,
      observaciones: movimientoData.observaciones || '',
      fecha: new Date().toISOString()
    }])
    .select()
    .single();
  
  if (error) throw new Error(`Registrar movimiento falló: ${error.message}`);
  return data;
}

/**
 * Finalizar venta en Caja Registradora
 *
 * Maneja:
 *
 * 1. Productos normales:
 *    - Descuenta stock_tienda.
 *    - Registra movimiento.
 *    - Guarda producto_id.
 *
 * 2. Ventas rápidas:
 *    - NO buscan producto en products.
 *    - NO descuentan inventario.
 *    - NO registran movimiento de inventario.
 *    - Guardan nombre y categoría.
 */
export async function finalizarVentaCaja(
  cartItems,
  paymentData = {}
) {
  try {

    // ============================================================
    // VALIDAR CARRITO
    // ============================================================

    if (
      !cartItems ||
      cartItems.length === 0
    ) {
      throw new Error(
        'No hay productos en el carrito.'
      );
    }

    const now = new Date();

    const numeroFactura =
      `FAC-${now.getTime()}`;

    // ============================================================
    // DATOS DEL PAGO
    // ============================================================

    const metodoPago =
      paymentData.metodo_pago ||
      'efectivo';

    const descuento =
      Number(
        paymentData.descuento || 0
      );

    const totalVentaCalculado =
      Number(
        paymentData.total || 0
      );

    const montoRecibido =
      Number(
        paymentData.monto_recibido || 0
      );

    const cambio =
      Number(
        paymentData.cambio || 0
      );

    // ============================================================
    // VALIDAR PAGO EN EFECTIVO
    // ============================================================

    if (
      metodoPago === 'efectivo' &&
      montoRecibido < totalVentaCalculado
    ) {
      throw new Error(
        `El dinero recibido ($${montoRecibido.toLocaleString(
          'es-CO'
        )}) es menor al total de la venta ($${totalVentaCalculado.toLocaleString(
          'es-CO'
        )}).`
      );
    }

    // ============================================================
    // VARIABLES
    // ============================================================

    let totalVenta = 0;

    const detalles = [];

    // ============================================================
    // PROCESAR PRODUCTOS
    // ============================================================

    for (const item of cartItems) {

      // ==========================================================
      // CANTIDAD
      // ==========================================================

      const cantidadVenta =
        Number(item.cantidad || 0);

      if (cantidadVenta <= 0) {
        throw new Error(
          `Cantidad inválida para ${
            item.name || 'producto'
          }.`
        );
      }

      // ==========================================================
      // PRECIO
      // ==========================================================

      const precioUnitario =
        Number(item.price || 0);

      if (precioUnitario < 0) {
        throw new Error(
          `Precio inválido para ${
            item.name || 'producto'
          }.`
        );
      }

      const subtotalProducto =
        precioUnitario *
        cantidadVenta;

      totalVenta +=
        subtotalProducto;

      // ==========================================================
      // VENTA RÁPIDA
      // ==========================================================

      if (
        item.tipo === 'venta_rapida' ||
        item.es_venta_rapida === true
      ) {

        console.log(
          '⚡ Procesando venta rápida:',
          item
        );

        detalles.push({

          producto_id: null,

          name:
            item.name ||
            'Producto venta rápida',

          categoria:
            item.categoria ||
            'Otros',

          es_venta_rapida: true,

          cantidad:
            cantidadVenta,

          precio_unitario:
            precioUnitario,

          subtotal:
            subtotalProducto,

          stock_bodega_anterior:
            null,

          stock_bodega_nuevo:
            null,

          stock_tienda_anterior:
            null,

          stock_tienda_nuevo:
            null

        });

        // --------------------------------------------------------
        // IMPORTANTE:
        // NO buscamos el producto.
        // NO actualizamos products.
        // NO registramos movimiento.
        // --------------------------------------------------------

        continue;
      }

      // ==========================================================
      // PRODUCTO NORMAL
      // ==========================================================

      const productId =
        item.id ||
        item.product_id;

      if (!productId) {
        throw new Error(
          `El producto "${item.name}" no tiene un ID válido.`
        );
      }

      // ----------------------------------------------------------
      // BUSCAR PRODUCTO
      // ----------------------------------------------------------

      const {
        data: product,
        error: fetchError
      } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();

      if (
        fetchError ||
        !product
      ) {
        throw new Error(
          `Producto no encontrado: ${
            fetchError?.message ||
            item.name
          }`
        );
      }

      // ----------------------------------------------------------
      // STOCK TIENDA
      // ----------------------------------------------------------

      const stockTiendaAnterior =
        Number(
          product.stock_tienda || 0
        );

      // ----------------------------------------------------------
      // VALIDAR STOCK
      // ----------------------------------------------------------

      if (
        stockTiendaAnterior <
        cantidadVenta
      ) {
        throw new Error(
          `Stock insuficiente en tienda para "${product.name}". Stock disponible: ${stockTiendaAnterior}.`
        );
      }

      // ----------------------------------------------------------
      // NUEVO STOCK TIENDA
      // ----------------------------------------------------------

      const nuevoStockTienda =
        stockTiendaAnterior -
        cantidadVenta;

      // ----------------------------------------------------------
      // STOCK BODEGA
      // ----------------------------------------------------------

      const stockBodega =
        Number(
          product.stock_bodega || 0
        );

      // ----------------------------------------------------------
      // STOCK TOTAL
      // ----------------------------------------------------------

      const nuevoStock =
        stockBodega +
        nuevoStockTienda;

      // ----------------------------------------------------------
      // GUARDAR DETALLE
      // ----------------------------------------------------------

      detalles.push({

        producto_id:
          productId,

        name:
          item.name ||
          product.name,

        categoria:
          product.categoria ||
          product.category ||
          null,

        es_venta_rapida:
          false,

        cantidad:
          cantidadVenta,

        precio_unitario:
          precioUnitario,

        subtotal:
          subtotalProducto,

        stock_bodega_anterior:
          stockBodega,

        stock_bodega_nuevo:
          stockBodega,

        stock_tienda_anterior:
          stockTiendaAnterior,

        stock_tienda_nuevo:
          nuevoStockTienda

      });

      // ----------------------------------------------------------
      // ACTUALIZAR INVENTARIO
      // ----------------------------------------------------------

      const {
        error: updateError
      } = await supabase
        .from('products')
        .update({

          stock_tienda:
            nuevoStockTienda,

          stock:
            nuevoStock

        })
        .eq(
          'id',
          productId
        );

      if (updateError) {
        throw new Error(
          `Error actualizando stock de "${item.name}": ${updateError.message}`
        );
      }

      // ----------------------------------------------------------
      // REGISTRAR MOVIMIENTO
      // ----------------------------------------------------------

      await registrarMovimiento({

        producto_id:
          productId,

        tipo:
          'VENTA_CAJA',

        cantidad:
          cantidadVenta,

        stock_bodega_anterior:
          stockBodega,

        stock_bodega_nuevo:
          stockBodega,

        stock_tienda_anterior:
          stockTiendaAnterior,

        stock_tienda_nuevo:
          nuevoStockTienda,

        observaciones:
          `Venta Caja Registradora - ${cantidadVenta} unidad(es) - Factura: ${numeroFactura}`

      });

    }

    // ============================================================
    // TOTAL REAL
    // ============================================================

    const totalRealProductos =
      Number(totalVenta);

    const totalFinal =
      Math.max(
        totalRealProductos -
        descuento,
        0
      );

    // ============================================================
    // VALIDAR TOTAL
    // ============================================================

    if (
      totalVentaCalculado > 0 &&
      Math.abs(
        totalFinal -
        totalVentaCalculado
      ) > 0.01
    ) {

      throw new Error(
        'El total de la venta no coincide con los productos.'
      );

    }

    // ============================================================
    // REGISTRAR VENTA PRINCIPAL
    // ============================================================

    const {
      data: ventaData,
      error: ventaError
    } = await supabase
      .from('ventas')
      .insert([{

        numero_factura:
          numeroFactura,

        fecha:
          now.toISOString(),

        total:
          totalFinal,

        cantidad_productos:
          cartItems.reduce(
            (total, item) =>
              total +
              Number(
                item.cantidad || 0
              ),
            0
          ),

        metodo_pago:
          metodoPago,

        monto_recibido:
          metodoPago === 'efectivo'
            ? montoRecibido
            : totalFinal,

        cambio:
          metodoPago === 'efectivo'
            ? cambio
            : 0,

        subtotal:
          totalRealProductos,

        descuento:
          descuento

      }])
      .select()
      .single();

    if (ventaError) {

      throw new Error(
        `Error registrando venta: ${ventaError.message}`
      );

    }

    // ============================================================
    // REGISTRAR DETALLES
    // ============================================================

    const detallesInsert =
      detalles.map(det => ({

        venta_id:
          ventaData.id,

        producto_id:
          det.producto_id,

        cantidad:
          det.cantidad,

        precio_unitario:
          det.precio_unitario,

        subtotal:
          det.subtotal,

        nombre_producto:
          det.name,

        categoria:
          det.categoria

      }));

    const {
      error: detalleError
    } = await supabase
      .from('detalle_ventas')
      .insert(
        detallesInsert
      );

    if (detalleError) {

      throw new Error(
        `Error registrando detalles de venta: ${detalleError.message}`
      );

    }

    // ============================================================
    // DEVOLVER VENTA
    // ============================================================

    return {

      id:
        ventaData.id,

      numero_factura:
        numeroFactura,

      fecha:
        now.toISOString(),

      subtotal:
        totalRealProductos,

      descuento:
        descuento,

      total:
        totalFinal,

      metodo_pago:
        metodoPago,

      monto_recibido:
        metodoPago === 'efectivo'
          ? montoRecibido
          : totalFinal,

      cambio:
        metodoPago === 'efectivo'
          ? cambio
          : 0,

      items:
        detalles.map(det => ({

          name:
            det.name,

          nombre:
            det.name,

          categoria:
            det.categoria,

          cantidad:
            det.cantidad,

          precio_unitario:
            det.precio_unitario,

          subtotal:
            det.subtotal,

          es_venta_rapida:
            det.es_venta_rapida

        }))

    };

  } catch (error) {

    console.error(
      '❌ Error en finalizarVentaCaja:',
      error
    );

    throw error;
  }
}
// =========================================================
// CLIENTES
// =========================================================

export async function buscarClientes(termino = '') {
  try {

    const texto = termino.trim();

    let query = supabase
      .from('clientes')
      .select('*')
      .order('id', { ascending: false });

    if (!texto) {

      const { data, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      return data || [];
    }

    query = query.or(
      `nombre.ilike.%${texto}%,numero_documento.ilike.%${texto}%,telefono.ilike.%${texto}%`
    );

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return data || [];

  } catch (error) {

    console.error('❌ Error buscando clientes:', error);

    throw new Error(
      `Error buscando clientes: ${error.message}`
    );
  }
}


// =========================================================
// CREAR CLIENTE
// =========================================================

export async function crearCliente(clienteData) {

  try {

    console.log('=================================');
    console.log('CREAR CLIENTE');
    console.log('=================================');
    console.log('Datos recibidos:', clienteData);

    const { data, error } = await supabase
      .from('clientes')
      .insert([{

        tipo_documento:
          clienteData.tipo_documento,

        numero_documento:
          clienteData.numero_documento,

        nombre:
          clienteData.nombre,

        apellido:
          clienteData.apellido || null,

        telefono:
          clienteData.telefono || null,

        correo:
          clienteData.correo || null,

        direccion:
          clienteData.direccion || null

      }])
      .select()
      .single();

    if (error) {

      console.error(
        '❌ Error Supabase:',
        error
      );

      throw new Error(error.message);
    }

    console.log(
      '✅ Cliente creado correctamente:',
      data
    );

    return data;

  } catch (error) {

    console.error(
      '❌ Error creando cliente:',
      error
    );

    throw new Error(
      `Error creando cliente: ${error.message}`
    );
  }
}