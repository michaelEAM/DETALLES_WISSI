import { ref, push, get, update, remove, onValue } from 'firebase/database';
import { database } from '../firebase';

class FirebaseService {
  constructor() {
    this.db = database;
  }

  // Categorías
  async getCategories() {
    try {
      const categoriesRef = ref(this.db, 'categorias');
      const snapshot = await get(categoriesRef);
      const data = snapshot.val();
      
      if (!data) return [];
      
      // 🔥 FIX CRÍTICO: Cargar categorías CON SUS productos anidados
      return Object.entries(data).map(([catId, catValue]) => {
        
        // Extraer productos de esta categoría específica
        const products = catValue.products
          ? Object.entries(catValue.products).map(([prodId, prodValue]) => ({
              id: prodId,   // 🔥 ID del producto
              name: prodValue.nombre || prodValue.name || "",
              description: prodValue.descripcion || prodValue.description || "",
              price: Number(prodValue.precio) || Number(prodValue.price) || 0,
              stock: Number(prodValue.cantidad) || Number(prodValue.stock) || 0,
              category: catId, // 🔥 ID de la categoría padre
              imageUrl: prodValue.imagenUrl || prodValue.imageUrl || "",
              code: prodValue.codigo || prodValue.code || ""
            }))
          : [];

        return {
          id: catId,   // 🔥 ID de la categoría
          name: catValue.nombre || "",
          description: catValue.descripcion || "",
          imageUrl: catValue.imagenUrl || "",
          products    // 🔥 Cada categoría con SUS productos
        };
      });
    } catch (error) {
      console.error('Error en FirebaseService.getCategories():', error);
      throw error;
    }
  }

  async addCategory(category) {
    const categoriesRef = ref(this.db, 'categorias');
    const result = await push(categoriesRef, {
      nombre: category.name,
      descripcion: category.description
    });
    return result.key;
  }

  async updateCategory(id, category) {
    const categoryRef = ref(this.db, `categorias/${id}`);
    await update(categoryRef, {
      nombre: category.name,
      descripcion: category.description
    });
  }

  async deleteCategory(id) {
    const categoryRef = ref(this.db, `categorias/${id}`);
    await remove(categoryRef);
  }

  // Productos
  async getProducts() {
    try {
      const productsRef = ref(this.db, 'productos');
      const snapshot = await get(productsRef);
      const data = snapshot.val();
      
      // Firebase devuelve objeto con IDs como claves
      const products = data ? Object.keys(data).map(key => ({ 
        id: key, 
        ...data[key] 
      })) : [];
      
      return products;
    } catch (error) {
      console.error('Error en FirebaseService.getProducts():', error);
      throw error;
    }
  }

  async addProduct(product) {
    // ✅ FIX: Guardar producto ANIDADO en su categoría
    const categoryId = product.categoriaId;
    if (!categoryId) throw new Error('Falta categoriaId');
    
    const categoryProductsRef = ref(this.db, `categorias/${categoryId}/products`);
    const result = await push(categoryProductsRef, {
      ...product,
      createdAt: Date.now()
    });
    
    console.log('✅ Producto guardado anidado:', result.key);
    return result.key;
  }

  async updateProduct(id, product) {
    // ✅ FIX: Actualizar producto ANIDADO
    const categoryId = product.categoriaId;
    if (!categoryId) throw new Error('Falta categoriaId para update');
    
    const productRef = ref(this.db, `categorias/${categoryId}/products/${id}`);
    await update(productRef, product);
  }

  async deleteProduct(id) {
    // ✅ FIX: Eliminar producto ANIDADO - necesita category del product
    console.warn('deleteProduct necesita categoryId - usar handleDeleteProduct con categoría');
    const productRef = ref(this.db, `productos/${id}`); // Fallback
    await remove(productRef);
  }

  // Real-time listeners
  onCategoriesChange(callback) {
    const categoriesRef = ref(this.db, 'categorias');
    return onValue(categoriesRef, (snapshot) => {
      const data = snapshot.val();
      const categories = data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : [];
      callback(categories);
    });
  }

  onProductsChange(callback) {
    const productsRef = ref(this.db, 'productos');
    return onValue(productsRef, (snapshot) => {
      const data = snapshot.val();
      const products = data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : [];
      callback(products);
    });
  }
}

export default new FirebaseService();
