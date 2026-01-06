// src/components/Layout/Header.js
import React from 'react';

const Header = () => (
  <h1>Grocery Store Management</h1>
);

export default Header;

// src/components/Scanner/BarcodeScanner.js
import React from 'react';
import { Scan, Loader } from 'lucide-react';

const BarcodeScanner = ({ barcode, setBarcode, loading, handleScan }) => {
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleScan();
    }
  };

  return (
    <div className="scan-section">
      <div className="input-group">
        <input
          type="text"
          value={barcode}
          onChange={(e) => setBarcode(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter barcode..."
          disabled={loading}
          className="barcode-input"
        />
        <button
          onClick={handleScan}
          disabled={loading}
          className="scan-button"
        >
          {loading ? (
            <Loader className="icon spinning" />
          ) : (
            <Scan className="icon" />
          )}
          Scan
        </button>
      </div>
    </div>
  );
};

export default BarcodeScanner;

// src/components/Navigation/TabNavigation.js
import React from 'react';
import { History, Database } from 'lucide-react';

const TabNavigation = ({ activeTab, setActiveTab }) => (
  <div className="tabs">
    <button
      className={`tab ${activeTab === 'recent' ? 'active' : ''}`}
      onClick={() => setActiveTab('recent')}
    >
      <History className="icon" />
      Cart
    </button>
    <button
      className={`tab ${activeTab === 'database' ? 'active' : ''}`}
      onClick={() => setActiveTab('database')}
    >
      <Database className="icon" />
      Database
    </button>
  </div>
);

export default TabNavigation;

// src/components/Cart/CartProduct.js
import React from 'react';
import { Plus, Minus } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

const CartProduct = ({ product, quantity, onQuantityChange }) => (
  <div className="product-card">
    <div className="product-card-header">
      <h3 className="product-title">{product.product_name}</h3>
      <div className="product-badges">
        <span className="badge price">{formatPrice(product.price)}</span>
      </div>
    </div>
    <div className="product-content">
      <p><strong>Brand:</strong> {product.brands}</p>
      <div className="quantity-controls">
        <button 
          onClick={() => onQuantityChange(product.barcode, -1)}
          className="quantity-button"
        >
          <Minus size={16} />
        </button>
        <span className="quantity-display">{quantity}</span>
        <button 
          onClick={() => onQuantityChange(product.barcode, 1)}
          className="quantity-button"
        >
          <Plus size={16} />
        </button>
        <span className="subtotal">
          Subtotal: {formatPrice(quantity * product.price)}
        </span>
      </div>
    </div>
  </div>
);

export default CartProduct;

// src/components/Database/DatabaseProduct.js
import React from 'react';
import { Edit2, Save } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

const DatabaseProduct = ({ 
  product, 
  editingProduct, 
  onStartEditing, 
  onSavePrice, 
  onEditingChange 
}) => (
  <div className="product-card">
    <div className="product-card-header">
      <h3 className="product-title">{product.product_name}</h3>
      <div className="product-badges">
        {editingProduct?.barcode === product.barcode ? (
          <div className="price-edit-group">
            <input
              type="number"
              step="0.01"
              value={editingProduct.newPrice}
              onChange={(e) => onEditingChange(e.target.value)}
              className="price-input"
            />
            <button onClick={onSavePrice} className="save-button">
              <Save className="icon" size={16} />
            </button>
          </div>
        ) : (
          <div className="price-display">
            <span className="badge price">{formatPrice(product.price)}</span>
            <button 
              onClick={() => onStartEditing(product)}
              className="edit-button"
            >
              <Edit2 className="icon" size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
    <div className="product-content">
      <p><strong>Brand:</strong> {product.brands}</p>
      <p><strong>Barcode:</strong> {product.barcode}</p>
      {product.nutriscore_grade && (
        <p><strong>Nutri-Score:</strong> {product.nutriscore_grade.toUpperCase()}</p>
      )}
      <p className="timestamp">
        Last updated: {new Date(product.last_updated).toLocaleDateString()}
      </p>
    </div>
  </div>
);

export default DatabaseProduct;

// src/utils/formatters.js
export const formatPrice = (price) => {
  return `$${Number(price).toFixed(2)}`;
};

// src/hooks/useProducts.js
import { useState, useEffect } from 'react';

export const useProducts = () => {
  const [localProducts, setLocalProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchLocalProducts = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/local-products');
      const data = await response.json();
      if (data.status === 'success') {
        setLocalProducts(data.products);
      }
    } catch (err) {
      console.error('Error fetching local products:', err);
    }
  };

  useEffect(() => {
    fetchLocalProducts();
  }, []);

  const handleScan = async (barcode) => {
    if (!barcode.trim()) {
      setError('Please enter a barcode');
      return null;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`http://localhost:3001/api/product/${barcode}`);
      const data = await response.json();

      if (data.status === 'success') {
        await fetchLocalProducts();
        return data.product;
      } else {
        setError(data.message || 'Failed to fetch product');
        return null;
      }
    } catch (err) {
      setError('Error connecting to server');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    localProducts,
    loading,
    error,
    handleScan,
    fetchLocalProducts
  };
};

// src/hooks/useCart.js
import { useState } from 'react';

export const useCart = () => {
  const [scannedProducts, setScannedProducts] = useState([]);
  const [cartQuantities, setCartQuantities] = useState({});

  const addToCart = (product) => {
    const existingProduct = scannedProducts.find(p => p.barcode === product.barcode);
    
    if (existingProduct) {
      setCartQuantities(prev => ({
        ...prev,
        [product.barcode]: (prev[product.barcode] || 1) + 1
      }));
    } else {
      setScannedProducts(prev => [product, ...prev]);
      setCartQuantities(prev => ({
        ...prev,
        [product.barcode]: 1
      }));
    }
  };

  const updateQuantity = (barcode, delta) => {
    setCartQuantities(prev => {
      const newQuantity = Math.max(0, (prev[barcode] || 1) + delta);
      if (newQuantity === 0) {
        setScannedProducts(prev => prev.filter(p => p.barcode !== barcode));
        const { [barcode]: removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [barcode]: newQuantity };
    });
  };

  const calculateTotal = () => {
    return scannedProducts.reduce((total, product) => {
      return total + (product.price * (cartQuantities[product.barcode] || 1));
    }, 0);
  };

  return {
    scannedProducts,
    cartQuantities,
    addToCart,
    updateQuantity,
    calculateTotal
  };
};

// src/App.js
import React, { useState } from 'react';
import Header from './components/Layout/Header';
import BarcodeScanner from './components/Scanner/BarcodeScanner';
import TabNavigation from './components/Navigation/TabNavigation';
import CartProduct from './components/Cart/CartProduct';
import DatabaseProduct from './components/Database/DatabaseProduct';
import { useProducts } from './hooks/useProducts';
import { useCart } from './hooks/useCart';
import { formatPrice } from './utils/formatters';
import './App.css';

const App = () => {
  const [barcode, setBarcode] = useState('');
  const [activeTab, setActiveTab] = useState('recent');
  const [editingProduct, setEditingProduct] = useState(null);
  
  const { 
    localProducts, 
    loading, 
    error, 
    handleScan 
  } = useProducts();

  const {
    scannedProducts,
    cartQuantities,
    addToCart,
    updateQuantity,
    calculateTotal
  } = useCart();

  const handleScanSubmit = async () => {
    const product = await handleScan(barcode);
    if (product) {
      addToCart(product);
      setBarcode('');
    }
  };

  const startEditing = (product) => {
    setEditingProduct({
      ...product,
      newPrice: product.price
    });
  };

  const savePrice = async () => {
    try {
      const updatedProducts = localProducts.map(p => 
        p.barcode === editingProduct.barcode 
          ? { ...p, price: Number(editingProduct.newPrice) }
          : p
      );
      setLocalProducts(updatedProducts);
      setEditingProduct(null);
    } catch (err) {
      console.error('Failed to update price');
    }
  };

  return (
    <div className="container">
      <Header />
      
      <BarcodeScanner
        barcode={barcode}
        setBarcode={setBarcode}
        loading={loading}
        handleScan={handleScanSubmit}
      />

      {error && <div className="error-alert">{error}</div>}

      <TabNavigation 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <div className="tab-content">
        {activeTab === 'recent' && (
          <>
            <div className="total-section">
              <h2>Cart Total: {formatPrice(calculateTotal())}</h2>
            </div>
            <div className="products-grid">
              {scannedProducts.length === 0 ? (
                <p className="no-data">Cart is empty</p>
              ) : (
                scannedProducts.map((product, index) => (
                  <CartProduct
                    key={`${product.barcode}-${index}`}
                    product={product}
                    quantity={cartQuantities[product.barcode] || 1}
                    onQuantityChange={updateQuantity}
                  />
                ))
              )}
            </div>
          </>
        )}

        {activeTab === 'database' && (
          <div className="products-grid">
            {localProducts.length === 0 ? (
              <p className="no-data">No products in database</p>
            ) : (
              localProducts.map((product) => (
                <DatabaseProduct
                  key={product.barcode}
                  product={product}
                  editingProduct={editingProduct}
                  onStartEditing={startEditing}
                  onSavePrice={savePrice}
                  onEditingChange={(value) => setEditingProduct({
                    ...editingProduct,
                    newPrice: value
                  })}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;