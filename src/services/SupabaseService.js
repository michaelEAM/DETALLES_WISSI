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

// 📋 PRODUCTOS
export async function createProduct(productData, file) {
  let imageUrl = null
  if (file) {
    imageUrl = await uploadImage(file, productData.category_id, productData.nombre)
  }

  const uniqueCode = `${productData.codigo || 'P' + Date.now()}`.substring(0, 20);

  const { data, error } = await supabase
    .from('products')
    .insert([{
      name: productData.nombre,
      code: uniqueCode,
      description: productData.descripcion || '',
      price: Number(productData.precio) || 0,
      stock: Number(productData.stock) || 0,
      category_id: productData.category_id,
      image_url: imageUrl
    }])
    .select()
    .single()

  if (error) throw new Error(`Create product failed: ${error.message}`)
  return data
}

export async function updateProduct(id, productData, file) {
  let imageUrl = productData.image_url
  if (file) {
    imageUrl = await uploadImage(file, productData.category_id)
  }

  const { data, error } = await supabase
    .from('products')
    .update({
      name: productData.nombre,
      code: productData.codigo,
      description: productData.descripcion,
      price: Number(productData.precio),
      stock: Number(productData.stock),
      image_url: imageUrl,
      category_id: productData.category_id
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(`Update product failed: ${error.message}`)
  return data
}

export async function deleteProduct(id) {
  const { error } = await supabase
    .from('products')
    .delete().eq('id', id)
  if (error) throw new Error(`Delete product failed: ${error.message}`)
}

// 📋 CATEGORÍAS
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
    .select('*')
    .eq('category_id', categoryId)
  if (error) throw new Error(`Get products failed: ${error.message}`)
  return data
}

export async function getProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Get products failed: ${error.message}`)
  return data
}

// ✅ MEJORES PRÁCTICAS IMPLEMENTADAS:
// 1. select('*') simple - Sin parámetros complejos
// 2. Error handling específico con mensajes
// 3. Number() casting para precios/stock
// 4. Cascade delete para categorías
// 5. Storage público automático
// 6. Order by created_at para UI consistente
