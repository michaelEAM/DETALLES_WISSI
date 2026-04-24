// DashboardService.js - Servicio especializado para el dashboard con filtrado correcto
class DashboardService {
  constructor() {
    // Usar la URL del backend de Spring Boot
    this.baseURL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080';
  }

  /**
   * Obtener todas las categorías con el conteo de productos
   * Para el dashboard principal
   */
  async getCategoriasConConteo() {
    try {
      const response = await fetch(`${this.baseURL}/api/dashboard/categorias`);
      if (!response.ok) throw new Error('Error al obtener categorías con conteo');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener categorías con conteo:', error);
      throw error;
    }
  }

  /**
   * Obtener detalles de una categoría específica con SOLO sus productos
   * Para cuando ingresas a una categoría específica
   */
  async getCategoriaDetallada(categoriaId) {
    try {
      const response = await fetch(`${this.baseURL}/api/dashboard/categoria/${categoriaId}`);
      if (!response.ok) throw new Error('Error al obtener categoría detallada');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener categoría detallada:', error);
      throw error;
    }
  }

  /**
   * Obtener categoría por nombre con SOLO sus productos
   * Para cuando ingresas por nombre de categoría
   */
  async getCategoriaPorNombreDetallada(nombreCategoria) {
    try {
      const response = await fetch(`${this.baseURL}/api/dashboard/categoria/nombre/${encodeURIComponent(nombreCategoria)}`);
      if (!response.ok) throw new Error('Error al obtener categoría por nombre detallada');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener categoría por nombre detallada:', error);
      throw error;
    }
  }

  /**
   * Obtener resumen completo del dashboard
   */
  async getResumenDashboard() {
    try {
      const response = await fetch(`${this.baseURL}/api/dashboard/resumen`);
      if (!response.ok) throw new Error('Error al obtener resumen del dashboard');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener resumen del dashboard:', error);
      throw error;
    }
  }

  /**
   * Verificar si una categoría tiene productos
   */
  async categoriaTieneProductos(categoriaId) {
    try {
      const data = await this.getCategoriaDetallada(categoriaId);
      return data.totalProductos > 0;
    } catch (error) {
      console.error('Error al verificar si categoría tiene productos:', error);
      return false;
    }
  }

  /**
   * Obtener conteo de productos por categoría
   */
  async getConteoProductosPorCategoria(categoriaId) {
    try {
      const data = await this.getCategoriaDetallada(categoriaId);
      return data.totalProductos || 0;
    } catch (error) {
      console.error('Error al obtener conteo de productos por categoría:', error);
      return 0;
    }
  }

  /**
   * Health check del servicio
   */
  async healthCheck() {
    try {
      const response = await fetch(`${this.baseURL}/api/dashboard/health`);
      if (!response.ok) throw new Error('Servicio no disponible');
      return await response.json();
    } catch (error) {
      console.error('Error en health check:', error);
      throw error;
    }
  }
}

const dashboardService = new DashboardService();
export default dashboardService;
