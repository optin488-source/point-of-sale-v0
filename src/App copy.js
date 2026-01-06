// client/src/App.js
import React, { useState, useEffect } from 'react';
import { Scan, History, Database, Loader, Edit2, Save, Plus, Minus } from 'lucide-react';
import './App.css';

const App = () => {
  const [barcode, setBarcode] = useState('');
  const [scannedProducts, setScannedProducts] = useState([]);
  const [localProducts, setLocalProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('recent');
  const [editingProduct, setEditingProduct] = useState(null);
  const [cartQuantities, setCartQuantities] = useState({});

  useEffect(() => {
    fetchLocalProducts();
  }, []);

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

  const handleScan = async () => {
    if (!barcode.trim()) {
      setError('Please enter a barcode');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`http://localhost:3001/api/product/${barcode}`);
      const data = await response.json();

      if (data.status === 'success') {
        // Check if product already exists in cart
        const existingProduct = scannedProducts.find(p => p.barcode === data.product.barcode);
        
        if (existingProduct) {
          // Increment quantity if product already in cart
          setCartQuantities(prev => ({
            ...prev,
            [data.product.barcode]: (prev[data.product.barcode] || 1) + 1
          }));
        } else {
          // Add new product to cart
          setScannedProducts(prev => [data.product, ...prev]);
          setCartQuantities(prev => ({
            ...prev,
            [data.product.barcode]: 1
          }));
        }
        
        setBarcode('');
        await fetchLocalProducts();
      } else {
        setError(data.message || 'Failed to fetch product');
      }
    } catch (err) {
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleScan();
    }
  };

  const formatPrice = (price) => {
    return `$${Number(price).toFixed(2)}`;
  };

  const handleCartQuantityChange = (barcode, delta) => {
    setCartQuantities(prev => {
      const newQuantity = Math.max(0, (prev[barcode] || 1) + delta);
      if (newQuantity === 0) {
        // Remove product from cart if quantity reaches 0
        setScannedProducts(prev => prev.filter(p => p.barcode !== barcode));
        const { [barcode]: removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [barcode]: newQuantity };
    });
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
      setError('Failed to update price');
    }
  };

  const calculateCartTotal = () => {
    return scannedProducts.reduce((total, product) => {
      return total + (product.price * (cartQuantities[product.barcode] || 1));
    }, 0);
  };

  const RecentProductCard = ({ product }) => (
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
            onClick={() => handleCartQuantityChange(product.barcode, -1)}
            className="quantity-button"
          >
            <Minus size={16} />
          </button>
          <span className="quantity-display">
            {cartQuantities[product.barcode] || 1}
          </span>
          <button 
            onClick={() => handleCartQuantityChange(product.barcode, 1)}
            className="quantity-button"
          >
            <Plus size={16} />
          </button>
          <span className="subtotal">
            Subtotal: {formatPrice((cartQuantities[product.barcode] || 1) * product.price)}
          </span>
        </div>
      </div>
    </div>
  );

  const DatabaseProductCard = ({ product }) => (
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
                onChange={(e) => setEditingProduct({
                  ...editingProduct,
                  newPrice: e.target.value
                })}
                className="price-input"
              />
              <button onClick={savePrice} className="save-button">
                <Save className="icon" size={16} />
              </button>
            </div>
          ) : (
            <div className="price-display">
              <span className="badge price">{formatPrice(product.price)}</span>
              <button 
                onClick={() => startEditing(product)}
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

  return (
    <div className="container">
      <h1>Store</h1>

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

      {error && (
        <div className="error-alert">
          {error}
        </div>
      )}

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

      <div className="tab-content">
        {activeTab === 'recent' && (
          <>
            <div className="total-section">
              <h2>Cart Total: {formatPrice(calculateCartTotal())}</h2>
            </div>
            <div className="products-grid">
              {scannedProducts.length === 0 ? (
                <p className="no-data">Cart is empty</p>
              ) : (
                scannedProducts.map((product, index) => (
                  <RecentProductCard 
                    key={`${product.barcode}-${index}`} 
                    product={product}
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
                <DatabaseProductCard 
                  key={product.barcode} 
                  product={product}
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