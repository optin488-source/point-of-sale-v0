// src/components/Scanner/BarcodeScanner.js
import React, { useRef, useEffect } from 'react';
import { Scan, Loader } from 'lucide-react';

const BarcodeScanner = ({ barcode, setBarcode, loading, handleScan }) => {
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [barcode]); // Refocuses input whenever barcode changes

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleScan();
      if (inputRef.current) {
        inputRef.current.focus(); // Ensure input remains focused after scanning
      }
    }
  };

  return (
    <div className="scan-section">
      <div className="input-group">
        <input
          ref={inputRef}
          type="text"
          value={barcode}
          onChange={(e) => setBarcode(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter barcode..."
          disabled={loading}
          className="barcode-input"
        />
        <button
          onClick={() => {
            handleScan();
            if (inputRef.current) {
              inputRef.current.focus(); // Ensure input remains focused after button click
            }
          }}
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
