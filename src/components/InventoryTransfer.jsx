import React, { useState } from 'react';
import * as SupabaseService from '../services/SupabaseService';
import './inventory-transfer-styles.css';

/**
 * Componente para trasladar inventario de bodega a tienda
 * Uso: <InventoryTransfer products={products} onTransferSuccess={handleRefresh} />
 */
function InventoryTransfer({ products = [], onTransferSuccess }) {
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const selectedProduct = products.find(p => p.id === selectedProductId);
  const maxTransferrable = selectedProduct?.stock_bodega || 0;

  async function handleTransfer() {
    if (!selectedProductId) {
      setMessage({ type: 'error', text: 'Selecciona un producto' });
      return;
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setMessage({ type: 'error', text: 'Ingresa una cantidad válida' });
      return;
    }

    if (qty > maxTransferrable) {
      setMessage({
        type: 'error',
        text: `Cantidad máxima disponible: ${maxTransferrable}`
      });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const result = await SupabaseService.trasladarBodegaAtienda(
        selectedProductId,
        qty
      );

      setMessage({
        type: 'success',
        text: result.message
      });

      // Limpiar formulario
      setSelectedProductId('');
      setQuantity('');

      // Notificar al padre
      if (onTransferSuccess) {
        setTimeout(() => onTransferSuccess(), 1000);
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: `Error: ${error.message}`
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="inventory-transfer">
      <div className="transfer-container">
        <h3>📦 Trasladar Inventario Bodega → Tienda</h3>

        {message && (
          <div className={`transfer-message ${message.type}`}>
            {message.text}
          </div>
        )}

        <div className="transfer-form">
          <div className="form-group">
            <label htmlFor="product-select">Producto:</label>
            <select
              id="product-select"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              disabled={isLoading}
            >
              <option value="">-- Selecciona un producto --</option>
              {products.map(product => (
                <option key={product.id} value={product.id}>
                  {product.name || product.nombre} (Bodega: {product.stock_bodega || 0})
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div className="product-info">
              <div className="info-item">
                <span className="label">Stock Bodega:</span>
                <span className="value">{selectedProduct.stock_bodega || 0}</span>
              </div>
              <div className="info-item">
                <span className="label">Stock Tienda:</span>
                <span className="value">{selectedProduct.stock_tienda || 0}</span>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="quantity-input">Cantidad a trasladar:</label>
            <input
              id="quantity-input"
              type="number"
              min="1"
              max={maxTransferrable}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Ingresa cantidad"
              disabled={!selectedProductId || isLoading}
            />
            {selectedProduct && (
              <small className="helper-text">
                Máximo disponible: {maxTransferrable}
              </small>
            )}
          </div>

          <button
            className="btn-transfer"
            onClick={handleTransfer}
            disabled={
              !selectedProductId ||
              !quantity ||
              isLoading ||
              parseInt(quantity, 10) > maxTransferrable
            }
          >
            {isLoading ? 'Procesando...' : '📤 Trasladar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default InventoryTransfer;
