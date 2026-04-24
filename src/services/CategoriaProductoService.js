// CategoriaProductoService.js - Servicio especializado para gestión de categorías con productos
class CategoriaProductoService {
  constructor() {
    // Usar la URL del backend de Spring Boot
    this.baseURL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080';
  }

  // --------------------- PRODUCTOS POR CATEGORÍA ---------------------

  /**
   * Obtener todos los productos de una categoría específica
   */
  async getProductosPorCategoria(categoriaId) {
    try {
      const response = await fetch(`${this.baseURL}/api/categoria-productos/${categoriaId}/productos`);
      if (!response.ok) throw new Error('Error al obtener productos de la categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener productos de la categoría:', error);
      throw error;
    }
  }

  /**
   * Obtener productos por nombre de categoría
   */
  async getProductosPorNombreCategoria(nombreCategoria) {
    try {
      const response = await fetch(`${this.baseURL}/api/categoria-productos/categoria/${encodeURIComponent(nombreCategoria)}/productos`);
      if (!response.ok) throw new Error('Error al obtener productos por nombre de categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener productos por nombre de categoría:', error);
      throw error;
    }
  }

  /**
   * Crear un producto dentro de una categoría específica
   * La categoría se asigna automáticamente
   */
  async crearProductoEnCategoria(categoriaId, productoData, imagenFile = null) {
    try {
      const formData = new FormData();
      
      // Agregar datos del producto como JSON
      formData.append('producto', JSON.stringify(productoData));
      
      // Agregar imagen si existe
      if (imagenFile) {
        formData.append('imagen', imagenFile);
      }

      const response = await fetch(`${this.baseURL}/api/categoria-productos/${categoriaId}/producto`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error('Error al crear producto en la categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al crear producto en la categoría:', error);
      throw error;
    }
  }

  /**
   * Actualizar un producto manteniendo su categoría
   */
  async actualizarProductoEnCategoria(categoriaId, productoId, productoData, imagenFile = null) {
    try {
      const formData = new FormData();
      
      // Agregar datos actualizados del producto como JSON
      formData.append('producto', JSON.stringify(productoData));
      
      // Agregar nueva imagen si existe
      if (imagenFile) {
        formData.append('imagen', imagenFile);
      }

      const response = await fetch(`${this.baseURL}/api/categoria-productos/${categoriaId}/producto/${productoId}`, {
        method: 'PUT',
        body: formData
      });

      if (!response.ok) throw new Error('Error al actualizar producto en la categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al actualizar producto en la categoría:', error);
      throw error;
    }
  }

  /**
   * Eliminar un producto de una categoría específica
   */
  async eliminarProductoDeCategoria(categoriaId, productoId) {
    try {
      const response = await fetch(`${this.baseURL}/api/categoria-productos/${categoriaId}/producto/${productoId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Error al eliminar producto de la categoría');
      return await response.json();
    } catch (error) {
      console.error('Error al eliminar producto de la categoría:', error);
      throw error;
    }
  }

  // --------------------- CATEGORÍAS CON PRODUCTOS ---------------------

  /**
   * Obtener categoría con sus productos (por ID)
   */
  async getCategoriaConProductos(categoriaId) {
    try {
      const response = await fetch(`${this.baseURL}/api/categorias/${categoriaId}/productos`);
      if (!response.ok) throw new Error('Error al obtener categoría con productos');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener categoría con productos:', error);
      throw error;
    }
  }

  /**
   * Obtener categoría con sus productos (por nombre)
   */
  async getCategoriaPorNombreConProductos(nombreCategoria) {
    try {
      const response = await fetch(`${this.baseURL}/api/categorias/nombre/${encodeURIComponent(nombreCategoria)}/productos`);
      if (!response.ok) throw new Error('Error al obtener categoría por nombre con productos');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener categoría por nombre con productos:', error);
      throw error;
    }
  }

  // --------------------- UTILIDADES ---------------------

  /**
   * Verificar si una categoría existe
   */
  async verificarCategoriaExiste(categoriaId) {
    try {
      const response = await fetch(`${this.baseURL}/api/categoria-productos/${categoriaId}/productos`);
      return response.ok;
    } catch (error) {
      console.error('Error al verificar categoría:', error);
      return false;
    }
  }

  /**
   * Contar productos por categoría
   */
  async contarProductosPorCategoria(categoriaId) {
    try {
      const data = await this.getProductosPorCategoria(categoriaId);
      return data.totalProductos || 0;
    } catch (error) {
      console.error('Error al contar productos por categoría:', error);
      return 0;
    }
  }

  /**
   * Health check del servicio
   */
  async healthCheck() {
    try {
      const response = await fetch(`${this.baseURL}/api/categoria-productos/health`);
      if (!response.ok) throw new Error('Servicio no disponible');
      return await response.json();
    } catch (error) {
      console.error('Error en health check:', error);
      throw error;
    }
  }
}

const categoriaProductoService = new CategoriaProductoService();
export default categoriaProductoService;
