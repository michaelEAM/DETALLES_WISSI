import { supabase } from '../supabaseClient'

// ✅ SUPABASE SERVICE - Funciones limpias y probadas
// Upload image to Storage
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
      image_url: imageUrl
    }])
    .select('id, name, code, description, price, stock, stock_bodega, stock_tienda, category_id, image_url, created_at')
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
  const stockNuevo = Number(productData.stock) || 0;

  console.log('========== UPDATE PRODUCT ==========');
  console.log('ID:', id);
  console.log('Datos:', productData);

  const updateData = {
    name: productData.nombre,
    code: productData.codigo,
    description: productData.descripcion || '',
    price: Number(productData.precio) || 0,
    stock: stockNuevo,
    stock_bodega: stockNuevo,
    category_id: productData.category_id
  };

  // Solo actualizar imagen si viene una nueva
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

  console.log('✅ Producto actualizado:', data);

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

// 📋 UTILIDADES
export async function getProductsByCategory(categoryId) {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, code, description, price, stock, stock_bodega, stock_tienda, category_id, image_url, created_at')
    .eq('category_id', categoryId)
  if (error) throw new Error(`Get products failed: ${error.message}`)
  return data
}

export async function getProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, code, description, price, stock, stock_bodega, stock_tienda, category_id, image_url, created_at')
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Get products failed: ${error.message}`)
  
  console.log('📦 DEBUG getProducts - Primer producto:', data?.[0]);
  return data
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
 * Solo decrementa stock_tienda (venta desde tienda)
 * @param {Array} cartItems - Array de items con {id, name, price, cantidad}
 * @returns {Object} - Datos de la venta realizada
 */
export async function finalizarVentaCaja(cartItems) {
  try {
    const now = new Date();
    const numeroFactura = `FAC-${now.getTime()}`;
    let totalVenta = 0;
    const detalles = [];

    // 1. Procesar cada item del carrito
    for (const item of cartItems) {
      const { data: product, error: fetchError } = await supabase
        .from('products')
        .select('*')
        .eq('id', item.id)
        .single();

      if (fetchError) throw new Error(`Producto no encontrado: ${fetchError.message}`);

      const stockTiendaAnterior = product.stock_tienda || 0;

      // Validar stock en tienda
      if (stockTiendaAnterior < item.cantidad) {
        throw new Error(`Stock insuficiente en tienda para ${item.name}`);
      }

      // Actualizar stock
      const nuevoStockTienda = stockTiendaAnterior - item.cantidad;
      const nuevoStock = (product.stock_bodega || 0) + nuevoStockTienda;

      const { error: updateError } = await supabase
        .from('products')
        .update({
          stock_tienda: nuevoStockTienda,
          stock: nuevoStock
        })
        .eq('id', item.id);

      if (updateError) throw new Error(`Error actualizando stock: ${updateError.message}`);

      // Registrar movimiento
      const subtotal = item.price * item.cantidad;
      totalVenta += subtotal;

      await registrarMovimiento({
        producto_id: item.id,
        tipo: 'VENTA_CAJA',
        cantidad: item.cantidad,
        stock_bodega_anterior: product.stock_bodega || 0,
        stock_bodega_nuevo: product.stock_bodega || 0,
        stock_tienda_anterior: stockTiendaAnterior,
        stock_tienda_nuevo: nuevoStockTienda,
        observaciones: `Venta Caja Registradora - ${item.cantidad} unidad(es) - Factura: ${numeroFactura}`
      });

      detalles.push({
        producto_id: item.id,
        name: item.name,
        cantidad: item.cantidad,
        precio_unitario: item.price,
        subtotal
      });
    }

    // 2. Registrar venta principal
    const { data: ventaData, error: ventaError } = await supabase
      .from('ventas')
      .insert([{
        numero_factura: numeroFactura,
        fecha: now.toISOString(),
        total: totalVenta,
        cantidad_productos: cartItems.length
      }])
      .select()
      .single();

    if (ventaError) throw new Error(`Error registrando venta: ${ventaError.message}`);

    // 3. Registrar detalles de venta
    const detallesInsert = detalles.map(det => ({
      venta_id: ventaData.id,
      producto_id: det.producto_id,
      cantidad: det.cantidad,
      precio_unitario: det.precio_unitario,
      subtotal: det.subtotal
    }));

    const { error: detalleError } = await supabase
      .from('detalle_ventas')
      .insert(detallesInsert);

    if (detalleError) throw new Error(`Error registrando detalles: ${detalleError.message}`);

    return {
      id: ventaData.id,
      numero_factura: numeroFactura,
      fecha: now.toISOString(),
      total: totalVenta,
      items: detalles.map(det => ({
        name: det.name,
        cantidad: det.cantidad,
        precio_unitario: det.precio_unitario,
        subtotal: det.subtotal
      }))
    };
  } catch (error) {
    console.error('❌ Error en finalizarVentaCaja:', error);
    throw error;
  }
}


