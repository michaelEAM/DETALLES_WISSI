import React, {
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

import { useNavigate } from 'react-router-dom';
import BarcodeScanner from './BarcodeScanner';
import * as SupabaseService from '../services/SupabaseService';
import './caja-registradora.css';
import ClientSearchModal from './ClientSearchModal';
import ClientFormModal from './ClientFormModal';
import QZTrayService from "../services/QZTrayService";


export default function CajaRegistradora({ products = [] }) {
  const navigate = useNavigate();

  // ============================================================
  // cientes
  // ============================================================

  const [selectedClient, setSelectedClient] =
    useState(null);

  const [showClientForm, setShowClientForm] =
    useState(false);

  const [showClientSearch, setShowClientSearch] =
    useState(false);

  // ============================================================
  // BÚSQUEDA
  // ============================================================
  const [searchText, setSearchText] = useState('');
  const [searchType, setSearchType] = useState('nombre');
  const [scannerOpen, setScannerOpen] = useState(false);

  // ============================================================
  // CARRITO
  // ============================================================
  const [cartItems, setCartItems] = useState([]);

  // ============================================================
  // ESTADOS GENERALES
  // ============================================================
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState(null);

  // ============================================================
  // VENTA RÁPIDA
  // Producto que NO existe en inventario
  // ============================================================
  const [showQuickSaleModal, setShowQuickSaleModal] =
    useState(false);

  const [quickSaleProduct, setQuickSaleProduct] =
    useState({
      categoria: '',
      nombre: '',
      cantidad: 1,
      precio: ''
    });
  // ============================================================
  // FACTURA
  // ============================================================
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState(null);

  // ============================================================
  // MODAL DE PAGO
  // ============================================================
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [amountReceived, setAmountReceived] = useState('');

  // ============================================================
  // DESCUENTO
  // ============================================================
  const [discount, setDiscount] = useState(0);

  // ============================================================
  // RESPONSIVE
  // ============================================================
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' &&
    window.innerWidth <= 768
  );

  // ============================================================
  // DETECTAR TAMAÑO DE PANTALLA
  // ============================================================
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener(
        'resize',
        handleResize
      );
    };
  }, []);

  // ============================================================
  // LIMPIAR MENSAJES
  // ============================================================
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setMessage(null);
    }, 4000);

    return () => clearTimeout(timer);
  }, [message]);

  // ============================================================
  // PRODUCTOS DISPONIBLES
  // ============================================================
  const availableProducts = useMemo(() => {
    return products.filter(
      product =>
        Number(product.stock_tienda || 0) > 0
    );
  }, [products]);

  // ============================================================
  // PRODUCTOS FILTRADOS
  // ============================================================
  const filteredProducts = useMemo(() => {
    const search = searchText
      .trim()
      .toLowerCase();

    if (!search) {
      return availableProducts;
    }

    return availableProducts.filter(product => {
      const name = String(
        product.name ||
        product.nombre ||
        ''
      ).toLowerCase();

      const description = String(
        product.description ||
        product.descripcion ||
        ''
      ).toLowerCase();

      const code = String(
        product.code ||
        product.codigo ||
        ''
      ).toLowerCase();

      if (searchType === 'codigo') {
        return code.includes(search);
      }

      return (
        name.includes(search) ||
        description.includes(search) ||
        code.includes(search)
      );
    });
  }, [
    availableProducts,
    searchText,
    searchType
  ]);

  // ============================================================
  // OBTENER PRECIO
  // ============================================================
  const getProductPrice = useCallback(product => {
    return Number(
      product.price ??
      product.precio ??
      0
    );
  }, []);

  // ============================================================
  // OBTENER NOMBRE
  // ============================================================
  const getProductName = useCallback(product => {
    return (
      product.name ||
      product.nombre ||
      'Producto sin nombre'
    );
  }, []);

  // ============================================================
  // OBTENER CÓDIGO
  // ============================================================
  const getProductCode = useCallback(product => {
    return (
      product.code ||
      product.codigo ||
      ''
    );
  }, []);

  // ============================================================
  // LIMPIAR FORMULARIO VENTA RÁPIDA
  // ============================================================
  const resetQuickSaleForm = useCallback(() => {
    setQuickSaleProduct({
      categoria: '',
      nombre: '',
      cantidad: 1,
      precio: ''
    });
  }, []);

  // ============================================================
  // AGREGAR VENTA RÁPIDA
  // ============================================================
  const handleAddQuickSale = () => {

    const categoria =
      quickSaleProduct.categoria.trim();

    const nombre =
      quickSaleProduct.nombre.trim();

    const cantidad =
      Number(
        quickSaleProduct.cantidad
      );

    const precio =
      Number(
        quickSaleProduct.precio
      );

    // ============================================================
    // VALIDAR CATEGORÍA
    // ============================================================

    if (!categoria) {

      setMessage({
        type: 'error',
        text: 'Seleccione una categoría.'
      });

      return;
    }

    // ============================================================
    // VALIDAR NOMBRE
    // ============================================================

    if (!nombre) {

      setMessage({
        type: 'error',
        text: 'Ingrese el nombre del producto.'
      });

      return;
    }

    // ============================================================
    // VALIDAR CANTIDAD
    // ============================================================

    if (
      !Number.isFinite(cantidad) ||
      cantidad < 1
    ) {

      setMessage({
        type: 'error',
        text: 'La cantidad debe ser mayor a 0.'
      });

      return;
    }

    // ============================================================
    // VALIDAR PRECIO
    // ============================================================

    if (
      !Number.isFinite(precio) ||
      precio <= 0
    ) {

      setMessage({
        type: 'error',
        text: 'Ingrese un precio válido.'
      });

      return;
    }

    // ============================================================
    // ID TEMPORAL
    // ============================================================

    const quickId =
      `quick-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 9)}`;

    // ============================================================
    // CREAR PRODUCTO DE VENTA RÁPIDA
    // ============================================================

    const quickItem = {

      id:
        quickId,

      product_id:
        null,

      tipo:
        'venta_rapida',

      es_venta_rapida:
        true,

      categoria:
        categoria,

      name:
        nombre,

      nombre:
        nombre,

      code:
        '',

      price:
        precio,

      cantidad:
        cantidad,

      // No pertenece al inventario
      stock_tienda:
        Infinity

    };

    // ============================================================
    // AGREGAR AL CARRITO
    // ============================================================

    setCartItems(prev => [
      ...prev,
      quickItem
    ]);

    // ============================================================
    // CERRAR MODAL
    // ============================================================

    setShowQuickSaleModal(false);

    // ============================================================
    // LIMPIAR FORMULARIO
    // ============================================================

    resetQuickSaleForm();

    // ============================================================
    // MENSAJE
    // ============================================================

    setMessage({

      type:
        'success',

      text:
        `Venta rápida agregada: ${nombre}`

    });

  };
  // ============================================================
  // AGREGAR PRODUCTO AL CARRITO
  // ============================================================
  const handleAddToCart = useCallback(
    product => {
      const stock = Number(
        product.stock_tienda || 0
      );

      if (stock <= 0) {
        setMessage({
          type: 'error',
          text:
            'Este producto no tiene stock disponible.'
        });

        return;
      }

      setCartItems(prev => {
        const existing = prev.find(
          item => item.id === product.id
        );

        if (existing) {
          const newQty =
            Number(existing.cantidad) + 1;

          if (newQty > stock) {
            setMessage({
              type: 'error',
              text:
                `Stock máximo disponible: ${stock}`
            });

            return prev;
          }

          return prev.map(item =>
            item.id === product.id
              ? {
                ...item,
                cantidad: newQty
              }
              : item
          );
        }

        return [
          ...prev,
          {
            id: product.id,
            name: getProductName(product),
            code: getProductCode(product),
            price: getProductPrice(product),
            stock_tienda: stock,
            cantidad: 1,
            tipo: 'inventario',
            es_venta_rapida: false
          }
        ];
      });

      setMessage({
        type: 'success',
        text:
          `Agregado: ${getProductName(product)}`
      });

      setSearchText('');
    },
    [
      getProductName,
      getProductCode,
      getProductPrice
    ]
  );

  // ============================================================
  // BUSCAR CON ENTER
  // ============================================================
  const handleSearchKeyDown = useCallback(
    event => {
      if (event.key !== 'Enter') return;

      const value = searchText
        .trim()
        .toLowerCase();

      if (!value) return;

      let product = null;

      if (searchType === 'codigo') {
        product = availableProducts.find(item => {
          const code = String(
            item.code ||
            item.codigo ||
            ''
          )
            .trim()
            .toLowerCase();

          return code === value;
        });
      } else {
        product = availableProducts.find(item => {
          const name = String(
            item.name ||
            item.nombre ||
            ''
          )
            .trim()
            .toLowerCase();

          const code = String(
            item.code ||
            item.codigo ||
            ''
          )
            .trim()
            .toLowerCase();

          return (
            name === value ||
            code === value
          );
        });

        if (!product) {
          product = filteredProducts[0];
        }
      }

      if (product) {
        handleAddToCart(product);
      } else {
        setMessage({
          type: 'error',
          text: 'No se encontró el producto.'
        });
      }
    },
    [
      searchText,
      searchType,
      availableProducts,
      filteredProducts,
      handleAddToCart
    ]
  );

  // ============================================================
  // ACTUALIZAR CANTIDAD
  // ============================================================
  const handleUpdateQuantity = useCallback(
    (productId, newQty) => {
      const quantity = Number(newQty);

      setCartItems(prev =>
        prev.map(item => {
          if (item.id !== productId) {
            return item;
          }

          if (
            !Number.isFinite(quantity) ||
            quantity < 1
          ) {
            return {
              ...item,
              cantidad: 1
            };
          }

          // ----------------------------------------------------
          // VENTA RÁPIDA
          // ----------------------------------------------------
          if (
            item.tipo === 'venta_rapida' ||
            item.es_venta_rapida
          ) {
            return {
              ...item,
              cantidad: quantity
            };
          }

          // ----------------------------------------------------
          // PRODUCTO NORMAL
          // ----------------------------------------------------
          if (
            quantity >
            Number(item.stock_tienda || 0)
          ) {
            setMessage({
              type: 'error',
              text:
                `Stock máximo disponible: ${item.stock_tienda}`
            });

            return item;
          }

          return {
            ...item,
            cantidad: quantity
          };
        })
      );
    },
    []
  );

  // ============================================================
  // ELIMINAR PRODUCTO
  // ============================================================
  const handleRemoveFromCart =
    useCallback(productId => {
      setCartItems(prev =>
        prev.filter(
          item => item.id !== productId
        )
      );
    }, []);

  // ============================================================
  // LIMPIAR CARRITO
  // ============================================================
  const handleClearCart = useCallback(() => {
    if (cartItems.length === 0) {
      return;
    }

    const confirmClear = window.confirm(
      '¿Está seguro de que desea limpiar la venta actual?'
    );

    if (confirmClear) {
      setCartItems([]);
      setDiscount(0);
      setAmountReceived('');

      setMessage({
        type: 'success',
        text: 'Venta limpiada.'
      });
    }
  }, [cartItems.length]);

  // ============================================================
  // TOTAL DE PRODUCTOS
  // ============================================================
  const totalItems = useMemo(() => {
    return cartItems.reduce(
      (sum, item) =>
        sum + Number(item.cantidad || 0),
      0
    );
  }, [cartItems]);

  // ============================================================
  // SUBTOTAL
  // ============================================================
  const subtotal = useMemo(() => {
    return cartItems.reduce(
      (sum, item) =>
        sum +
        Number(item.price || 0) *
        Number(item.cantidad || 0),
      0
    );
  }, [cartItems]);

  // ============================================================
  // DESCUENTO VÁLIDO
  // ============================================================
  const validDiscount = Math.min(
    Math.max(Number(discount) || 0, 0),
    subtotal
  );

  // ============================================================
  // TOTAL
  // ============================================================
  const totalPrice = Math.max(
    subtotal - validDiscount,
    0
  );

  // ============================================================
  // PAGO RECIBIDO
  // ============================================================
  const received =
    Number(amountReceived) || 0;

  // ============================================================
  // CAMBIO
  // ============================================================
  const change =
    paymentMethod === 'efectivo'
      ? Math.max(
        received - totalPrice,
        0
      )
      : 0;

  // ============================================================
  // DINERO FALTANTE
  // ============================================================
  const missingAmount =
    paymentMethod === 'efectivo'
      ? Math.max(
        totalPrice - received,
        0
      )
      : 0;

  // ============================================================
  // PAGO COMPLETO
  // ============================================================
  const paymentComplete =
    paymentMethod !== 'efectivo' ||
    received >= totalPrice;

  // ============================================================
  // ESCANEAR CÓDIGO
  // ============================================================
  const handleBarcodeScan = useCallback(
    barcode => {
      setScannerOpen(false);

      const cleanBarcode = String(barcode)
        .trim()
        .toLowerCase();

      const product =
        availableProducts.find(product => {
          const code = String(
            product.code ||
            product.codigo ||
            ''
          )
            .trim()
            .toLowerCase();

          return code === cleanBarcode;
        });

      if (product) {
        handleAddToCart(product);
      } else {
        setMessage({
          type: 'error',
          text:
            `Producto no encontrado: ${barcode}`
        });
      }
    },
    [
      availableProducts,
      handleAddToCart
    ]
  );

  // ============================================================
  // ABRIR PAGO
  // ============================================================
  const handleOpenPayment = useCallback(() => {
    if (cartItems.length === 0) {
      setMessage({
        type: 'error',
        text:
          'Agregue productos antes de cobrar.'
      });

      return;
    }

    setPaymentMethod('efectivo');
    setAmountReceived('');
    setShowPaymentModal(true);
  }, [cartItems.length]);

  // ============================================================
  // CERRAR PAGO
  // ============================================================
  const handleClosePayment = useCallback(() => {
    if (isProcessing) return;

    setShowPaymentModal(false);
  }, [isProcessing]);

  // ============================================================
  // FINALIZAR VENTA
  // ============================================================
  const handleCheckout = useCallback(async () => {
    if (cartItems.length === 0) {
      setMessage({
        type: 'error',
        text: 'El carrito está vacío.'
      });

      return;
    }

    if (!paymentComplete) {
      setMessage({
        type: 'error',
        text:
          `Faltan $${missingAmount.toLocaleString(
            'es-CO'
          )}`
      });

      return;
    }

    setIsProcessing(true);
    setMessage(null);

    try {
      // --------------------------------------------------------
      // INFORMACIÓN DEL PAGO
      // --------------------------------------------------------
      const paymentData = {
        metodo_pago: paymentMethod,

        monto_recibido:
          paymentMethod === 'efectivo'
            ? received
            : totalPrice,

        cambio:
          paymentMethod === 'efectivo'
            ? change
            : 0,

        subtotal,

        descuento: validDiscount,

        total: totalPrice,

        cliente_id: selectedClient?.id || null
      };

      // --------------------------------------------------------
      // REGISTRAR VENTA
      // --------------------------------------------------------
      const result =
        await SupabaseService.finalizarVentaCaja(
          cartItems,
          paymentData
        );

      // --------------------------------------------------------
      // CONSTRUIR INFORMACIÓN DE LA FACTURA
      // --------------------------------------------------------
      const saleItems =
        result?.items ||
        cartItems.map(item => ({
          name: item.name,
          nombre: item.name,
          cantidad: item.cantidad,
          precio_unitario: item.price,
          price: item.price,
          subtotal:
            Number(item.price || 0) *
            Number(item.cantidad || 0),
          tipo: item.tipo,
          es_venta_rapida:
            item.es_venta_rapida || false
        }));

      const saleData = {
        ...result,

        // ========================================================
        // CLIENTE
        // ========================================================
        cliente: selectedClient
          ? {
            id: selectedClient.id,
            nombre: selectedClient.nombre,
            apellido: selectedClient.apellido,
            tipo_documento:
              selectedClient.tipo_documento,
            numero_documento:
              selectedClient.numero_documento,
            telefono:
              selectedClient.telefono,
            correo:
              selectedClient.correo,
            direccion:
              selectedClient.direccion
          }
          : null,

        metodo_pago: paymentMethod,

        monto_recibido:
          paymentMethod === 'efectivo'
            ? received
            : totalPrice,

        cambio:
          paymentMethod === 'efectivo'
            ? change
            : 0,

        subtotal,

        descuento: validDiscount,

        total: totalPrice,

        fecha:
          result?.fecha ||
          new Date().toISOString(),

        items: saleItems
      };

      setLastSale(saleData);

      // --------------------------------------------------------
      // LIMPIAR VENTA
      // --------------------------------------------------------
      setCartItems([]);
      setDiscount(0);
      setAmountReceived('');
      setSelectedClient(null);

      setShowPaymentModal(false);

      // --------------------------------------------------------
      // MOSTRAR FACTURA
      // --------------------------------------------------------
      setShowReceipt(true);

      setMessage({
        type: 'success',
        text:
          'Venta registrada exitosamente.'
      });
    } catch (error) {
      console.error(
        'Error al registrar venta:',
        error
      );

      setMessage({
        type: 'error',
        text:
          error?.message ||
          'No fue posible registrar la venta.'
      });
    } finally {
      setIsProcessing(false);
    }
  }, [
    cartItems,
    paymentComplete,
    missingAmount,
    paymentMethod,
    received,
    change,
    subtotal,
    validDiscount,
    totalPrice,
    selectedClient
  ]);

  // ============================================================
  // FORMATO MONEDA
  // ============================================================
  const formatMoney = useCallback(value => {
    return Number(value || 0).toLocaleString(
      'es-CO',
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }
    );
  }, []);

  // ============================================================
  // RENDER MOBILE
  // ============================================================
  if (isMobile) {
    return (
      <CajaRegistradoraMobile
        filteredProducts={filteredProducts}
        cartItems={cartItems}
        totalItems={totalItems}
        subtotal={subtotal}
        discount={discount}
        setDiscount={setDiscount}
        totalPrice={totalPrice}
        message={message}
        isProcessing={isProcessing}
        showReceipt={showReceipt}
        lastSale={lastSale}
        searchText={searchText}
        setSearchText={setSearchText}
        searchType={searchType}
        setSearchType={setSearchType}
        scannerOpen={scannerOpen}
        setScannerOpen={setScannerOpen}
        handleAddToCart={handleAddToCart}
        handleUpdateQuantity={handleUpdateQuantity}
        handleRemoveFromCart={
          handleRemoveFromCart
        }
        handleBarcodeScan={handleBarcodeScan}
        handleOpenPayment={handleOpenPayment}
        handleClearCart={handleClearCart}
        setShowReceipt={setShowReceipt}
        handleSearchKeyDown={
          handleSearchKeyDown
        }
        navigate={navigate}
        formatMoney={formatMoney}
        showPaymentModal={showPaymentModal}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        amountReceived={amountReceived}
        setAmountReceived={setAmountReceived}
        received={received}
        change={change}
        missingAmount={missingAmount}
        paymentComplete={paymentComplete}
        handleClosePayment={
          handleClosePayment
        }
        handleCheckout={handleCheckout}
        showQuickSaleModal={
          showQuickSaleModal
        }
        setShowQuickSaleModal={
          setShowQuickSaleModal
        }
        quickSaleProduct={quickSaleProduct}
        setQuickSaleProduct={
          setQuickSaleProduct
        }
        handleAddQuickSale={
          handleAddQuickSale
        }

        // CLIENTE
        selectedClient={selectedClient}
        setSelectedClient={setSelectedClient}
        showClientForm={showClientForm}
        setShowClientForm={setShowClientForm}
        showClientSearch={showClientSearch}
        setShowClientSearch={setShowClientSearch}
      />
    );
  }

  // ============================================================
  // RENDER DESKTOP
  // ============================================================
  return (
    <div className="caja-container">

      {/* HEADER */}
      <header className="caja-header">

        <div>
          <h1>
            🧾 Caja / Punto de Venta
          </h1>

          <span>
            Facturación y ventas
          </span>
        </div>



        <button
          className="btn-back"
          onClick={() => navigate('/')}
        >
          ← Volver
        </button>

      </header>

      <div className="caja-content">

        {/* ======================================================
            PRODUCTOS
        ====================================================== */}
        <section className="caja-products-section">

          <div className="section-title">

            <div>
              <h2>
                Productos
              </h2>

              <span>
                {filteredProducts.length}{' '}
                disponibles
              </span>
            </div>

            <button
              className="btn-quick-sale"
              onClick={() =>
                setShowQuickSaleModal(true)
              }
            >
              ⚡ Venta rápida
            </button>

          </div>

          {/* BUSCADOR */}
          <div className="caja-search-container">

            <div className="search-tabs">

              <button
                className={`tab ${searchType === 'nombre'
                  ? 'active'
                  : ''
                  }`}
                onClick={() =>
                  setSearchType('nombre')
                }
              >
                🔍 Producto
              </button>

              <button
                className={`tab ${searchType === 'codigo'
                  ? 'active'
                  : ''
                  }`}
                onClick={() =>
                  setSearchType('codigo')
                }
              >
                🔢 Código
              </button>

            </div>

            <div className="search-input-group">

              <input
                type="text"
                placeholder={
                  searchType === 'nombre'
                    ? 'Buscar producto y presionar Enter...'
                    : 'Escanear o escribir código y presionar Enter...'
                }
                value={searchText}
                onChange={event =>
                  setSearchText(
                    event.target.value
                  )
                }
                onKeyDown={
                  handleSearchKeyDown
                }
                className="search-input"
                autoFocus
              />

              <button
                className="btn-scanner"
                onClick={() =>
                  setScannerOpen(true)
                }
              >
                📷 Escanear
              </button>

            </div>

            {scannerOpen && (
              <BarcodeScanner
                onScan={handleBarcodeScan}
                onClose={() =>
                  setScannerOpen(false)
                }
              />
            )}

          </div>

          {/* PRODUCTOS */}
          <div className="caja-products-grid">

            {filteredProducts.length > 0 ? (

              filteredProducts.map(product => {
                const price =
                  getProductPrice(product);

                const stock =
                  Number(
                    product.stock_tienda || 0
                  );

                return (
                  <div
                    className="caja-product-card"
                    key={product.id}
                  >

                    <div className="product-header">

                      <h3>
                        {getProductName(product)}
                      </h3>

                      <span className="product-code">
                        {getProductCode(product)}
                      </span>

                    </div>

                    <div className="product-info">

                      <span className="product-price">
                        ${formatMoney(price)}
                      </span>

                      <span className="product-stock">
                        Stock: {stock}
                      </span>

                    </div>

                    <button
                      className="btn-add-cart"
                      onClick={() =>
                        handleAddToCart(product)
                      }
                      disabled={stock <= 0}
                    >
                      + Agregar
                    </button>

                  </div>
                );
              })

            ) : (

              <div className="no-products">
                <p>
                  No se encontraron productos.
                </p>
              </div>

            )}

          </div>

        </section>

        {/* ======================================================
            CARRITO
        ====================================================== */}
        <aside className="caja-cart-section">

          <div className="caja-cart-header">

            <div>
              <h2>
                🛒 Venta actual
              </h2>

              <span>
                {totalItems} producto(s)
              </span>
            </div>

            {cartItems.length > 0 && (
              <button
                className="btn-clear-cart"
                onClick={handleClearCart}
                title="Limpiar venta"
              >
                🗑️
              </button>
            )}

          </div>

          {/* MENSAJE */}
          {message && (
            <div
              className={`caja-message ${message.type}`}
            >
              {message.text}
            </div>
          )}

          {/* CARRITO VACÍO */}
          {cartItems.length === 0 ? (

            <div className="caja-cart-empty">

              <div className="empty-icon">
                🛒
              </div>

              <h3>
                No hay productos
              </h3>

              <p>
                Escanea un código de barras
                o busca un producto.
              </p>

            </div>

          ) : (

            <>

              {/* PRODUCTOS */}
              <div className="caja-cart-items">

                {cartItems.map(item => {

                  const isQuickSale =
                    item.tipo ===
                    'venta_rapida' ||
                    item.es_venta_rapida;

                  return (
                    <div
                      className={`caja-cart-item ${isQuickSale
                        ? 'quick-sale-item'
                        : ''
                        }`}
                      key={item.id}
                    >

                      <div className="item-info">

                        <h4>
                          {item.name}
                        </h4>

                        {isQuickSale && (
                          <small>
                            ⚡ Venta rápida
                          </small>
                        )}

                        <small>
                          ${formatMoney(item.price)} c/u
                        </small>

                        <strong>
                          $
                          {formatMoney(
                            Number(item.price) *
                            Number(
                              item.cantidad
                            )
                          )}
                        </strong>

                      </div>

                      <div className="item-quantity">

                        <button
                          className="qty-btn"
                          onClick={() =>
                            handleUpdateQuantity(
                              item.id,
                              item.cantidad - 1
                            )
                          }
                          disabled={
                            item.cantidad <= 1
                          }
                        >
                          −
                        </button>

                        <input
                          type="number"
                          min="1"
                          max={
                            isQuickSale
                              ? undefined
                              : item.stock_tienda
                          }
                          value={item.cantidad}
                          onChange={event =>
                            handleUpdateQuantity(
                              item.id,
                              event.target.value
                            )
                          }
                          className="qty-input"
                        />

                        <button
                          className="qty-btn"
                          onClick={() =>
                            handleUpdateQuantity(
                              item.id,
                              item.cantidad + 1
                            )
                          }
                          disabled={
                            !isQuickSale &&
                            item.cantidad >=
                            item.stock_tienda
                          }
                        >
                          +
                        </button>

                      </div>

                      <button
                        className="btn-remove-item"
                        onClick={() =>
                          handleRemoveFromCart(
                            item.id
                          )
                        }
                      >
                        🗑️
                      </button>

                    </div>
                  );
                })}

              </div>

              {/* RESUMEN */}
              <div className="caja-cart-summary">

                <div className="summary-row">

                  <span>
                    Subtotal:
                  </span>

                  <strong>
                    ${formatMoney(subtotal)}
                  </strong>

                </div>

                <div className="summary-row discount-row">

                  <span>
                    Descuento:
                  </span>

                  <input
                    type="number"
                    min="0"
                    max={subtotal}
                    value={discount}
                    onChange={event =>
                      setDiscount(
                        event.target.value
                      )
                    }
                    className="discount-input"
                  />

                </div>

                <div className="summary-row total">

                  <span>
                    TOTAL
                  </span>

                  <strong>
                    ${formatMoney(totalPrice)}
                  </strong>

                </div>

              </div>

              {/* COBRAR */}
              <button
                className="btn-checkout"
                onClick={handleOpenPayment}
                disabled={isProcessing}
              >
                💰 COBRAR $
                {formatMoney(totalPrice)}
              </button>

            </>

          )}

        </aside>

      </div>

      {/* ========================================================
          MODAL VENTA RÁPIDA
      ======================================================== */}
      {showQuickSaleModal && (
        <QuickSaleModal
          product={quickSaleProduct}
          setProduct={setQuickSaleProduct}
          onClose={() => {
            setShowQuickSaleModal(false);
            resetQuickSaleForm();
          }}
          onConfirm={handleAddQuickSale}
          isProcessing={isProcessing}
        />
      )}

      {/* ========================================================
          MODAL DE PAGO
      ======================================================== */}
      {showPaymentModal && (

        <PaymentModal
          total={totalPrice}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          amountReceived={amountReceived}
          setAmountReceived={setAmountReceived}
          received={received}
          change={change}
          missingAmount={missingAmount}
          paymentComplete={paymentComplete}
          isProcessing={isProcessing}
          onClose={handleClosePayment}
          onConfirm={handleCheckout}
          formatMoney={formatMoney}

          // CLIENTE
          selectedClient={selectedClient}
          setSelectedClient={setSelectedClient}
          showClientForm={showClientForm}
          setShowClientForm={setShowClientForm}
          showClientSearch={showClientSearch}
          setShowClientSearch={setShowClientSearch}
        />

      )}

      {/* ========================================================
          FACTURA
      ======================================================== */}
      {showReceipt && lastSale && (

        <ReceiptModal
          sale={lastSale}
          onClose={() =>
            setShowReceipt(false)
          }
        />

      )}

    </div>
  );
}

// =================================================================
// MODAL VENTA RÁPIDA
// =================================================================

// =================================================================
// MODAL VENTA RÁPIDA
// =================================================================

function QuickSaleModal({
  product,
  setProduct,
  onClose,
  onConfirm,
  isProcessing
}) {

  const categorias = [
    'Piñatería',
    'Juguetes',
    'Helados',
    'Peluches',
    'Otros'
  ];

  return (
    <div className="quick-sale-overlay">

      <div className="quick-sale-modal">

        {/* ======================================================
            HEADER
        ====================================================== */}

        <div className="quick-sale-header">

          <div>
            <h2>
              ⚡ Venta rápida
            </h2>

            <span>
              Producto no registrado en inventario
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
          >
            ✕
          </button>

        </div>

        {/* ======================================================
            INFORMACIÓN
        ====================================================== */}

        <div className="quick-sale-info">

          <p>
            Este producto se registrará únicamente
            en esta venta y <strong>no afectará el inventario</strong>.
          </p>

        </div>

        {/* ======================================================
            FORMULARIO
        ====================================================== */}

        <div className="quick-sale-form">

          {/* CATEGORÍA */}

          <div className="quick-sale-field">

            <label>
              Categoría *
            </label>

            <select
              value={product.categoria}
              onChange={event =>
                setProduct(prev => ({
                  ...prev,
                  categoria: event.target.value
                }))
              }
              disabled={isProcessing}
            >

              <option value="">
                Seleccione una categoría
              </option>

              {categorias.map(categoria => (

                <option
                  key={categoria}
                  value={categoria}
                >
                  {categoria}
                </option>

              ))}

            </select>

          </div>

          {/* NOMBRE */}

          <div className="quick-sale-field">

            <label>
              Nombre del producto *
            </label>

            <input
              type="text"
              placeholder="Ej: Globo número 5"
              value={product.nombre}
              onChange={event =>
                setProduct(prev => ({
                  ...prev,
                  nombre: event.target.value
                }))
              }
              disabled={isProcessing}
              autoFocus
            />

          </div>

          {/* CANTIDAD */}

          <div className="quick-sale-row">

            <div className="quick-sale-field">

              <label>
                Cantidad *
              </label>

              <input
                type="number"
                min="1"
                value={product.cantidad}
                onChange={event =>
                  setProduct(prev => ({
                    ...prev,
                    cantidad: event.target.value
                  }))
                }
                disabled={isProcessing}
              />

            </div>

            {/* PRECIO */}

            <div className="quick-sale-field">

              <label>
                Precio unitario *
              </label>

              <input
                type="number"
                min="1"
                placeholder="Ej: 10000"
                value={product.precio}
                onChange={event =>
                  setProduct(prev => ({
                    ...prev,
                    precio: event.target.value
                  }))
                }
                disabled={isProcessing}
              />

            </div>

          </div>

          {/* ==================================================
              TOTAL
          ================================================== */}

          {Number(product.cantidad) > 0 &&
            Number(product.precio) > 0 && (

              <div className="quick-sale-total">

                <span>
                  Total:
                </span>

                <strong>
                  $
                  {(
                    Number(product.cantidad) *
                    Number(product.precio)
                  ).toLocaleString('es-CO')}
                </strong>

              </div>

            )}

        </div>

        {/* ======================================================
            BOTONES
        ====================================================== */}

        <div className="quick-sale-actions">

          <button
            type="button"
            className="quick-sale-cancel"
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="quick-sale-confirm"
            onClick={onConfirm}
            disabled={isProcessing}
          >
            {isProcessing
              ? 'Procesando...'
              : '✓ Agregar a la venta'}
          </button>

        </div>

      </div>

    </div>
  );
}

// =================================================================
// MODAL DE PAGO
// =================================================================

// =================================================================
// MODAL DE PAGO
// =================================================================

function PaymentModal({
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

  const methods = [
    {
      id: 'efectivo',
      icon: '💵',
      label: 'Efectivo'
    },

    /* No se esta recibiendo tarjeta por ahora
    {
      id: 'tarjeta',
      icon: '💳',
      label: 'Tarjeta'
    },
    */
    {
      id: 'nequi',
      icon: '📱',
      label: 'Nequi'
    },
    {
      id: 'daviplata',
      icon: '📱',
      label: 'Daviplata'
    },
    {
      id: 'transferencia',
      icon: '🏦',
      label: 'Transferencia'
    }
  ];

  return (
    <div className="payment-overlay">

      <div className="payment-modal">

        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="payment-header">

          <div>
            <h2>
              💰 Cobrar venta
            </h2>

            <span>
              Seleccione la forma de pago
            </span>
          </div>

          <button
            onClick={onClose}
            disabled={isProcessing}
          >
            ✕
          </button>

        </div>

        {/* =====================================================
            TOTAL
        ===================================================== */}

        <div className="payment-total">

          <span>
            Total a pagar
          </span>

          <strong>
            ${formatMoney(total)}
          </strong>

        </div>

        {/* =====================================================
            CLIENTE
        ===================================================== */}

        <div className="client-section">

          <label>
            Cliente
          </label>

          {!selectedClient ? (

            <div className="client-actions">

              <button
                type="button"
                onClick={() =>
                  setShowClientSearch(true)
                }
                disabled={isProcessing}
                className="client-search-button"
              >
                🔎 Buscar cliente
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowClientForm(true)
                }
                disabled={isProcessing}
                className="client-new-button"
              >
                ➕ Nuevo cliente
              </button>

            </div>

          ) : (

            <div className="selected-client">

              <div>

                <strong>
                  {selectedClient.nombre}{' '}
                  {selectedClient.apellido || ''}
                </strong>

                <span>
                  {selectedClient.tipo_documento}{' '}
                  {selectedClient.numero_documento}
                </span>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedClient(null)
                }
                disabled={isProcessing}
              >
                Cambiar
              </button>

            </div>

          )}

        </div>

        {/* =====================================================
            MÉTODOS DE PAGO
        ===================================================== */}

        <div className="payment-methods">

          {methods.map(method => (

            <button
              key={method.id}
              type="button"
              className={
                paymentMethod === method.id
                  ? 'payment-method active'
                  : 'payment-method'
              }
              onClick={() =>
                setPaymentMethod(method.id)
              }
              disabled={isProcessing}
            >

              <span>
                {method.icon}
              </span>

              <strong>
                {method.label}
              </strong>

            </button>

          ))}

        </div>

        {/* =====================================================
            EFECTIVO
        ===================================================== */}

        {paymentMethod === 'efectivo' && (

          <div className="cash-section">

            <label>
              ¿Valor recibido?
            </label>

            <input
              type="number"
              min="0"
              value={amountReceived}
              onChange={event =>
                setAmountReceived(
                  event.target.value
                )
              }
              placeholder="Recibí"
              autoFocus
              disabled={isProcessing}
            />

            <div className="quick-cash">

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived(
                    String(total)
                  )
                }
                disabled={isProcessing}
              >
                Exacto
              </button>

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived('2000')
                }
                disabled={isProcessing}
              >
                $2.000
              </button>

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived('5000')
                }
                disabled={isProcessing}
              >
                $5.000
              </button>

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived('10000')
                }
                disabled={isProcessing}
              >
                $10.000
              </button>

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived('20000')
                }
                disabled={isProcessing}
              >
                $20.000
              </button>

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived('50000')
                }
                disabled={isProcessing}
              >
                $50.000
              </button>

              <button
                type="button"
                className="boton"
                onClick={() =>
                  setAmountReceived('100000')
                }
                disabled={isProcessing}
              >
                $100.000
              </button>

            </div>

            {/* FALTA */}

            {missingAmount > 0 && (

              <div className="payment-missing">

                <span>
                  Falta por recibir
                </span>

                <strong>
                  ${formatMoney(missingAmount)}
                </strong>

              </div>

            )}

            {/* CAMBIO */}

            {paymentComplete && (

              <div className="payment-change">

                <span>
                  Cambio a devolver
                </span>

                <strong>
                  ${formatMoney(change)}
                </strong>

              </div>

            )}

          </div>

        )}

        {/* =====================================================
            OTROS MÉTODOS
        ===================================================== */}

        {paymentMethod !== 'efectivo' && (

          <div className="payment-confirm-info">

            <span>
              Pago seleccionado
            </span>

            <strong>
              {
                methods.find(
                  method =>
                    method.id === paymentMethod
                )?.label
              }
            </strong>

            <small>
              Se registrará un pago de $
              {formatMoney(total)}
            </small>

          </div>

        )}

        {/* =====================================================
            BOTONES
        ===================================================== */}

        <div className="payment-actions">

          <button
            type="button"
            className="payment-cancel"
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="payment-confirm"
            onClick={onConfirm}
            disabled={
              isProcessing ||
              !paymentComplete
            }
          >
            {isProcessing
              ? 'Procesando...'
              : '✓ Confirmar venta'}
          </button>

        </div>

      </div>

      {/* =====================================================
          MODAL BUSCAR CLIENTE
      ===================================================== */}

      {showClientSearch && (
        <ClientSearchModal
          isOpen={showClientSearch}
          onClose={() => {
            setShowClientSearch(false);
          }}
          onSelect={(client) => {
            setSelectedClient(client);
            setShowClientSearch(false);
          }}
          onCreateClient={() => {
            setShowClientSearch(false);
            setShowClientForm(true);
          }}
        />
      )}

      {/* =====================================================
          MODAL NUEVO CLIENTE
      ===================================================== */}

      {showClientForm && (
        <ClientFormModal
          isOpen={showClientForm}
          onClose={() => {
            setShowClientForm(false);
          }}
          onClientCreated={(client) => {
            setSelectedClient(client);
            setShowClientForm(false);
          }}
        />
      )}

    </div>
  );
}


// =================================================================
// VERSIÓN MOBILE
// =================================================================

function CajaRegistradoraMobile({
  filteredProducts,
  cartItems,
  totalItems,
  subtotal,
  discount,
  setDiscount,
  totalPrice,
  message,
  isProcessing,
  showReceipt,
  lastSale,
  searchText,
  setSearchText,
  searchType,
  setSearchType,
  scannerOpen,
  setScannerOpen,
  handleAddToCart,
  handleUpdateQuantity,
  handleRemoveFromCart,
  handleBarcodeScan,
  handleOpenPayment,
  handleClearCart,
  setShowReceipt,
  handleSearchKeyDown,
  navigate,
  formatMoney,
  showPaymentModal,
  paymentMethod,
  setPaymentMethod,
  amountReceived,
  setAmountReceived,
  received,
  change,
  missingAmount,
  paymentComplete,
  handleClosePayment,
  handleCheckout,
  showQuickSaleModal,
  setShowQuickSaleModal,
  quickSaleProduct,
  setQuickSaleProduct,
  handleAddQuickSale,

  // CLIENTE
  selectedClient,
  setSelectedClient,
  showClientForm,
  setShowClientForm,
  showClientSearch,
  setShowClientSearch

}) {
  const [showCart, setShowCart] =
    useState(false);

  return (
    <div className="caja-mobile">

      {/* HEADER */}
      <header className="caja-mobile-header">

        <div>
          <h1>
            🧾 Caja POS
          </h1>

          <span>
            Punto de venta
          </span>
        </div>

        <button
          className="btn-back"
          onClick={() =>
            navigate('/')
          }
        >
          ←
        </button>

      </header>

      {/* BOTÓN VENTA RÁPIDA */}
      <button
        className="btn-quick-sale"
        onClick={() =>
          setShowQuickSaleModal(true)
        }
      >
        ⚡ Venta rápida
      </button>

      {/* BUSCADOR */}
      <div className="caja-mobile-search">

        <div className="search-tabs">

          <button
            className={
              searchType === 'nombre'
                ? 'tab active'
                : 'tab'
            }
            onClick={() =>
              setSearchType('nombre')
            }
          >
            Producto
          </button>

          <button
            className={
              searchType === 'codigo'
                ? 'tab active'
                : 'tab'
            }
            onClick={() =>
              setSearchType('codigo')
            }
          >
            Código
          </button>

        </div>

        <input
          type="text"
          placeholder={
            searchType === 'nombre'
              ? 'Buscar producto...'
              : 'Código...'
          }
          value={searchText}
          onChange={event =>
            setSearchText(
              event.target.value
            )
          }
          onKeyDown={handleSearchKeyDown}
          className="search-input-mobile"
          autoFocus
        />

        <button
          className="btn-scanner-mobile"
          onClick={() =>
            setScannerOpen(true)
          }
        >
          📷 Escanear
        </button>

        {scannerOpen && (
          <BarcodeScanner
            onScan={handleBarcodeScan}
            onClose={() =>
              setScannerOpen(false)
            }
          />
        )}

      </div>

      {/* MENSAJE */}
      {message && (
        <div
          className={`caja-message ${message.type}`}
        >
          {message.text}
        </div>
      )}

      {/* PRODUCTOS */}
      <div className="caja-mobile-products">

        {filteredProducts.length > 0 ? (

          filteredProducts.map(product => (

            <div
              className="caja-product-card-mobile"
              key={product.id}
            >

              <div>

                <h3>
                  {product.name ||
                    product.nombre}
                </h3>

                <p>
                  $
                  {formatMoney(
                    product.price ??
                    product.precio ??
                    0
                  )}
                </p>

                <small>
                  Stock:{' '}
                  {product.stock_tienda}
                </small>

              </div>

              <button
                className="btn-add-cart-mobile"
                onClick={() =>
                  handleAddToCart(product)
                }
              >
                +
              </button>

            </div>

          ))

        ) : (

          <p>
            No se encontraron productos.
          </p>

        )}

      </div>

      {/* CARRITO FLOTANTE */}
      <button
        className="cart-floating-btn-caja"
        onClick={() =>
          setShowCart(true)
        }
      >
        🛒

        {totalItems > 0 && (
          <span className="cart-badge-caja">
            {totalItems}
          </span>
        )}

      </button>

      {/* MODAL CARRITO */}
      {showCart && (

        <div className="cart-modal-mobile-caja">

          <div className="cart-modal-header-caja">

            <div>
              <h2>
                Venta actual
              </h2>

              <span>
                {totalItems} producto(s)
              </span>
            </div>

            <button
              onClick={() =>
                setShowCart(false)
              }
            >
              ✕
            </button>

          </div>

          {cartItems.length === 0 ? (

            <div
              style={{
                padding: '30px',
                textAlign: 'center'
              }}
            >
              🛒
              <br />
              El carrito está vacío
            </div>

          ) : (

            <>

              <div className="cart-items-mobile-caja">

                {cartItems.map(item => {

                  const isQuickSale =
                    item.tipo ===
                    'venta_rapida' ||
                    item.es_venta_rapida;

                  return (
                    <div
                      className="cart-item-mobile-caja"
                      key={item.id}
                    >

                      <div>

                        <h4>
                          {item.name}
                        </h4>

                        {isQuickSale && (
                          <small>
                            ⚡ Venta rápida
                          </small>
                        )}

                        <small>
                          ${formatMoney(item.price)}
                          {' '}c/u
                        </small>

                        <p>
                          $
                          {formatMoney(
                            Number(item.price) *
                            Number(
                              item.cantidad
                            )
                          )}
                        </p>

                      </div>

                      <div className="qty-controls-mobile">

                        <button
                          onClick={() =>
                            handleUpdateQuantity(
                              item.id,
                              item.cantidad - 1
                            )
                          }
                          disabled={
                            item.cantidad <= 1
                          }
                        >
                          −
                        </button>

                        <input
                          type="number"
                          min="1"
                          max={
                            isQuickSale
                              ? undefined
                              : item.stock_tienda
                          }
                          value={item.cantidad}
                          onChange={event =>
                            handleUpdateQuantity(
                              item.id,
                              event.target.value
                            )
                          }
                        />

                        <button
                          onClick={() =>
                            handleUpdateQuantity(
                              item.id,
                              item.cantidad + 1
                            )
                          }
                          disabled={
                            !isQuickSale &&
                            item.cantidad >=
                            item.stock_tienda
                          }
                        >
                          +
                        </button>

                      </div>

                      <button
                        onClick={() =>
                          handleRemoveFromCart(
                            item.id
                          )
                        }
                      >
                        🗑️
                      </button>

                    </div>
                  );
                })}

              </div>

              {/* RESUMEN */}
              <div className="cart-summary-mobile-caja">

                <div>
                  <span>
                    Subtotal
                  </span>

                  <strong>
                    ${formatMoney(subtotal)}
                  </strong>
                </div>

                <div>
                  <span>
                    Descuento
                  </span>

                  <input
                    type="number"
                    min="0"
                    max={subtotal}
                    value={discount}
                    onChange={event =>
                      setDiscount(
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="mobile-total">

                  <strong>
                    TOTAL
                  </strong>

                  <strong>
                    ${formatMoney(totalPrice)}
                  </strong>

                </div>

              </div>

              <button
                className="btn-checkout-mobile"
                onClick={() => {
                  setShowCart(false);
                  handleOpenPayment();
                }}
                disabled={isProcessing}
              >
                💰 COBRAR $
                {formatMoney(totalPrice)}
              </button>

              <button
                className="btn-clear-mobile"
                onClick={handleClearCart}
              >
                🗑️ Limpiar venta
              </button>

            </>

          )}

        </div>

      )}

      {/* VENTA RÁPIDA MOBILE */}
      {showQuickSaleModal && (
        <QuickSaleModal
          product={quickSaleProduct}
          setProduct={setQuickSaleProduct}
          onClose={() =>
            setShowQuickSaleModal(false)
          }
          onConfirm={handleAddQuickSale}
          isProcessing={isProcessing}
        />
      )}

      {/* PAGO */}
      {showPaymentModal && (

        <PaymentModal
          total={totalPrice}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          amountReceived={amountReceived}
          setAmountReceived={setAmountReceived}
          received={received}
          change={change}
          missingAmount={missingAmount}
          paymentComplete={paymentComplete}
          isProcessing={isProcessing}
          onClose={handleClosePayment}
          onConfirm={handleCheckout}
          formatMoney={formatMoney}

          // CLIENTE
          selectedClient={selectedClient}
          setSelectedClient={setSelectedClient}
          showClientForm={showClientForm}
          setShowClientForm={setShowClientForm}
          showClientSearch={showClientSearch}
          setShowClientSearch={setShowClientSearch}

        />

      )}

      {/* FACTURA */}
      {showReceipt && lastSale && (

        <ReceiptModal
          sale={lastSale}
          onClose={() =>
            setShowReceipt(false)
          }
        />

      )}

    </div>
  );
}

// =================================================================
// FACTURA
// =================================================================

function ReceiptModal({
  sale,
  onClose
}) {
  const formatMoney = value =>
    Number(value || 0).toLocaleString(
      'es-CO',
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }
    );
  // ============================================================
  // IMPRIMIR FACTURA EN POS
  // ============================================================

  const handlePrintTicket = async () => {

    try {

      const ESC = '\x1B';
      const GS = '\x1D';

      const center =
        ESC + 'a' + '\x01';

      const left =
        ESC + 'a' + '\x00';

      const boldOn =
        ESC + 'E' + '\x01';

      const boldOff =
        ESC + 'E' + '\x00';

      const initialize =
        ESC + '@';

      const cut =
        GS + 'V' + '\x00';

      const separator =
        '--------------------------------\n';

      let ticket = '';

      // ----------------------------------------------------------
      // INICIALIZAR
      // ----------------------------------------------------------

      ticket += initialize;

      // ----------------------------------------------------------
      // ENCABEZADO
      // ----------------------------------------------------------

      ticket += center;

      ticket += boldOn;
      ticket += 'WISSI AMOR\n';
      ticket += boldOff;
      ticket += 'NIT: 1094921875-2\n';
      ticket += boldOff;
      ticket += 'FACTURA DE VENTA\n';

      ticket += separator;

      // ----------------------------------------------------------
      // FACTURA
      // ----------------------------------------------------------

      ticket += left;

      ticket +=
        `Factura: ${sale.numero_factura || 'N/A'
        }\n`;

      ticket +=
        `Fecha: ${new Date(
          sale.fecha || Date.now()
        ).toLocaleString('es-CO')
        }\n`;

      ticket += separator;

      // ----------------------------------------------------------
      // CLIENTE
      // ----------------------------------------------------------

      if (sale.cliente) {

        const cliente =
          sale.cliente;

        const nombreCliente =
          `${cliente.nombre || ''} ${cliente.apellido || ''
            }`.trim();

        if (nombreCliente) {

          ticket +=
            `Cliente: ${nombreCliente}\n`;
        }

        if (cliente.tipo_documento &&
          cliente.numero_documento) {

          ticket +=
            `Documento: ${cliente.tipo_documento
            } ${cliente.numero_documento
            }\n`;
        }

        if (cliente.telefono) {

          ticket +=
            `Tel: ${cliente.telefono}\n`;
        }

        if (cliente.direccion) {

          ticket +=
            `Direccion: ${cliente.direccion
            }\n`;
        }

        ticket += separator;
      }

      // ----------------------------------------------------------
      // PRODUCTOS
      // ----------------------------------------------------------

      ticket += boldOn;
      ticket += 'PRODUCTOS\n';
      ticket += boldOff;

      const items =
        sale.items || [];

      items.forEach(item => {

        const name =
          String(
            item.name ||
            item.nombre ||
            'Producto'
          );

        const quantity =
          Number(
            item.cantidad || 0
          );

        const unitPrice =
          Number(
            item.precio_unitario ??
            item.price ??
            0
          );

        const itemSubtotal =
          Number(
            item.subtotal ??
            unitPrice * quantity
          );

        ticket +=
          `${name.substring(0, 32)}\n`;

        ticket +=
          `  ${quantity} x $${formatMoney(
            unitPrice
          )} = $${formatMoney(
            itemSubtotal
          )}\n`;
      });

      ticket += separator;

      // ----------------------------------------------------------
      // TOTALES
      // ----------------------------------------------------------

      const subtotal =
        Number(
          sale.subtotal ??
          sale.total ??
          0
        );

      const discount =
        Number(
          sale.descuento || 0
        );

      const total =
        Number(
          sale.total || 0
        );

      ticket +=
        `Subtotal: $${formatMoney(
          subtotal
        )}\n`;

      ticket +=
        `Descuento: $${formatMoney(
          discount
        )}\n`;

      ticket += boldOn;

      ticket +=
        `TOTAL: $${formatMoney(
          total
        )}\n`;

      ticket += boldOff;

      ticket += separator;

      // ----------------------------------------------------------
      // FORMA DE PAGO
      // ----------------------------------------------------------

      ticket +=
        `Forma de pago: ${sale.metodo_pago ||
        'No registrada'
        }\n`;

      // ----------------------------------------------------------
      // EFECTIVO
      // ----------------------------------------------------------

      if (
        sale.metodo_pago ===
        'efectivo'
      ) {

        ticket +=
          `Recibido: $${formatMoney(
            sale.monto_recibido
          )}\n`;

        ticket +=
          `Cambio: $${formatMoney(
            sale.cambio
          )}\n`;
      }

      ticket += '\n';

      // ----------------------------------------------------------
      // PIE
      // ----------------------------------------------------------

      ticket += center;

      ticket +=
        'NO RESPONSABLE DEL IVA\n';
      ticket +=
        'NO SE DISCRIMINA IVA\n';
      ticket +=
        'Gracias por su compra\n';

      ticket +=
        'WISSI AMOR\n';

      ticket +=
        '\n\n\n';

      // ----------------------------------------------------------
      // CORTE
      // ----------------------------------------------------------

      ticket += cut;

      await QZTrayService.imprimir(
        ticket
      );

      alert(
        '✅ Factura enviada a la impresora POS.'
      );

    } catch (error) {

      console.error(
        'Error imprimiendo factura:',
        error
      );

      alert(
        `❌ No fue posible imprimir la factura.\n\n${error?.message ||
        'Verifique que QZ Tray esté abierto y que la impresora POS esté disponible.'
        }`
      );
    }
  };



  // =================================================================
  // MODAL BUSCAR CLIENTE
  // =================================================================

  function ClientSearchModal({
    onClose,
    onSelect
  }) {

    const [search, setSearch] = useState('');
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(false);

    const searchClients = async () => {

      const value = search.trim();

      if (!value) {
        setClients([]);
        return;
      }

      try {

        setLoading(true);

        // Si todavía no tienes una función de clientes
        // en SupabaseService, simplemente no se realiza
        // ninguna consulta.

        if (
          typeof SupabaseService.buscarClientes !==
          'function'
        ) {
          setClients([]);
          return;
        }

        const result =
          await SupabaseService.buscarClientes(
            value
          );

        setClients(
          Array.isArray(result)
            ? result
            : []
        );

      } catch (error) {

        console.error(
          'Error buscando clientes:',
          error
        );

        setClients([]);

      } finally {

        setLoading(false);

      }
    };

    return (
      <div className="client-modal-overlay">

        <div className="client-modal">

          <div className="client-modal-header">

            <h2>
              🔎 Buscar cliente
            </h2>

            <button
              type="button"
              onClick={onClose}
            >
              ✕
            </button>

          </div>

          <div className="client-search-form">

            <input
              type="text"
              placeholder="Nombre o documento..."
              value={search}
              onChange={event =>
                setSearch(
                  event.target.value
                )
              }
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  searchClients();
                }
              }}
              autoFocus
            />

            <button
              type="button"
              onClick={searchClients}
              disabled={loading}
            >
              {loading
                ? 'Buscando...'
                : 'Buscar'}
            </button>

          </div>

          <div className="client-list">

            {clients.length === 0 ? (

              <div className="client-empty">

                {search
                  ? 'No se encontraron clientes.'
                  : 'Ingrese un nombre o documento para buscar.'}

              </div>

            ) : (

              clients.map(client => (

                <button
                  type="button"
                  className="client-list-item"
                  key={client.id}
                  onClick={() =>
                    onSelect(client)
                  }
                >

                  <strong>
                    {client.nombre}{' '}
                    {client.apellido || ''}
                  </strong>

                  <span>
                    {client.tipo_documento}{' '}
                    {client.numero_documento}
                  </span>

                </button>

              ))

            )}

          </div>

        </div>

      </div>
    );
  }

  // =================================================================
  // MODAL NUEVO CLIENTE
  // =================================================================

  function ClientFormModal({
    onClose,
    onCreated
  }) {

    const [form, setForm] = useState({
      tipo_documento: 'CC',
      numero_documento: '',
      nombre: '',
      apellido: '',
      telefono: '',
      correo: '',
      direccion: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = event => {

      const {
        name,
        value
      } = event.target;

      setForm(prev => ({
        ...prev,
        [name]: value
      }));

    };

    const handleSubmit = async event => {

      event.preventDefault();

      if (!form.numero_documento.trim()) {
        setError(
          'Ingrese el número de documento.'
        );
        return;
      }

      if (!form.nombre.trim()) {
        setError(
          'Ingrese el nombre del cliente.'
        );
        return;
      }

      try {

        setLoading(true);
        setError('');

        if (
          typeof SupabaseService.crearCliente !==
          'function'
        ) {

          setError(
            'La función crearCliente todavía no está disponible en SupabaseService.'
          );

          return;
        }

        const client =
          await SupabaseService.crearCliente(
            form
          );

        if (!client) {

          setError(
            'No fue posible crear el cliente.'
          );

          return;
        }

        onCreated(client);

      } catch (error) {

        console.error(
          'Error creando cliente:',
          error
        );

        setError(
          error?.message ||
          'No fue posible crear el cliente.'
        );

      } finally {

        setLoading(false);

      }

    };

    return (
      <div className="client-modal-overlay">

        <div className="client-modal">

          <div className="client-modal-header">

            <h2>
              ➕ Nuevo cliente
            </h2>

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
            >
              ✕
            </button>

          </div>

          {error && (

            <div className="client-form-error">
              {error}
            </div>

          )}

          <form
            onSubmit={handleSubmit}
            className="client-form"
          >

            <div className="client-form-row">

              <div className="client-field">

                <label>
                  Tipo documento
                </label>

                <select
                  name="tipo_documento"
                  value={
                    form.tipo_documento
                  }
                  onChange={handleChange}
                  disabled={loading}
                >

                  <option value="CC">
                    Cédula de ciudadanía
                  </option>

                  <option value="CE">
                    Cédula de extranjería
                  </option>

                  <option value="NIT">
                    NIT
                  </option>

                  <option value="TI">
                    Tarjeta de identidad
                  </option>

                  <option value="PAS">
                    Pasaporte
                  </option>

                </select>

              </div>

              <div className="client-field">

                <label>
                  Número de documento *
                </label>

                <input
                  type="text"
                  name="numero_documento"
                  value={
                    form.numero_documento
                  }
                  onChange={handleChange}
                  disabled={loading}
                />

              </div>

            </div>

            <div className="client-form-row">

              <div className="client-field">

                <label>
                  Nombre *
                </label>

                <input
                  type="text"
                  name="nombre"
                  value={form.nombre}
                  onChange={handleChange}
                  disabled={loading}
                />

              </div>

              <div className="client-field">

                <label>
                  Apellido
                </label>

                <input
                  type="text"
                  name="apellido"
                  value={form.apellido}
                  onChange={handleChange}
                  disabled={loading}
                />

              </div>

            </div>

            <div className="client-form-row">

              <div className="client-field">

                <label>
                  Teléfono
                </label>

                <input
                  type="text"
                  name="telefono"
                  value={form.telefono}
                  onChange={handleChange}
                  disabled={loading}
                />

              </div>

              <div className="client-field">

                <label>
                  Correo
                </label>

                <input
                  type="email"
                  name="correo"
                  value={form.correo}
                  onChange={handleChange}
                  disabled={loading}
                />

              </div>

            </div>

            <div className="client-field">

              <label>
                Dirección
              </label>

              <input
                type="text"
                name="direccion"
                value={form.direccion}
                onChange={handleChange}
                disabled={loading}
              />

            </div>

            <div className="client-form-actions">

              <button
                type="button"
                onClick={onClose}
                disabled={loading}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={loading}
              >
                {loading
                  ? 'Guardando...'
                  : 'Guardar cliente'}
              </button>

            </div>

          </form>

        </div>

      </div>
    );
  }
  // ============================================================
  // DESCARGAR PDF
  // ============================================================
  const handleDownloadPDF =
    async () => {
      try {
        const { jsPDF } =
          await import('jspdf');

        const doc = new jsPDF();

        let yPos = 20;

        // ------------------------------------------------------
        // ENCABEZADO
        // ------------------------------------------------------
        doc.setFontSize(16);

        doc.text(
          'FACTURA DE VENTA',
          105,
          yPos,
          {
            align: 'center'
          }
        );

        yPos += 15;

        doc.setFontSize(10);

        doc.text(
          `Nº Factura: ${sale.numero_factura ||
          'N/A'
          }`,
          20,
          yPos
        );

        yPos += 7;

        doc.text(
          `Fecha: ${new Date(
            sale.fecha ||
            Date.now()
          ).toLocaleString(
            'es-CO'
          )
          }`,
          20,
          yPos
        );

        yPos += 10;

        // ------------------------------------------------------
        // DATOS DEL CLIENTE
        // ------------------------------------------------------

        if (sale.cliente) {

          const cliente = sale.cliente;

          const nombreCliente =
            `${cliente.nombre || ''} ${cliente.apellido || ''
              }`.trim();

          doc.setFontSize(10);

          doc.setFont(undefined, 'bold');

          doc.text(
            'DATOS DEL CLIENTE',
            20,
            yPos
          );

          doc.setFont(undefined, 'normal');

          yPos += 7;

          if (nombreCliente) {

            doc.text(
              `Nombre: ${nombreCliente}`,
              20,
              yPos
            );

            yPos += 6;
          }

          if (cliente.tipo_documento) {

            doc.text(
              `Tipo documento: ${cliente.tipo_documento
              }`,
              20,
              yPos
            );

            yPos += 6;
          }

          if (cliente.numero_documento) {

            doc.text(
              `Número documento: ${cliente.numero_documento
              }`,
              20,
              yPos
            );

            yPos += 6;
          }

          yPos += 5;

          doc.line(
            20,
            yPos,
            200,
            yPos
          );

          yPos += 8;
        }

        // ------------------------------------------------------
        // TABLA
        // ------------------------------------------------------

        doc.setFontSize(9);

        doc.text(
          'Producto',
          20,
          yPos
        );

        doc.text(
          'Cant.',
          115,
          yPos
        );

        doc.text(
          'P.Unit.',
          140,
          yPos
        );

        doc.text(
          'Subtotal',
          175,
          yPos
        );

        yPos += 5;

        doc.line(
          20,
          yPos,
          200,
          yPos
        );

        yPos += 7;

        const items =
          sale.items || [];

        items.forEach(item => {
          if (yPos > 270) {
            doc.addPage();
            yPos = 20;
          }

          const name =
            String(
              item.name ||
              item.nombre ||
              'Producto'
            );

          const quantity =
            Number(
              item.cantidad || 0
            );

          const unitPrice =
            Number(
              item.precio_unitario ??
              item.price ??
              0
            );

          const itemSubtotal =
            Number(
              item.subtotal ??
              unitPrice * quantity
            );

          doc.text(
            name.substring(0, 35),
            20,
            yPos
          );

          doc.text(
            String(quantity),
            115,
            yPos
          );

          doc.text(
            `$${formatMoney(
              unitPrice
            )}`,
            140,
            yPos
          );

          doc.text(
            `$${formatMoney(
              itemSubtotal
            )}`,
            175,
            yPos
          );

          yPos += 7;
        });

        // ------------------------------------------------------
        // TOTALES
        // ------------------------------------------------------
        yPos += 5;

        doc.line(
          20,
          yPos,
          200,
          yPos
        );

        yPos += 10;

        const subtotal =
          Number(
            sale.subtotal ??
            sale.total ??
            0
          );

        const discount =
          Number(
            sale.descuento || 0
          );

        const total =
          Number(
            sale.total || 0
          );

        doc.setFontSize(10);

        doc.text(
          `Subtotal: $${formatMoney(
            subtotal
          )}`,
          130,
          yPos
        );

        yPos += 7;

        doc.text(
          `Descuento: $${formatMoney(
            discount
          )}`,
          130,
          yPos
        );

        yPos += 8;

        doc.setFontSize(13);

        doc.setFont(undefined, 'bold');

        doc.text(
          `TOTAL: $${formatMoney(
            total
          )}`,
          130,
          yPos
        );

        yPos += 10;

        doc.setFont(undefined, 'normal');

        doc.setFontSize(10);

        // ------------------------------------------------------
        // FORMA DE PAGO
        // ------------------------------------------------------
        doc.text(
          `Forma de pago: ${sale.metodo_pago ||
          'No registrada'
          }`,
          20,
          yPos
        );

        // ------------------------------------------------------
        // EFECTIVO
        // ------------------------------------------------------
        if (
          sale.metodo_pago ===
          'efectivo'
        ) {
          yPos += 7;

          doc.text(
            `Recibido: $${formatMoney(
              sale.monto_recibido
            )}`,
            20,
            yPos
          );

          yPos += 7;

          doc.text(
            `Cambio: $${formatMoney(
              sale.cambio
            )}`,
            20,
            yPos
          );
        }

        // ------------------------------------------------------
        // GUARDAR
        // ------------------------------------------------------
        doc.save(
          `factura-${sale.numero_factura ||
          'venta'
          }.pdf`
        );

      } catch (error) {
        console.error(
          'Error descargando PDF:',
          error
        );

        alert(
          'No fue posible generar el PDF.'
        );
      }
    };

  // ============================================================
  // PANTALLA
  // ============================================================
  return (
    <div className="receipt-overlay">

      <div className="receipt-modal">

        <button
          className="receipt-close"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="receipt-success">

          <div>
            ✓
          </div>

          <h2>
            Venta registrada
          </h2>

          <p>
            La venta fue procesada correctamente.
          </p>

        </div>

        <div className="receipt-content">

          <p>
            <strong>
              Nº Factura:
            </strong>{' '}
            {sale.numero_factura ||
              'N/A'}
          </p>

          <p>
            <strong>
              Fecha:
            </strong>{' '}
            {new Date(
              sale.fecha ||
              Date.now()
            ).toLocaleString(
              'es-CO'
            )}
          </p>

          <p>
            <strong>
              Forma de pago:
            </strong>{' '}
            {sale.metodo_pago ||
              'No registrada'}
          </p>

          <table className="receipt-table">

            <thead>
              <tr>

                <th>
                  Producto
                </th>

                <th>
                  Cantidad
                </th>

                <th>
                  Precio
                </th>

                <th>
                  Subtotal
                </th>

              </tr>
            </thead>

            <tbody>

              {(sale.items || []).map(
                (item, index) => {

                  const unitPrice =
                    Number(
                      item.precio_unitario ??
                      item.price ??
                      0
                    );

                  const quantity =
                    Number(
                      item.cantidad || 0
                    );

                  const itemSubtotal =
                    Number(
                      item.subtotal ??
                      unitPrice *
                      quantity
                    );

                  return (
                    <tr key={index}>

                      <td>
                        {item.name ||
                          item.nombre ||
                          'Producto'}
                      </td>

                      <td>
                        {quantity}
                      </td>

                      <td>
                        $
                        {formatMoney(
                          unitPrice
                        )}
                      </td>

                      <td>
                        $
                        {formatMoney(
                          itemSubtotal
                        )}
                      </td>

                    </tr>
                  );
                }
              )}

            </tbody>

          </table>

          {/* TOTALES */}
          <div className="receipt-total">

            <div>
              Subtotal:

              <strong>
                $
                {formatMoney(
                  sale.subtotal
                )}
              </strong>
            </div>

            <div>
              Descuento:

              <strong>
                $
                {formatMoney(
                  sale.descuento
                )}
              </strong>
            </div>

            <div className="receipt-grand-total">

              TOTAL:

              <strong>
                $
                {formatMoney(
                  sale.total
                )}
              </strong>

            </div>

          </div>

          {/* PAGO EN EFECTIVO */}
          {sale.metodo_pago ===
            'efectivo' && (

              <div className="receipt-payment">

                <div>
                  Recibido:

                  <strong>
                    $
                    {formatMoney(
                      sale.monto_recibido
                    )}
                  </strong>
                </div>

                <div>
                  Cambio:

                  <strong>
                    $
                    {formatMoney(
                      sale.cambio
                    )}
                  </strong>
                </div>

              </div>

            )}

        </div>

        {/* BOTONES */}
        <div className="receipt-buttons">

          <button
            className="btn-download-pdf"
            onClick={handleDownloadPDF}
          >
            📄 Descargar factura PDF
          </button>

          <button
            type="button"
            className="btn-print-ticket"
            onClick={handlePrintTicket}
          >
            🖨️ Imprimir factura
          </button>

          <button
            className="btn-close-receipt"
            onClick={onClose}
          >
            Nueva venta
          </button>

        </div>

      </div>

    </div>
  );
}