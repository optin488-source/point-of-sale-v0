// src/components/Cart/PaymentBar.js
import React, { useState, useEffect } from 'react';
import { Euro, CreditCard, Plus, Minus } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

const PaymentBar = ({ 
  total, 
  tax, 
  taxBreakdown, 
  summary, 
  onPayment, 
  loading 
}) => {
  const [cashAmount, setCashAmount] = useState('');
  const [cardAmount, setCardAmount] = useState('');
  const [cashReceived, setCashReceived] = useState('');
  const [isMultiPay, setIsMultiPay] = useState(false);
  
  // Calculate remaining amount to pay
  const cashAmountNum = Number(cashAmount) || 0;
  const cardAmountNum = Number(cardAmount) || 0;
  const totalPaid = cashAmountNum + cardAmountNum;
  const remainingAmount = Math.max(0, total - totalPaid);
  
  // Calculate change for cash payments
  const cashReceivedNum = Number(cashReceived) || 0;
  const change = isMultiPay 
    ? Math.max(0, cashReceivedNum - cashAmountNum)
    : Math.max(0, cashReceivedNum - total);

  // Reset amounts when switching payment modes
  useEffect(() => {
    if (!isMultiPay) {
      setCashAmount('');
      setCardAmount('');
    }
  }, [isMultiPay]);

  const handleSingleCashPayment = () => {
    onPayment({
      type: 'cash',
      amount: total,
      cashReceived: cashReceivedNum,
      change: change,
      payments: [{ type: 'cash', amount: total }]
    });
    setCashReceived('');
  };

  const handleSingleCardPayment = () => {
    onPayment({
      type: 'card',
      amount: total,
      payments: [{ type: 'card', amount: total }]
    });
  };

  const handleMultiPayment = () => {
    const payments = [];
    
    if (cashAmountNum > 0) {
      payments.push({ type: 'cash', amount: cashAmountNum });
    }
    
    if (cardAmountNum > 0) {
      payments.push({ type: 'card', amount: cardAmountNum });
    }

    // Determine primary payment method (biggest amount)
    const primaryType = cashAmountNum >= cardAmountNum ? 'cash' : 'card';
    
    onPayment({
      type: 'multi',
      primaryType: primaryType,
      amount: total,
      cashReceived: cashReceivedNum,
      change: change,
      payments: payments
    });
    
    // Reset form
    setCashAmount('');
    setCardAmount('');
    setCashReceived('');
  };

  const canProcessSingleCash = !loading && cashReceivedNum >= total;
  const canProcessSingleCard = !loading;
  const canProcessMultiPay = !loading && totalPaid >= total && 
    (cashAmountNum === 0 || cashReceivedNum >= cashAmountNum);

  return (
    <div className="payment-bar">
      {/* Summary Section */}
      <div className="total-summary">
        <div className="summary-line">
          <span>Subtotal (TTC):</span>
          <span>{formatPrice(summary?.total || 0)}</span>
        </div>
        <div className="summary-line">
          <span>TVA Total:</span>
          <span>{formatPrice(summary?.totalTax || 0)}</span>
        </div>
        {taxBreakdown && Object.entries(taxBreakdown).map(([rate, amount]) => (
          <div key={rate} className="tax-breakdown-line">
            <span>TVA {rate}%:</span>
            <span>{formatPrice(amount)}</span>
          </div>
        ))}
        <div className="summary-line total-line">
          <span>Total (TTC):</span>
          <span>{formatPrice(summary?.total || 0)}</span>
        </div>
      </div>
      <div className="total-section">
        <h2>Total: {formatPrice(summary?.total || 0)}</h2>
        <div className="tax-value" style={{ fontWeight: 600, color: "#2196F3", fontSize: "1.1rem", marginTop: "0.5rem" }}>
          TVA: {formatPrice(summary?.totalTax || 0)}
        </div>
        {isMultiPay && remainingAmount > 0 && (
          <div className="remaining-amount">
            Reste à payer: {formatPrice(remainingAmount)}
          </div>
        )}
      </div>

      {/* Payment Mode Toggle */}
      <div className="payment-mode-toggle">
        <button
          className={`mode-button ${!isMultiPay ? 'active' : ''}`}
          onClick={() => setIsMultiPay(false)}
        >
          Paiement Simple
        </button>
        <button
          className={`mode-button ${isMultiPay ? 'active' : ''}`}
          onClick={() => setIsMultiPay(true)}
        >
          <Plus size={14} />
          Multi-Paiement
        </button>
      </div>
      
      {!isMultiPay ? (
        // Single Payment Mode
        <div className="payment-controls single-pay">
          <div className="cash-payment">
            <input
              type="number"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              placeholder="Espèces reçues"
              className="cash-input"
              step="0.01"
            />
            {cashReceived && (
              <div className="change-display">
                Monnaie: {formatPrice(change)}
              </div>
            )}
            <button
              className="pay-button cash"
              onClick={handleSingleCashPayment}
              disabled={!canProcessSingleCash}
            >
              <Euro size={16} />
              Payer Espèces
            </button>
          </div>

          <div className="payment-divider">OU</div>

          <div className="card-payment">
            <button
              className="pay-button card"
              onClick={handleSingleCardPayment}
              disabled={!canProcessSingleCard}
            >
              <CreditCard size={16} />
              Payer CB/Carte
            </button>
          </div>
        </div>
      ) : (
        // Multi Payment Mode
        <div className="payment-controls multi-pay">
          <div className="multi-payment-inputs">
            <div className="payment-input-group">
              <label>Montant Espèces:</label>
              <input
                type="number"
                value={cashAmount}
                onChange={(e) => setCashAmount(e.target.value)}
                placeholder="0.00"
                className="amount-input"
                step="0.01"
                max={total}
              />
              {cashAmountNum > 0 && (
                <input
                  type="number"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder="Espèces reçues"
                  className="cash-received-input"
                  step="0.01"
                />
              )}
              {cashAmountNum > 0 && cashReceivedNum > 0 && (
                <div className="change-display">
                  Monnaie: {formatPrice(change)}
                </div>
              )}
            </div>

            <div className="payment-input-group">
              <label>Montant CB/Carte:</label>
              <input
                type="number"
                value={cardAmount}
                onChange={(e) => setCardAmount(e.target.value)}
                placeholder="0.00"
                className="amount-input"
                step="0.01"
                max={total}
              />
            </div>
          </div>

          <div className="multi-payment-summary">
            <div className="payment-breakdown">
              {cashAmountNum > 0 && (
                <div className="payment-line">
                  <Euro size={14} />
                  Espèces: {formatPrice(cashAmountNum)}
                </div>
              )}
              {cardAmountNum > 0 && (
                <div className="payment-line">
                  <CreditCard size={14} />
                  CB/Carte: {formatPrice(cardAmountNum)}
                </div>
              )}
              <div className="payment-line total">
                Total payé: {formatPrice(totalPaid)}
              </div>
            </div>
          </div>

          <button
            className="pay-button multi"
            onClick={handleMultiPayment}
            disabled={!canProcessMultiPay}
          >
            Valider Multi-Paiement
          </button>
        </div>
      )}

      <style jsx>{`
        .payment-bar {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 1rem;
          background: white;
          box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
          z-index: 100;
          max-height: 80vh;
          overflow-y: auto;
        }

        .total-summary {
          margin-bottom: 1rem;
        }

        .summary-line, .tax-breakdown-line {
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
          padding: 0.2rem 0;
        }

        .total-line {
          font-weight: 600;
          border-top: 1px solid #eee;
          padding-top: 0.5rem;
        }

        .total-section h2 {
          margin: 0;
          font-size: 1.5rem;
          color: #333;
        }

        .remaining-amount {
          color: #ff6b35;
          font-weight: 600;
          font-size: 1.1rem;
          margin-top: 0.5rem;
        }

        .payment-mode-toggle {
          display: flex;
          gap: 0.5rem;
          margin: 1rem 0;
        }

        .mode-button {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.5rem 1rem;
          border: 2px solid #ddd;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.9rem;
          transition: all 0.2s;
        }

        .mode-button.active {
          border-color: #2196F3;
          background: #2196F3;
          color: white;
        }

        .payment-controls {
          margin-top: 1rem;
        }

        .single-pay {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .payment-divider {
          font-weight: 600;
          color: #666;
          padding: 0 1rem;
        }

        .multi-pay {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .multi-payment-inputs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }

        .payment-input-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .payment-input-group label {
          font-weight: 500;
          font-size: 0.9rem;
          color: #333;
        }

        .cash-payment, .card-payment {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
        }

        .cash-input, .amount-input, .cash-received-input {
          padding: 0.5rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          width: 100%;
          font-size: 1rem;
        }

        .cash-received-input {
          font-size: 0.9rem;
          background: #f8f9fa;
        }

        .pay-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.75rem 1.5rem;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
          font-size: 1rem;
          transition: all 0.2s;
          min-width: 140px;
        }

        .pay-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .pay-button.cash {
          background-color: #4CAF50;
          color: white;
        }

        .pay-button.cash:hover:not(:disabled) {
          background-color: #45a049;
        }

        .pay-button.card {
          background-color: #2196F3;
          color: white;
        }

        .pay-button.card:hover:not(:disabled) {
          background-color: #1976D2;
        }

        .pay-button.multi {
          background-color: #ff6b35;
          color: white;
          padding: 1rem 2rem;
          font-size: 1.1rem;
        }

        .pay-button.multi:hover:not(:disabled) {
          background-color: #e55a2b;
        }

        .change-display {
          font-weight: 600;
          color: #4CAF50;
          font-size: 0.9rem;
        }

        .multi-payment-summary {
          background: #f8f9fa;
          padding: 1rem;
          border-radius: 6px;
          border: 1px solid #e9ecef;
        }

        .payment-breakdown {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .payment-line {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.9rem;
        }

        .payment-line.total {
          font-weight: 600;
          padding-top: 0.5rem;
          border-top: 1px solid #dee2e6;
          margin-top: 0.5rem;
        }

        @media (max-width: 768px) {
          .single-pay {
            flex-direction: column;
          }
          
          .multi-payment-inputs {
            grid-template-columns: 1fr;
          }
          
          .payment-mode-toggle {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default PaymentBar;