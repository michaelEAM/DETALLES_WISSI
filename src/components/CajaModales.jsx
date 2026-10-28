import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import ClientSearchModal from './ClientSearchModal';
import ClientFormModal from './ClientFormModal';
import './caja-modales.css';

// =================================================================
// UTILIDADES COMPARTIDAS
// =================================================================

const money = value =>
  Number(value || 0).toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

// En PC enfoca el campo al abrir; en celular no, para que el
// teclado no tape el formulario apenas se abre el modal.
const hasFinePointer = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: fine)').matches;

// Bloquea el scroll de la página y cierra con Escape.
function useModalBehavior(onClose, locked) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = event => {
      if (event.key === 'Escape' && !locked) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, locked]);
}

// =================================================================
// VENTA RÁPIDA
// =================================================================

const QUICK_CATEGORIES = [
  { value: 'Piñatería', icon: '🎉' },
  { value: 'Juguetes', icon: '🚗' },
  { value: 'Helados', icon: '🍦' },
  { value: 'Peluches', icon: '🧸' },
  { value: 'Otros', icon: '📦' }
];

const QUICK_PRICES = [1000, 2000, 5000, 10000, 20000];

export function QuickSaleModal({
  product,
  setProduct,
  onClose,
  onConfirm,
  isProcessing
}) {
  useModalBehavior(onClose, isProcessing);

  const quantity = Number(product.cantidad);
  const price = Number(product.precio);
  const total =
    quantity > 0 && price > 0 ? quantity * price : 0;

  // Lo que todavía falta, para decírselo al usuario dentro del modal
  const missing = [];
  if (!product.categoria) missing.push('categoría');
  if (!product.nombre.trim()) missing.push('nombre');
  if (!(quantity >= 1)) missing.push('cantidad');
  if (!(price > 0)) missing.push('precio');

  const canSubmit = missing.length === 0 && !isProcessing;

  const setField = (field, value) =>
    setProduct(prev => ({ ...prev, [field]: value }));

  const changeQuantity = delta =>
    setField(
      'cantidad',
      Math.max(1, (Number(product.cantidad) || 1) + delta)
    );

  const handleSubmit = event => {
    event.preventDefault();
    if (canSubmit) onConfirm();
  };

  return createPortal(
    <div
      className="pos-overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !isProcessing) {
          onClose();
        }
      }}
    >
      <form
        className="pos-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qs-title"
        onSubmit={handleSubmit}
      >
        <header className="pos-head">
          <span className="pos-head-icon qs-icon" aria-hidden="true">
            ⚡
          </span>

          <div className="pos-head-text">
            <h2 id="qs-title">Venta rápida</h2>
            <p>Producto sin inventario. No descuenta stock.</p>
          </div>

          <button
            type="button"
            className="pos-close"
            aria-label="Cerrar"
            onClick={onClose}
            disabled={isProcessing}
          >
            ✕
          </button>
        </header>

        <div className="pos-body">
          {/* CATEGORÍA */}
          <div className="pos-field">
            <span className="pos-label" id="qs-category-label">
              Categoría
            </span>

            <div
              className="qs-chips"
              role="radiogroup"
              aria-labelledby="qs-category-label"
            >
              {QUICK_CATEGORIES.map(category => {
                const active = product.categoria === category.value;

                return (
                  <button
                    key={category.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`qs-chip ${active ? 'is-active' : ''}`}
                    onClick={() => setField('categoria', category.value)}
                    disabled={isProcessing}
                  >
                    <span aria-hidden="true">{category.icon}</span>
                    {category.value}
                  </button>
                );
              })}
            </div>
          </div>

          {/* NOMBRE */}
          <label className="pos-field">
            <span className="pos-label">Nombre del producto</span>

            <input
              className="pos-input"
              type="text"
              placeholder="Ej: Globo número 5"
              value={product.nombre}
              onChange={event => setField('nombre', event.target.value)}
              disabled={isProcessing}
              autoComplete="off"
              enterKeyHint="next"
              autoFocus={hasFinePointer()}
            />
          </label>

          {/* CANTIDAD Y PRECIO */}
          <div className="qs-row">
            <div className="pos-field">
              <span className="pos-label">Cantidad</span>

              <div className="pos-stepper">
                <button
                  type="button"
                  aria-label="Restar una unidad"
                  onClick={() => changeQuantity(-1)}
                  disabled={isProcessing || quantity <= 1}
                >
                  −
                </button>

                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  aria-label="Cantidad"
                  value={product.cantidad}
                  onChange={event =>
                    setField('cantidad', event.target.value)
                  }
                  disabled={isProcessing}
                />

                <button
                  type="button"
                  aria-label="Sumar una unidad"
                  onClick={() => changeQuantity(1)}
                  disabled={isProcessing}
                >
                  +
                </button>
              </div>
            </div>

            <label className="pos-field">
              <span className="pos-label">Precio unitario</span>

              <div className="pos-money">
                <span aria-hidden="true">$</span>

                <input
                  className="pos-input"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  placeholder="10000"
                  value={product.precio}
                  onChange={event =>
                    setField('precio', event.target.value)
                  }
                  disabled={isProcessing}
                  enterKeyHint="done"
                />
              </div>
            </label>
          </div>

          {/* PRECIOS RÁPIDOS */}
          <div className="qs-prices" aria-label="Precios rápidos">
            {QUICK_PRICES.map(value => (
              <button
                key={value}
                type="button"
                className={`qs-price ${
                  price === value ? 'is-active' : ''
                }`}
                onClick={() => setField('precio', String(value))}
                disabled={isProcessing}
              >
                ${money(value)}
              </button>
            ))}
          </div>

          {/* TOTAL EN VIVO */}
          <div
            className={`qs-total ${total > 0 ? 'is-ready' : ''}`}
            role="status"
            aria-live="polite"
          >
            <span>Total</span>
            <strong>${money(total)}</strong>
          </div>
        </div>

        <footer className="pos-foot">
          {missing.length > 0 && (
            <p className="pos-hint">Falta: {missing.join(', ')}</p>
          )}

          <div className="pos-actions">
            <button
              type="button"
              className="pos-btn pos-btn-ghost"
              onClick={onClose}
              disabled={isProcessing}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="pos-btn pos-btn-primary"
              disabled={!canSubmit}
            >
              {isProcessing ? 'Procesando...' : '✓ Agregar a la venta'}
            </button>
          </div>
        </footer>
      </form>
    </div>,
    document.body
  );
}

// =================================================================
// COBRAR VENTA
// =================================================================

const PAYMENT_METHODS = [
  { id: 'efectivo', icon: '💵', label: 'Efectivo' },

  /* No se está recibiendo tarjeta por ahora
  { id: 'tarjeta', icon: '💳', label: 'Tarjeta' },
  */

  { id: 'nequi', icon: '📱', label: 'Nequi' },
  { id: 'daviplata', icon: '📱', label: 'Daviplata' },
  { id: 'transferencia', icon: '🏦', label: 'Transferencia' }
];

const CASH_BILLS = [2000, 5000, 10000, 20000, 50000, 100000];

export function PaymentModal({
  total,
  paymentMethod,
  setPaymentMethod,
  amountReceived,
  setAmountReceived,
  received,
  change,
  missingAmount,
  paymentComplete,
  isProcessing,
  onClose,
  onConfirm,
  formatMoney,

  // CLIENTE
  selectedClient,
  setSelectedClient,
  showClientForm,
  setShowClientForm,
  showClientSearch,
  setShowClientSearch
}) {
  // Con un modal de cliente abierto, Escape no debe cerrar el cobro
  useModalBehavior(
    onClose,
    isProcessing || showClientSearch || showClientForm
  );

  const fmt = formatMoney || money;
  const isCash = paymentMethod === 'efectivo';
  const hasAmount = String(amountReceived ?? '').trim() !== '';
  const currentMethod = PAYMENT_METHODS.find(
    method => method.id === paymentMethod
  );

  const handleCashKeyDown = event => {
    if (event.key === 'Enter' && paymentComplete && !isProcessing) {
      event.preventDefault();
      onConfirm();
    }
  };

  return createPortal(
    <>
      <div className="pos-overlay">
        <div
          className="pos-sheet pm-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pm-title"
        >
          <header className="pos-head">
            <span className="pos-head-icon pm-icon" aria-hidden="true">
              💰
            </span>

            <div className="pos-head-text">
              <h2 id="pm-title">Cobrar venta</h2>
              <p>Elija cómo paga el cliente</p>
            </div>

            <button
              type="button"
              className="pos-close"
              aria-label="Cerrar"
              onClick={onClose}
              disabled={isProcessing}
            >
              ✕
            </button>
          </header>

          <div className="pos-body">
            {/* TOTAL */}
            <div className="pm-total">
              <span>Total a pagar</span>
              <strong>${fmt(total)}</strong>
            </div>

            {/* CLIENTE */}
            <div className="pos-field">
              <span className="pos-label">
                Cliente <span className="pos-optional">(opcional)</span>
              </span>

              {!selectedClient ? (
                <div className="pm-client-actions">
                  <button
                    type="button"
                    className="pos-btn pos-btn-soft"
                    onClick={() => setShowClientSearch(true)}
                    disabled={isProcessing}
                  >
                    🔎 Buscar
                  </button>

                  <button
                    type="button"
                    className="pos-btn pos-btn-soft"
                    onClick={() => setShowClientForm(true)}
                    disabled={isProcessing}
                  >
                    ➕ Nuevo
                  </button>
                </div>
              ) : (
                <div className="pm-client-selected">
                  <span className="pm-avatar" aria-hidden="true">
                    {(selectedClient.nombre || '?')
                      .charAt(0)
                      .toUpperCase()}
                  </span>

                  <div className="pm-client-text">
                    <strong>
                      {selectedClient.nombre}{' '}
                      {selectedClient.apellido || ''}
                    </strong>

                    <small>
                      {selectedClient.tipo_documento}{' '}
                      {selectedClient.numero_documento}
                    </small>
                  </div>

                  <button
                    type="button"
                    className="pos-link"
                    onClick={() => setSelectedClient(null)}
                    disabled={isProcessing}
                  >
                    Cambiar
                  </button>
                </div>
              )}
            </div>

            {/* FORMA DE PAGO */}
            <div className="pos-field">
              <span className="pos-label" id="pm-method-label">
                Forma de pago
              </span>

              <div
                className="pm-methods"
                role="radiogroup"
                aria-labelledby="pm-method-label"
              >
                {PAYMENT_METHODS.map(method => {
                  const active = paymentMethod === method.id;

                  return (
                    <button
                      key={method.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`pm-method ${active ? 'is-active' : ''}`}
                      onClick={() => setPaymentMethod(method.id)}
                      disabled={isProcessing}
                    >
                      <span className="pm-method-icon" aria-hidden="true">
                        {method.icon}
                      </span>
                      {method.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* EFECTIVO */}
            {isCash && (
              <div className="pm-cash">
                <label className="pos-field">
                  <span className="pos-label">Valor recibido</span>

                  <div className="pos-money is-large">
                    <span aria-hidden="true">$</span>

                    <input
                      className="pos-input"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="0"
                      value={amountReceived}
                      onChange={event =>
                        setAmountReceived(event.target.value)
                      }
                      onKeyDown={handleCashKeyDown}
                      disabled={isProcessing}
                      autoFocus={hasFinePointer()}
                    />
                  </div>
                </label>

                {/* ESTADO DEL PAGO */}
                <div role="status" aria-live="polite">
                  {!hasAmount && (
                    <div className="pm-status is-idle">
                      Escriba cuánto le entregan o toque un valor.
                    </div>
                  )}

                  {hasAmount && missingAmount > 0 && (
                    <div className="pm-status is-missing">
                      <span>Falta por recibir</span>
                      <strong>${fmt(missingAmount)}</strong>
                    </div>
                  )}

                  {hasAmount && paymentComplete && (
                    <div className="pm-status is-ok">
                      <span>Cambio a devolver</span>
                      <strong>${fmt(change)}</strong>
                    </div>
                  )}
                </div>

                <div className="pm-bills" aria-label="Valores rápidos">
                  <button
                    type="button"
                    className={`pm-bill is-exact ${
                      hasAmount && received === Number(total)
                        ? 'is-active'
                        : ''
                    }`}
                    onClick={() => setAmountReceived(String(total))}
                    disabled={isProcessing}
                  >
                    Exacto
                  </button>

                  {CASH_BILLS.map(bill => (
                    <button
                      key={bill}
                      type="button"
                      className={`pm-bill ${
                        hasAmount && received === bill ? 'is-active' : ''
                      }`}
                      onClick={() => setAmountReceived(String(bill))}
                      disabled={isProcessing}
                    >
                      ${money(bill)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* OTROS MÉTODOS */}
            {!isCash && currentMethod && (
              <div className="pm-info">
                <span className="pm-info-icon" aria-hidden="true">
                  {currentMethod.icon}
                </span>

                <div>
                  <strong>Pago con {currentMethod.label}</strong>
                  <p>
                    Se registrará un pago de ${fmt(total)}. Confirme que ya
                    lo recibió antes de continuar.
                  </p>
                </div>
              </div>
            )}
          </div>

          <footer className="pos-foot">
            <div className="pos-actions">
              <button
                type="button"
                className="pos-btn pos-btn-ghost"
                onClick={onClose}
                disabled={isProcessing}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="pos-btn pos-btn-success"
                onClick={onConfirm}
                disabled={isProcessing || !paymentComplete}
              >
                {isProcessing ? 'Procesando...' : '✓ Confirmar venta'}
              </button>
            </div>
          </footer>
        </div>
      </div>

      {/* MODAL BUSCAR CLIENTE */}
      {showClientSearch && (
        <ClientSearchModal
          isOpen={showClientSearch}
          onClose={() => setShowClientSearch(false)}
          onSelect={client => {
            setSelectedClient(client);
            setShowClientSearch(false);
          }}
          onCreateClient={() => {
            setShowClientSearch(false);
            setShowClientForm(true);
          }}
        />
      )}

      {/* MODAL NUEVO CLIENTE */}
      {showClientForm && (
        <ClientFormModal
          isOpen={showClientForm}
          onClose={() => setShowClientForm(false)}
          onClientCreated={client => {
            setSelectedClient(client);
            setShowClientForm(false);
          }}
        />
      )}
    </>,
    document.body
  );
}
