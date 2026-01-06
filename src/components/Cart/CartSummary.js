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