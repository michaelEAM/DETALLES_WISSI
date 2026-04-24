// DataNormalizer.js - Utilidad para normalizar datos de productos y categorías
class DataNormalizer {
  /**
   * Normaliza un producto individual manejando múltiples formatos
   * @param {Object} product - Producto en cualquier formato (plano o anidado)
   * @param {string} [id] - ID externo si no está incluido en el objeto
   * @returns {Object} Producto normalizado con estructura consistente
   */
  static normalizeProduct(product, id = null) {
    if (!product || typeof product !== 'object') {
      console.warn('Producto inválido:', product);
      return null;
    }

    try {
      // Manejar estructura anidada: { id: "1", producto: { nombre: "...", ... } }
      // O estructura plana: { id: "1", nombre: "...", ... }
      const productoData = product.producto || product;
      const productId = id || product.id || productoData.id;

      if (!productId) {
        console.warn('Producto sin ID:', product);
        return null;
      }

      // Extraer y normalizar categoría ID con múltiples fallbacks
      const categoriaId = this.extractCategoriaId(productoData, product);

      const normalized = {
        // ID principal
        id: productId,
        
        // Campos normalizados (nombres consistentes)
        name: this.normalizeString(productoData.nombre),
        description: this.normalizeString(productoData.descripcion),
        price: this.normalizeNumber(productoData.precio),
        stock: this.normalizeNumber(productoData.stock || productoData.cantidad),
        category: categoriaId, // Campo clave para filtrado
        imageUrl: this.normalizeString(productoData.imagenUrl),
        code: this.normalizeString(productoData.codigo),
        
        // Campos adicionales para compatibilidad
        nombre: this.normalizeString(productoData.nombre),
        codigo: this.normalizeString(productoData.codigo),
        descripcion: this.normalizeString(productoData.descripcion),
        precio: this.normalizeNumber(productoData.precio),
        cantidad: this.normalizeNumber(productoData.stock || productoData.cantidad),
        id_categoria: categoriaId,
        imagenUrl: this.normalizeString(productoData.imagenUrl),
        
        // Array de imágenes para compatibilidad
        images: productoData.imagenUrl ? [productoData.imagenUrl] : [],
        
        // Metadatos para depuración
        _source: product.producto ? 'nested' : 'flat',
        _originalCategory: categoriaId
      };

      // Validación post-normalización
      // ✅ FIX: No warn si nombre vacío en nuevo producto
      if (!normalized.name && productId !== 'temp-id') {
        console.warn(`Producto ${productId} sin nombre válido:`, productoData.nombre);
      }

      if (!normalized.category) {
        console.warn(`Producto ${productId} sin categoría asignada:`, {
          categoriaId: productoData.categoriaId,
          id_categoria: productoData.id_categoria,
          category: productoData.category
        });
      }

      return normalized;
    } catch (error) {
      console.error('Error normalizando producto:', product, error);
      return null;
    }
  }

  /**
   * Normaliza un array de productos
   * @param {Array} products - Array de productos en cualquier formato
   * @returns {Array} Array de productos normalizados
   */
  static normalizeProducts(products) {
    if (!Array.isArray(products)) {
      console.warn('Se esperaba un array de productos:', products);
      return [];
    }

    const normalized = products
      .map(product => this.normalizeProduct(product))
      .filter(product => product !== null); // Eliminar productos inválidos

    console.log(`Normalizados ${normalized.length}/${products.length} productos`);
    return normalized;
  }

  /**
   * Normaliza una categoría individual
   * @param {Object} category - Categoría en cualquier formato
   * @param {string} [id] - ID externo si no está incluido
   * @returns {Object} Categoría normalizada
   */
static normalizeCategory(category, id = null) {
    if (!category || typeof category !== 'object') {
      console.warn('Categoría inválida:', category);
      return null;
    }

    try {
      const categoryId = id || category.id;
      
      if (!categoryId) {
        console.warn('Categoría sin ID:', category);
        return null;
      }

      // 🔥 FIX: Si ya vienen productos anidados, normalizarlos
      let normalizedProducts = [];
      if (category.products && Array.isArray(category.products)) {
        normalizedProducts = category.products.map(product => this.normalizeProduct(product));
      }

      const categoryName = this.normalizeString(category.nombre || category.name || category.nombre_corto);
      const hasName = !!categoryName;

      return {
        id: categoryId,
        name: hasName ? categoryName : `Categoría ${categoryId.slice(-8)}`,
        description: this.normalizeString(category.descripcion || category.description),
        imageUrl: this.normalizeString(category.imagenUrl),
        products: normalizedProducts,
        // Flag para debugging
        _hasValidName: hasName,
        
        // Campos originales para compatibilidad
        nombre: categoryName,
        descripcion: this.normalizeString(category.descripcion || category.description),
        imagenUrl: this.normalizeString(category.imagenUrl)
      };
    } catch (error) {
      console.error('Error normalizando categoría:', category, error);
      return null;
    }
  }

  /**
   * Normaliza un array de categorías
   * @param {Array} categories - Array de categorías
   * @returns {Array} Array de categorías normalizadas
   */
  static normalizeCategories(categories) {
    if (!Array.isArray(categories)) {
      console.warn('Se esperaba un array de categorías:', categories);
      return [];
    }

    return categories
      .map(category => this.normalizeCategory(category))
      .filter(category => category !== null);
  }

  /**
   * Asocia productos a sus categorías correspondientes
   * @param {Array} categories - Categorías normalizadas
   * @param {Array} products - Productos normalizados (puede venir vacío si ya están asociados)
   * @returns {Object} { categories, products, stats }
   */
  static associateProductsToCategories(categories, products) {
    const stats = {
      totalProducts: 0,
      totalCategories: categories.length,
      productsWithCategory: 0,
      productsWithoutCategory: 0,
      categoriesWithProducts: 0,
      emptyCategories: 0
    };

    // 🔥 FIX: Si las categorías ya vienen con productos asociados, contarlos
    let totalProductsCount = 0;
    
    categories.forEach(category => {
      // Si ya tiene productos asociados, contarlos
      if (category.products && Array.isArray(category.products)) {
        totalProductsCount += category.products.length;
        stats.categoriesWithProducts++;
        stats.productsWithCategory += category.products.length;
      } else {
        stats.emptyCategories++;
      }
    });

    // Si se pasan productos separados, procesarlos (compatibilidad)
    if (products.length > 0) {
      stats.totalProducts = products.length;
      
      // Buscar productos sin categoría
      const productsWithoutCategory = products.filter(p => !p.category);
      stats.productsWithoutCategory = productsWithoutCategory.length;
      
      console.warn(`⚠️ ${productsWithoutCategory.length} productos sin categoría asignada`);
    } else {
      // Usar el conteo de productos anidados
      stats.totalProducts = totalProductsCount;
      stats.productsWithoutCategory = 0;
    }

    // Log de estadísticas para depuración
    console.log('📊 Estadísticas de asociación:', stats);

    return { categories, products, stats };
  }

  /**
   * Extrae el ID de categoría con múltiples fallbacks
   * @private
   */
  static extractCategoriaId(productoData, parentProduct) {
    // Prioridad de búsqueda para el ID de categoría
    const possibleIds = [
      productoData.categoriaId,
      productoData.id_categoria,
      productoData.category,
      parentProduct?.categoriaId,
      parentProduct?.id_categoria,
      parentProduct?.category
    ];

    const categoriaId = possibleIds.find(id => 
      id !== null && 
      id !== undefined && 
      id !== '' && 
      String(id).trim() !== ''
    );

    return categoriaId ? String(categoriaId).trim() : null;
  }

  /**
   * Normaliza valores de texto
   * @private
   */
  static normalizeString(value) {
    if (value === null || value === undefined) return '';
    return String(value).trim();
  }

  /**
   * Normaliza valores numéricos
   * @private
   */
  static normalizeNumber(value) {
    if (value === null || value === undefined) return 0;
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  }

  /**
   * Valida la integridad de los datos normalizados
   * @param {Object} data - Objeto con categories y products
   * @returns {Object} Resultado de la validación
   */
    static validateNormalizedData({ categories, products }) {
    const issues = [];
    const warnings = [];

    // Validar productos
    products.forEach(product => {
      if (!product.name) {
        issues.push(`Producto ${product.id}: sin nombre`);
      }
      if (!product.category) {
        warnings.push(`Producto ${product.id}: sin categoría`);
      }
      if (product.price < 0) {
        warnings.push(`Producto ${product.id}: precio negativo`);
      }
      if (product.stock < 0) {
        warnings.push(`Producto ${product.id}: stock negativo`);
      }
    });

    // Validar categorías - ✅ FIX: Ahora maneja fallback, solo warning
    categories.forEach(category => {
      if (!category._hasValidName) {
        warnings.push(`Categoría ${category.id.slice(-8)}: nombre faltante en origen (usando fallback)`);
      }
    });

    return {
      valid: issues.length === 0,
      issues,
      warnings,
      summary: {
        totalIssues: issues.length,
        totalWarnings: warnings.length
      }
    };
  }
}

export default DataNormalizer;
