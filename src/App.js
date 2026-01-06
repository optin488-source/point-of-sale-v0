// src/App.js
import React, { useState, useEffect } from 'react';
import Header from './components/Layout/Header';
import BarcodeScanner from './components/Scanner/BarcodeScanner';
import TabNavigation from './components/Navigation/TabNavigation';
import CartProduct from './components/Cart/CartProduct';
import PaymentBar from './components/Cart/PaymentBar';
import DatabaseProduct from './components/Database/DatabaseProduct';
import NewProductForm from './components/Database/NewProductForm';
import ProductSearch from './components/Database/ProductSearch';
import { useProducts } from './hooks/useProducts';
import { useCart } from './hooks/useCart';
import { useSales } from './hooks/useSales';
import { formatPrice } from './utils/formatters';
import { useAuth } from './hooks/useAuth';
import SalesDashboard from './components/Dashboard/SalesDashboard';
import ReceiptDisplay from './components/receipt/ReceiptDisplay';
import AuthPage from './components/authentification/AuthPage';
import useActionLogger from './hooks/useActionLogger';
import PriceTagGenerator from './components/label/label';

import './App.css';

const App = () => {
  // Authentication hook - this handles all auth state
  const { user, login, logout, loading: authLoading } = useAuth();
  const actionLogger = useActionLogger(user);

  // Show loading screen while checking authentication
  if (authLoading) {
    actionLogger?.logInfo('auth_loading', { message: 'Checking authentication status' });
    return (
      <div className="loading-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>:) </p>
        </div>
      </div>
    );
  }

  // Show authentication page if user is not logged in
  if (!user) {
    // Log login attempts
    return <AuthPage onLogin={async (...args) => {
      actionLogger?.logUser('login_attempt', { args });
      await login(...args);
      actionLogger?.logUser('login_success', { username: args[0]?.username });
    }} />;
  }

  // Log successful login
  actionLogger?.logUser('login_success', { username: user.username, role: user.role });

  // Main application component for authenticated users
  return <AuthenticatedApp user={user} onLogout={async () => {
    actionLogger?.logUser('logout', { username: user.username });
    await logout();
  }} actionLogger={actionLogger} />;
};

// Separate component for the main app functionality
const AuthenticatedApp = ({ user, onLogout, actionLogger }) => {
  const [barcode, setBarcode] = useState('');
  const [activeTab, setActiveTab] = useState('recent');
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quickSearch, setQuickSearch] = useState('');
  const [etiquetteSearch, setEtiquetteSearch] = useState('');
  const [etiquetteProduct, setEtiquetteProduct] = useState(null);
  
  const { 
    localProducts, 
    setLocalProducts,
    loading: productsLoading, 
    error: productsError, 
    handleScan,
    addProduct,
    updatePrice,
    updateTva,
    calculateTVA,
    getTaxTypeFromRate
  } = useProducts();
  
  const {
    scannedProducts,
    setScannedProducts,
    cartQuantities,
    addToCart,
    updateQuantity,
    calculateTotal,
    calculateTax,
    calculateTaxFromHT,
    calculateTaxBreakdown,
    getCartSummary,
    calculateHTFromTTC,
    clearCart
  } = useCart();

  const {
    loading: saleLoading,
    error: saleError,
    createSale
  } = useSales();

  // Set initial tab based on user role
  useEffect(() => {
    // Set appropriate default tab based on user role
    if (user.role === 'guest') {
      setActiveTab('recent'); // Guests can only access cart
    } else if (user.role === 'user') {
      setActiveTab('recent'); // Users default to cart but can access database
    } else if (user.role === 'admin') {
      setActiveTab('recent'); // Admins default to cart but can access everything
    }
  }, [user.role]);

  // Log tab changes
  useEffect(() => {
    actionLogger?.logInfo('tab_change', { activeTab });
  }, [activeTab, actionLogger]);

  // Handler for key events at the application level
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Global keyboard shortcuts
      if (e.ctrlKey && e.key === 'b') {
        // Ctrl+B to focus barcode scanner
        document.getElementById('barcode-input')?.focus();
        e.preventDefault();
        actionLogger?.logInfo('focus_barcode_scanner', {});
      }
      else if (e.ctrlKey && e.key === 'c') {
        // Ctrl+C to clear cart
        if (scannedProducts.length > 0) {
          if (window.confirm('Are you sure you want to clear the cart?')) {
            clearCart();
          }
          e.preventDefault();
          actionLogger?.logWarning('clear_cart', { reason: 'keyboard_shortcut', cart: scannedProducts });
        }
      }
      else if (e.key === 'Escape' && editingProduct) {
        // Escape to cancel editing
        setEditingProduct(null);
        e.preventDefault();
        actionLogger?.logInfo('cancel_editing_product', { product: editingProduct });
      }
      else if (e.ctrlKey && e.key === 'l') {
        // Ctrl+L to logout
        if (window.confirm('Are you sure you want to logout?')) {
          onLogout();
          actionLogger?.logUser('logout_shortcut', { username: user.username });
        }
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [clearCart, scannedProducts.length, editingProduct, onLogout, actionLogger, user.username]);

  const handleScanSubmit = async () => {
    actionLogger?.logInfo('barcode_scan_attempt', { barcode });
    const product = await handleScan(barcode);
    if (product) {
      addToCart(product);
      actionLogger?.logSuccess('barcode_scan_success', { barcode, product });
      setBarcode('');
    } else {
      actionLogger?.logWarning('barcode_scan_failed', { barcode });
    }
  };

  const handlePayment = async (paymentDetails) => {
    const cartSummary = getCartSummary();
    const taxBreakdown = calculateTaxBreakdown();

    const saleData = {
      products: scannedProducts.map(product => ({
        barcode: product.barcode,
        quantity: cartQuantities[product.barcode] || 1,
        priceHT: product.priceHT,
        price: product.price,
        taxRate: product.taxRate,
        taxAmount: product.taxAmount * (cartQuantities[product.barcode] || 1),
        taxType: product.taxType
      })),
      subtotal: cartSummary.total,
      totalTax: cartSummary.totalTax,
      total: cartSummary.total,
      taxBreakdown: taxBreakdown,
      paymentMethod: paymentDetails.type,
      cashReceived: paymentDetails.cashReceived,
      change: paymentDetails.change,
      timestamp: new Date().toISOString(),
      userId: user.username
    };

    actionLogger?.logInfo('payment_attempt', { saleData, paymentDetails });

    const result = await createSale(saleData);
    if (result) {
      actionLogger?.logSuccess('payment_success', { saleData, paymentDetails });
      clearCart();
    } else {
      actionLogger?.logError('payment_failed', { saleData, paymentDetails });
    }
  };

  // Log cart changes
  useEffect(() => {
    actionLogger?.logInfo('cart_update', {
      scannedProducts,
      cartQuantities,
      total: getCartSummary().total,
      totalTax: getCartSummary().totalTax
    });
  }, [scannedProducts, cartQuantities, actionLogger, getCartSummary]);

  const handleAddProduct = async (newProduct) => {
    if (user.role === 'guest') {
      actionLogger?.logWarning('add_product_denied', { user, newProduct });
      alert('You do not have permission to add products');
      return;
    }
    actionLogger?.logInfo('add_product_attempt', { user, newProduct });
    const result = await addProduct(newProduct);
    if (result) {
      actionLogger?.logSuccess('add_product_success', { user, newProduct });
      setSearchQuery('');
    } else {
      actionLogger?.logError('add_product_failed', { user, newProduct });
    }
  };

  const savePrice = async () => {
    if (!editingProduct) return;
    if (user.role === 'guest') {
      actionLogger?.logWarning('edit_price_denied', { user, editingProduct });
      alert('You do not have permission to edit prices');
      return;
    }
    const price = parseFloat(editingProduct.newPrice);
    const taxRate = parseFloat(editingProduct.newTvaRate);
    if (isNaN(price) || price <= 0) {
      actionLogger?.logWarning('edit_price_invalid', { editingProduct });
      alert('Please enter a valid price');
      return;
    }
    if (isNaN(taxRate) || taxRate < 0 || taxRate > 100) {
      actionLogger?.logWarning('edit_tva_invalid', { editingProduct });
      alert('Please enter a valid TVA rate (0-100%)');
      return;
    }
    actionLogger?.logInfo('edit_price_attempt', { editingProduct, price, taxRate });
    const result = await updatePrice(editingProduct.barcode, price, taxRate);
    if (result) {
      actionLogger?.logSuccess('edit_price_success', { barcode: editingProduct.barcode, price, taxRate });
      setLocalProducts(prevProducts => 
        prevProducts.map(p => 
          p.barcode === editingProduct.barcode 
            ? {...p, price, taxRate}
            : p
        )
      );
      setSelectedProduct(prev =>
        prev && prev.barcode === editingProduct.barcode
          ? { ...prev, price, taxRate }
          : prev
      );
      // Update scannedProducts in-place (no clear/add)
      if (typeof setScannedProducts === 'function') {
        setScannedProducts(prev =>
          prev.map(p =>
            p.barcode === editingProduct.barcode
              ? { ...p, price, taxRate }
              : p
          )
        );
      }
      setEditingProduct(null);
    } else {
      actionLogger?.logError('edit_price_failed', { editingProduct, price, taxRate });
    }
  };

  const saveTva = async () => {
    if (!editingProduct) return;
    if (user.role === 'guest') {
      actionLogger?.logWarning('edit_tva_denied', { user, editingProduct });
      alert('You do not have permission to edit TVA rates');
      return;
    }
    const tvaRate = parseFloat(editingProduct.newTvaRate);
    if (isNaN(tvaRate) || tvaRate < 0 || tvaRate > 100) {
      actionLogger?.logWarning('edit_tva_invalid', { editingProduct });
      alert('Please enter a valid TVA rate (0-100%)');
      return;
    }
    const price = parseFloat(editingProduct.newPrice);
    actionLogger?.logInfo('edit_tva_attempt', { editingProduct, price, tvaRate });
    const result = await updatePrice(editingProduct.barcode, price, tvaRate);
    if (result) {
      actionLogger?.logSuccess('edit_tva_success', { barcode: editingProduct.barcode, price, tvaRate });
      setLocalProducts(prevProducts => 
        prevProducts.map(p => 
          p.barcode === editingProduct.barcode 
            ? {...p, price, taxRate: tvaRate}
            : p
        )
      );
      // Update selectedProduct if it matches
      setSelectedProduct(prev =>
        prev && prev.barcode === editingProduct.barcode
          ? { ...prev, price, taxRate: tvaRate }
          : prev
      );
      setEditingProduct(null);
    } else {
      actionLogger?.logError('edit_tva_failed', { editingProduct, price, tvaRate });
    }
  };

  const startEditing = (product, field = 'price') => {
    if (user.role === 'guest') {
      actionLogger?.logWarning('edit_product_denied', { user, product });
      alert('You do not have permission to edit products');
      return;
    }
    if (editingProduct) {
      setEditingProduct(null);
    }
    actionLogger?.logInfo('start_editing_product', { product, field });
    setEditingProduct({
      ...product,
      newPrice: product.price || '',
      newTvaRate: product.taxRate || 5.5,
      editingField: field
    });
  };

  // Role-based component rendering
  const canAccessDatabase = user.role === 'user' || user.role === 'admin';
  const canAccessSales = user.role === 'admin';

  // Compute filteredProducts only if localProducts is loaded
  const filteredProducts = localProducts
    ? localProducts.filter(product => 
        (product.product_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (product.brands?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (product.barcode || '').includes(searchQuery)
      )
    : null;

  // Quick search for compact DatabaseProduct in Cart tab
  const quickFilteredProducts = localProducts
    ? localProducts.filter(product =>
        (product.product_name?.toLowerCase() || '').includes(quickSearch.toLowerCase()) ||
        (product.barcode || '').includes(quickSearch)
      )
    : [];

  // Quick search for Etiquettes tab
  const etiquetteFilteredProducts = localProducts
    ? localProducts.filter(product =>
        (product.product_name?.toLowerCase() || '').includes(etiquetteSearch.toLowerCase()) ||
        (product.barcode || '').includes(etiquetteSearch)
      )
    : [];

  return (
    <div className="container">
      {/* Header with user info and logout */}
      <header className="app-header">
        <div className="header-left">
          <h1>POS System</h1>
          <div className="user-info">
            <span className="welcome-text">Welcome, {user.username}</span>
            <span className={`role-badge role-${user.role}`}>
              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </span>
          </div>
        </div>
        <div className="header-right">
          <button className="logout-button" onClick={onLogout} title="Ctrl+L">
            Logout
          </button>
        </div>
      </header>
      
      {/* Barcode Scanner - Available to all authenticated users */}
      <BarcodeScanner
        barcode={barcode}
        setBarcode={setBarcode}
        loading={productsLoading}
        handleScan={handleScanSubmit}
      />

      {/* Error Messages */}
      {productsError && <div className="error-alert">{productsError}</div>}
      {saleError && <div className="error-alert">{saleError}</div>}

      {/* Tab Navigation with role-based access */}
      <TabNavigation
        activeTab={activeTab}
        setActiveTab={tab => {
          actionLogger?.logInfo('tab_navigation', { from: activeTab, to: tab });
          setActiveTab(tab);
        }}
        role={user.role}
        user={user}
        tabs={['recent', 'database', 'sales', 'Receipt', 'etiquettes']}
      />

      {/* Tab Content */}
      <div className="tab-content">
        {/* Cart Tab - Available to all roles */}
        {activeTab === 'recent' && (
          <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
            <div style={{ flex: 2 }}>
              <div className="products-grid">
                {scannedProducts.length === 0 ? (
                  <div className="empty-state">
                    <p className="no-data">Cart is empty</p>
                    <p className="helper-text">Scan a barcode or search for products to add items</p>
                  </div>
                ) : (
                  scannedProducts.map((product, index) => (
                    <CartProduct
                      key={`${product.barcode}-${index}`}
                      product={product}
                      editingProduct={editingProduct}
                      quantity={cartQuantities[product.barcode] || 1}
                      onQuantityChange={updateQuantity}
                      onStartEditing={startEditing}
                      onSavePrice={savePrice}
                      onSaveTva={saveTva}
                      onEditingChange={(value) => setEditingProduct({
                        ...editingProduct,
                        newPrice: value
                      })}
                      onAddToCart={addToCart}
                      userRole={user.role}
                      calculateTVA={(price, rate) => product.taxAmount}
                      getTaxTypeFromRate={() => product.taxType}
                      onTvaChange={value => setEditingProduct(editingProduct
                        ? { ...editingProduct, newTvaRate: value }
                        : null
                      )}
                    />
                  ))
                )}
              </div>
              {scannedProducts.length > 0 && (
                <PaymentBar
                  total={getCartSummary().total}
                  tax={getCartSummary().totalTax}
                  taxBreakdown={Object.fromEntries(
                    Object.entries(calculateTaxBreakdown()).map(([type, info]) => [info.rate, info.amount])
                  )}
                  summary={getCartSummary()}
                  onPayment={handlePayment}
                  loading={saleLoading}
                />
              )}
            </div>
            {/* Compact DatabaseProduct for quick lookup */}
            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ marginBottom: 8 }}>
                <input
                  type="text"
                  value={quickSearch}
                  onChange={e => setQuickSearch(e.target.value)}
                  placeholder="Quick product search..."
                  style={{ width: '100%', padding: '6px', fontSize: '1em' }}
                />
                {quickSearch && quickFilteredProducts.length > 0 && (
                  <div style={{ background: '#fff', border: '1px solid #ccc', maxHeight: 120, overflowY: 'auto', marginTop: 2 }}>
                    {quickFilteredProducts.slice(0, 5).map(product => (
                      <div
                        key={product.barcode}
                        style={{ padding: '4px 8px', cursor: 'pointer' }}
                        onClick={() => { setSelectedProduct(product); setQuickSearch(''); }}
                      >
                        {product.product_name} <span style={{ color: '#888' }}>({product.barcode})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {selectedProduct && (
                <DatabaseProduct
                  product={selectedProduct}
                  editingProduct={editingProduct}
                  onStartEditing={startEditing}
                  onSavePrice={savePrice}
                  onSaveTva={saveTva}
                  onEditingChange={(value) => setEditingProduct({
                    ...editingProduct,
                    newPrice: value
                  })}
                  onAddToCart={addToCart}
                  userRole={user.role}
                  calculateTVA={(price, rate) => selectedProduct.taxAmount}
                  getTaxTypeFromRate={() => selectedProduct.taxType}
                  onTvaChange={value => setEditingProduct(editingProduct
                    ? { ...editingProduct, newTvaRate: value }
                    : null
                  )}
                  compact={true}
                />
              )}
            </div>
          </div>
        )}

        {/* Database Tab - Available to user and admin roles */}
        {activeTab === 'database' && canAccessDatabase && (
          <div className="database-container">
            <div className="database-header">
              <ProductSearch
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />
              <NewProductForm onAddProduct={handleAddProduct} />
            </div>
            <div className="products-grid">
              {filteredProducts === null ? (
                <div className="empty-state">
                  <p className="no-data">Loading products...</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <p className="no-data">No products found</p>
                  {searchQuery && (
                    <p className="helper-text">Try adjusting your search terms</p>
                  )}
                </div>
              ) : (
                filteredProducts.map((product) => (
                  <DatabaseProduct
                    key={product.barcode}
                    product={product}
                    editingProduct={editingProduct}
                    onStartEditing={startEditing}
                    onSavePrice={savePrice}
                    onSaveTva={saveTva}
                    onEditingChange={(value) => setEditingProduct({
                      ...editingProduct,
                      newPrice: value
                    })}
                    onAddToCart={addToCart}
                    userRole={user.role}
                    calculateTVA={(price, rate) => product.taxAmount}
                    getTaxTypeFromRate={() => product.taxType}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* Sales Tab - Available to admin role only */}
        {activeTab === 'sales' && canAccessSales && (
          <div className="sales-container">
            <SalesDashboard />
            <ReceiptDisplay />
          </div>
        )}

        {/* Receipt Tab - Available to admin role only */}
        {activeTab === 'Receipt' && canAccessSales && (
          <div className="sales-container">
            <ReceiptDisplay />
          </div>
        )}

        {/* Etiquettes Tab - Available to all roles */}
        {activeTab === 'etiquettes' && (
          <div className="etiquettes-container" style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ marginBottom: 8 }}>
                <input
                  type="text"
                  value={etiquetteSearch}
                  onChange={e => setEtiquetteSearch(e.target.value)}
                  placeholder="Quick product search..."
                  style={{ width: '100%', padding: '6px', fontSize: '1em' }}
                />
                {etiquetteSearch && etiquetteFilteredProducts.length > 0 && (
                  <div style={{ background: '#fff', border: '1px solid #ccc', maxHeight: 120, overflowY: 'auto', marginTop: 2 }}>
                    {etiquetteFilteredProducts.slice(0, 5).map(product => (
                      <div
                        key={product.barcode}
                        style={{ padding: '4px 8px', cursor: 'pointer' }}
                        onClick={() => { setEtiquetteProduct(product); setEtiquetteSearch(''); }}
                      >
                        {product.product_name} <span style={{ color: '#888' }}>({product.barcode})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {etiquetteProduct && (
                <DatabaseProduct
                  product={etiquetteProduct}
                  compact={true}
                />
              )}
            </div>
            <div style={{ flex: 2 }}>
              <PriceTagGenerator product={etiquetteProduct} />
            </div>
          </div>
        )}

        {/* Access Denied Message */}
        {((activeTab === 'database' && !canAccessDatabase) || 
          (activeTab === 'sales' && !canAccessSales)) && (
          <div className="access-denied">
            <h2>Access Denied</h2>
            <p>You don't have permission to access this section.</p>
            <p>Current role: <strong>{user.role}</strong></p>
            {actionLogger?.logWarning('access_denied', { user, activeTab })}
          </div>
        )}
        {((activeTab === 'Receipt' && !canAccessDatabase) || 
          (activeTab === 'Receipt' && !canAccessSales)) && (
          <div className="access-denied">
            <h2>Access Denied</h2>
            <p>You don't have permission to access this section.</p>
            <p>Current role: <strong>{user.role}</strong></p>
            {actionLogger?.logWarning('access_denied', { user, activeTab })}
          </div>
        )}
        
      </div>
    </div>
  );
};

export default App;