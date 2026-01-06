// src/components/Database/ProductSearch.js
import React from 'react';
import { Search } from 'lucide-react';

const ProductSearch = ({ searchQuery, onSearchChange }) => (
  <div className="search-container">
    <div className="search-input-group">
      <Search className="search-icon" size={20} />
      <input
        type="text"
        placeholder="Search products..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        className="search-input"
      />
    </div>
  </div>
);

export default ProductSearch;

// src/components/Database/NewProductForm.js
import React, { useState } from 'react';
import { Plus } from 'lucide-react';

const NewProductForm = ({ onAddProduct }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    product_name: '',
    price: '',
    brands: '',
    barcode: '',
    nutriscore_grade: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onAddProduct({
      ...newProduct,
      price: Number(newProduct.price),
      last_updated: new Date().toISOString()
    });
    setNewProduct({
      product_name: '',
      price: '',
      brands: '',
      barcode: '',
      nutriscore_grade: ''
    });
    setIsFormOpen(false);
  };

  return (
    <div className="new-product-container">
      <button
        className="add-product-button"
        onClick={() => setIsFormOpen(!isFormOpen)}
      >
        <Plus size={20} />
        Add New Product
      </button>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="new-product-form">
          <div className="form-group">
            <input
              type="text"
              placeholder="Product Name"
              value={newProduct.product_name}
              onChange={(e) => setNewProduct(prev => ({
                ...prev,
                product_name: e.target.value
              }))}
              required
              className="form-input"
            />
          </div>
          <div className="form-group">
            <input
              type="number"
              step="0.01"
              placeholder="Price"
              value={newProduct.price}
              onChange={(e) => setNewProduct(prev => ({
                ...prev,
                price: e.target.value
              }))}
              required
              className="form-input"
            />
          </div>
          <div className="form-group">
            <input
              type="text"
              placeholder="Brand"
              value={newProduct.brands}
              onChange={(e) => setNewProduct(prev => ({
                ...prev,
                brands: e.target.value
              }))}
              required
              className="form-input"
            />
          </div>
          <div className="form-group">
            <input
              type="text"
              placeholder="Barcode"
              value={newProduct.barcode}
              onChange={(e) => setNewProduct(prev => ({
                ...prev,
                barcode: e.target.value
              }))}
              required
              className="form-input"
            />
          </div>
          <div className="form-group">
            <select
              value={newProduct.nutriscore_grade}
              onChange={(e) => setNewProduct(prev => ({
                ...prev,
                nutriscore_grade: e.target.value
              }))}
              className="form-input"
            >
              <option value="">Select Nutri-Score</option>
              {['a', 'b', 'c', 'd', 'e'].map(grade => (
                <option key={grade} value={grade}>{grade.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="form-actions">
            <button type="submit" className="submit-button">
              Add Product
            </button>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="cancel-button"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default NewProductForm;

// src/components/Database/DatabaseProduct.js
import React from 'react';
import { Edit2, Save, ShoppingCart } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

const DatabaseProduct = ({
  product,
  editingProduct,
  onStartEditing,
  onSavePrice,
  onEditingChange,
  onAddToCart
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
            <button
              onClick={() => onAddToCart(product)}
              className="cart-button"
            >
              <ShoppingCart className="icon" size={16} />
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

// Updated App.js (relevant parts only)
const App = () => {
  // ... existing state ...
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filter products based on search
  const filteredProducts = localProducts.filter(product => 
    product.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.brands.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.barcode.includes(searchQuery)
  );

  const handleAddProduct = async (newProduct) => {
    try {
      // Here you would typically make an API call to save the product
      // For now, we'll just add it to local state
      setLocalProducts(prev => [...prev, newProduct]);
    } catch (err) {
      console.error('Failed to add product:', err);
    }
  };

  // ... in the render method, inside the database tab ...
  {activeTab === 'database' && (
    <div className="database-container">
      <div className="database-header">
        <ProductSearch
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        <NewProductForm onAddProduct={handleAddProduct} />
      </div>
      <div className="products-grid">
        {filteredProducts.length === 0 ? (
          <p className="no-data">No products found</p>
        ) : (
          filteredProducts.map((product) => (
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
              onAddToCart={addToCart}
            />
          ))
        )}
      </div>
    </div>
  )}

// Add these styles to App.css
.search-container {
  margin-bottom: 1.5rem;
  width: 100%;
  max-width: 600px;
}

.search-input-group {
  display: flex;
  align-items: center;
  background-color: white;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  padding: 0.5rem 1rem;
}

.search-icon {
  color: #64748b;
  margin-right: 0.5rem;
}

.search-input {
  width: 100%;
  border: none;
  outline: none;
  font-size: 1rem;
  padding: 0.5rem;
}

.new-product-container {
  margin-bottom: 2rem;
}

.add-product-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background-color: #3b82f6;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
}

.add-product-button:hover {
  background-color: #2563eb;
}

.new-product-form {
  margin-top: 1rem;
  padding: 1.5rem;
  background-color: white;
  border-radius: 0.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.form-group {
  margin-bottom: 1rem;
}

.form-input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  font-size: 1rem;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
}

.submit-button,
.cancel-button {
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  border: none;
  cursor: pointer;
  font-weight: 500;
}

.submit-button {
  background-color: #3b82f6;
  color: white;
}

.cancel-button {
  background-color: #e5e7eb;
  color: #374151;
}

.cart-button {
  background-color: #10b981;
  color: white;
  border: none;
  border-radius: 0.375rem;
  padding: 0.5rem;
  cursor: pointer;
  margin-left: 0.5rem;
  transition: background-color 0.2s;
}

.cart-button:hover {
  background-color: #059669;
}

.database-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.database-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}