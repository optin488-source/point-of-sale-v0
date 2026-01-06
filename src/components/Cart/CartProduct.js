import React, { useState, useEffect, useRef } from 'react';
import { Plus, Minus, Save, Edit2, ShoppingCart } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

// Helper to calculate HT from TTC and taxRate
function calculateHTFromTTC(ttc, taxRate) {
  const rate = Number(taxRate) / 100;
  return Number((ttc / (1 + rate)).toFixed(2));
}

const CartProduct = ({
  product,
  editingProduct,
  quantity,
  onQuantityChange,
  onStartEditing,
  onSavePrice,
  onSaveTva,
  onEditingChange,
  onAddToCart,
  userRole,
  calculateTVA,
  getTaxTypeFromRate,
  onTvaChange
}) => {
  const [cashReceived, setCashReceived] = useState('');
  const priceInputRef = useRef(null);

  // Focus the input when editing begins
  useEffect(() => {
    if (editingProduct?.barcode === product.barcode && priceInputRef.current) {
      priceInputRef.current.focus();
      priceInputRef.current.select();
    }
  }, [editingProduct, product.barcode]);

  const handlePriceInputChange = (newPrice) => {
    onEditingChange(newPrice);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      handlePriceInputChange('');
      priceInputRef.current.focus();
    } else if (e.key === 'Enter') {
      onSavePrice();
    } else if (e.key === 'ArrowUp' && e.shiftKey) {
      e.preventDefault();
      const currentPrice = parseFloat(editingProduct.newPrice) || 0;
      handlePriceInputChange((currentPrice + 1).toFixed(2));
    } else if (e.key === 'ArrowDown' && e.shiftKey) {
      e.preventDefault();
      const currentPrice = parseFloat(editingProduct.newPrice) || 0;
      handlePriceInputChange(Math.max(0, currentPrice - 1).toFixed(2));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const currentPrice = parseFloat(editingProduct.newPrice) || 0;
      handlePriceInputChange((currentPrice + 0.1).toFixed(2));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const currentPrice = parseFloat(editingProduct.newPrice) || 0;
      handlePriceInputChange(Math.max(0, currentPrice - 0.1).toFixed(2));
    }
  };

  const handleCashReceivedKeyDown = (e) => {
    if (e.key === 'Escape') {
      setCashReceived('');
    }
  };

  const change = cashReceived ? Number(cashReceived) - subtotalTTC : 0;

  // Tax info from backend
  const taxAmount = product.taxAmount || 0;
  const taxRate = product.taxRate || 0;
  const taxType = product.taxType || '';
  const priceTTC = product.price || 0; // changed from priceTTC
  const priceHT = product.priceHT || 0;

  // Correct subtotal calculations
  const subtotalTTC = quantity * priceTTC;
  const subtotalHT = quantity * priceHT;

  return (
    <div className="cart-product">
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
                  onChange={(e) => handlePriceInputChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="price-input"
                  ref={priceInputRef}
                  placeholder="Prix TTC"
                />
                <select
                  value={editingProduct.newTvaRate}
                  onChange={e => onTvaChange(e.target.value)}
                  style={{ width: 80, marginLeft: 8 }}
                >
                  <option value={5.5}>TVA 5.5% (Standard)</option>
                  <option value={20}>TVA 20% (Alcool)</option>
                </select>
                {/* Pour les autres taux, l'admin peut saisir manuellement */}
                {userRole === 'admin' && (
                  <input
                    type="number"
                    value={editingProduct.newTvaRate}
                    onChange={e => onTvaChange(e.target.value)}
                    min={0}
                    max={100}
                    step={0.01}
                    style={{ width: 60, marginLeft: 8 }}
                    placeholder="TVA % personnalisée"
                  />
                )}
                <button onClick={onSavePrice} className="save-button">
                  <Save className="icon" size={16} />
                </button>
              </div>
            ) : (
              <div className="price-display">
                <span className="badge price">
                  TTC: {formatPrice(priceTTC)}
                </span>
                <span className="badge price">
                  HT: {formatPrice(priceHT)}
                </span>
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
          <div className="purchase-controls">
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
            </div>
          </div>
          <p><strong>Subtotal TTC:</strong> {formatPrice(subtotalTTC)}</p>
          <p><strong>Subtotal HT:</strong> {formatPrice(subtotalHT)}</p>
          <div className="cash-change">
            <input
              type="number"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              onKeyDown={handleCashReceivedKeyDown}
              placeholder="Cash received"
            />
            <p><strong>Change:</strong> {formatPrice(change)}</p>
          </div>
        </div>
      </div>
      <div className="tva-info">
        <span>TVA: {formatPrice(taxAmount)}</span>
        <span>Rate: {taxRate}%</span>
        <span>Type: {taxType}</span>
        {/* Saisie manuelle uniquement si pas en édition */}
        {userRole === 'admin' && !editingProduct && (
          <input
            type="number"
            value={taxRate}
            onChange={e => onTvaChange(e.target.value)}
            min={0}
            max={100}
            step={0.01}
            style={{ width: 60, marginLeft: 8 }}
            placeholder="TVA % personnalisée"
          />
        )}
      </div>
    </div>
  );
};

export default CartProduct;