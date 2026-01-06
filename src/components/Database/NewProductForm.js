// src/components/Database/NewProductForm.js
import React, { useState } from 'react';
import { Plus } from 'lucide-react';

const DEFAULT_TAX_RATE = 5.5;

function calculateHTFromTTC(ttc, taxRate) {
  const rate = Number(taxRate) / 100;
  return Number((ttc / (1 + rate)).toFixed(2));
}

function calculateTaxAmount(ht, taxRate) {
  return Number((ht * (Number(taxRate) / 100)).toFixed(2));
}

const NewProductForm = ({ onAddProduct }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    product_name: '',
    price: '',
    taxRate: DEFAULT_TAX_RATE,
    brands: '',
    barcode: '',
    nutriscore_grade: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProduct.barcode || !newProduct.product_name || !newProduct.price) {
      alert('Please fill all required fields');
      return;
    }
    const priceHT = calculateHTFromTTC(Number(newProduct.price), newProduct.taxRate);
    const taxAmount = calculateTaxAmount(priceHT, newProduct.taxRate);

    onAddProduct({
      ...newProduct,
      priceHT,
      price: Number(newProduct.price),
      taxRate: Number(newProduct.taxRate),
      taxAmount,
      taxType: newProduct.taxRate === 5.5 ? 'Alimentaire' : 'Standard',
      last_updated: new Date().toISOString()
    });
    setNewProduct({
      product_name: '',
      price: '',
      taxRate: DEFAULT_TAX_RATE,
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
              placeholder="Prix TTC"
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
            <select
              value={newProduct.taxRate}
              onChange={(e) => setNewProduct(prev => ({
                ...prev,
                taxRate: Number(e.target.value)
              }))}
              className="form-input"
            >
              <option value={5.5}>TVA 5.5% (Alimentaire)</option>
              <option value={20}>TVA 20% (Standard)</option>
            </select>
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