// BackendService.js - Corregido para usar Firebase para todo
class BackendService {
  constructor() {
    const envUrl = process.env.REACT_APP_API_BASE_URL;

    if (process.env.NODE_ENV === 'production' && (!envUrl || !envUrl.trim())) {
      throw new Error(
        'En producción debes definir REACT_APP_API_BASE_URL (ej: https://detalles-wissi.onrender.com).' +
        ' Si usas Vercel, configura la variable de entorno y vuelve a desplegar.'
      );
    }

    const baseURL = envUrl || 'http://localhost:8080';

    // Evitar que en producción se use una URL local/insegura (localhost / IP privada)
    if (process.env.NODE_ENV === 'production') {
      const isLocal = /^(http:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])))/.test(baseURL);
      if (isLocal) {
        throw new Error(
          `REACT_APP_API_BASE_URL no puede ser una dirección local en producción. ` +
          `Asegúrate de configurar REACT_APP_API_BASE_URL en tu entorno (ej: https://detalles-wissi.onrender.com)`
        );
      }
    }

    this.baseURL = baseURL;
  }

  // --------------------- FIREBASE ---------------------
  async getCategories() {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/categorias.json`);
      if (!response.ok) throw new Error('Error al obtener categorías');
      const data = await response.json();
      
      // 🔥 FIX: Object.entries() para preservar IDs
      return data ? Object.entries(data).map(([key, value]) => ({
        id: key,   // 🔥 ID REAL de Firebase
        ...value
      })) : [];
    } catch (error) {
      console.error('Error al obtener categorías:', error);
      throw error;
    }
  }

  async getProducts() {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/productos.json`);
      if (!response.ok) throw new Error('Error al obtener productos');
      const data = await response.json();
      
      // 🔥 FIX: Object.entries() para preservar IDs
      return data ? Object.entries(data).map(([key, value]) => ({
        id: key,   // 🔥 ID REAL de Firebase
        ...value
      })) : [];
    } catch (error) {
      console.error('Error al obtener productos:', error);
      throw error;
    }
  }

  // --------------------- PRODUCTOS (Firebase) ---------------------
  async addProduct(product) {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/productos.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
      if (!response.ok) throw new Error('Error al agregar producto');
      const data = await response.json();
      return data.name; // Firebase devuelve el ID del nuevo registro
    } catch (error) {
      console.error('Error al agregar producto:', error);
      throw error;
    }
  }

  async updateProduct(id, product) {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/productos/${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
      if (!response.ok) throw new Error('Error al actualizar producto');
      return await response.json();
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      throw error;
    }
  }

  async deleteProduct(id) {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/productos/${id}.json`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Error al eliminar producto');
      return await response.json();
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      throw error;
    }
  }

  // --------------------- CATEGORÍAS (Firebase) ---------------------
  async addCategory(category) {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/categorias.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: category.name, descripcion: category.description })
      });
      if (!response.ok) throw new Error('Error al agregar categoría');
      const data = await response.json();
      return data.name; // Firebase devuelve el ID
    } catch (error) {
      console.error('Error al agregar categoría:', error);
      throw error;
    }
  }

  async updateCategory(id, category) {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/categorias/${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: category.name, descripcion: category.description })
      });
      if (!response.ok) throw new Error('Error al actualizar categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al actualizar categoría:', error);
      throw error;
    }
  }

  async deleteCategory(id) {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_URL}/categorias/${id}.json`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Error al eliminar categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al eliminar categoría:', error);
      throw error;
    }
  }
}

const backendService = new BackendService();
export default backendService;
