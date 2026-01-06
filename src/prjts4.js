// src/components/Cart/CartSummary.js
import React, { useState } from 'react';
import { Euro, CreditCard, Trash2, Calculator } from 'lucide-react';

const CartSummary = ({ 
  subtotal, 
  onClearCart, 
  onProcessPayment 
}) => {
  const [cashReceived, setCashReceived] = useState('');
  const [showChange, setShowChange] = useState(false);
  const TAX_RATE = 0.08; // 8% tax rate

  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const change = cashReceived ? (Number(cashReceived) - total) : 0;

  const handleCashPayment = () => {
    if (!cashReceived || Number(cashReceived) < total) {
      alert('Please enter a valid amount');
      return;
    }
    setShowChange(true);
    onProcessPayment('cash', total, Number(cashReceived));
  };

  const handleCardPayment = () => {
    onProcessPayment('card', total);
  };

  return (
    <div className="cart-summary">
      <div className="summary-calculations">
        <div className="calculation-row">
          <span>Subtotal:</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="calculation-row">
          <span>Tax (8%):</span>
          <span>{formatPrice(tax)}</span>
        </div>
        <div className="calculation-row total">
          <span>Total:</span>
          <span>{formatPrice(total)}</span>
        </div>
      </div>

      <div className="payment-section">
        <div className="cash-payment">
          <div className="cash-input-group">
            <Euro size={20} />
            <input
              type="number"
              step="0.01"
              value={cashReceived}
              onChange={(e) => {
                setCashReceived(e.target.value);
                setShowChange(false);
              }}
              placeholder="Cash received"
              className="cash-input"
            />
            {showChange && change >= 0 && (
              <div className="change-display">
                Change: {formatPrice(change)}
              </div>
            )}
          </div>
          <button 
            onClick={handleCashPayment}
            className="payment-button cash"
            disabled={!cashReceived || Number(cashReceived) < total}
          >
            <Euro size={20} />
            Cash Payment
          </button>
        </div>

        <button 
          onClick={handleCardPayment}
          className="payment-button card"
        >
          <CreditCard size={20} />
          Card Payment
        </button>

        <button 
          onClick={() => {
            setCashReceived('');
            setShowChange(false);
            onClearCart();
          }}
          className="clear-button"
        >
          <Trash2 size={20} />
          Clear Cart
        </button>
      </div>
    </div>
  );
};

export default CartSummary;

// src/components/Cart/CartProduct.js
import React from 'react';
import { Plus, Minus, Calculator } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

const CartProduct = ({ 
  product, 
  quantity, 
  onQuantityChange,
  taxRate = 0.08 // 8% default tax rate
}) => {
  const subtotal = quantity * product.price;
  const tax = subtotal * taxRate;
  const total = subtotal + tax;

  return (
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
        </div>
        <div className="product-calculations">
          <div className="calculation-row">
            <Calculator size={16} />
            <span>Subtotal: {formatPrice(subtotal)}</span>
          </div>
          <div className="calculation-row">
            <span className="tax-label">Tax (8%): {formatPrice(tax)}</span>
          </div>
          <div className="calculation-row total">
            <span>Total: {formatPrice(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartProduct;

// Add these styles to App.css
.cart-summary {
  background-color: white;
  border-radius: 0.5rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  margin-top: 1.5rem;
}

.summary-calculations {
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 1rem;
  margin-bottom: 1rem;
}

.calculation-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 1.1rem;
}

.calculation-row.total {
  font-weight: 600;
  font-size: 1.25rem;
  color: #1f2937;
  border-top: 1px solid #e5e7eb;
  padding-top: 0.5rem;
  margin-top: 0.5rem;
}

.payment-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.cash-payment {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.cash-input-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background-color: #f9fafb;
  padding: 0.5rem;
  border-radius: 0.375rem;
}

.cash-input {
  flex: 1;
  padding: 0.5rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  font-size: 1rem;
}

.change-display {
  background-color: #dcfce7;
  color: #166534;
  padding: 0.5rem;
  border-radius: 0.375rem;
  font-weight: 500;
}

.payment-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  border-radius: 0.375rem;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s;
}

.payment-button.cash {
  background-color: #047857;
  color: white;
}

.payment-button.cash:hover {
  background-color: #065f46;
}

.payment-button.card {
  background-color: #3b82f6;
  color: white;
}

.payment-button.card:hover {
  background-color: #2563eb;
}

.payment-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.clear-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background-color: #ef4444;
  color: white;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s;
}

.clear-button:hover {
  background-color: #dc2626;
}

.product-calculations {
  margin-top: 1rem;
  padding: 0.5rem;
  background-color: #f8fafc;
  border-radius: 0.375rem;
}

.calculation-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #64748b;
  font-size: 0.875rem;
}

.tax-label {
  color: #94a3b8;
  font-size: 0.875rem;
}