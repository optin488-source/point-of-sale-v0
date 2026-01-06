// src/hooks/useCart.js
import { useState } from 'react';

export const useCart = () => {
  const [scannedProducts, setScannedProducts] = useState([]);
  const [cartQuantities, setCartQuantities] = useState({});


  const clearCart = () => {
    setScannedProducts([]);
    setCartQuantities({});
  };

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

  const calculateTax = () => {
    return scannedProducts.reduce((total, product) => {
      const quantity = cartQuantities[product.barcode] || 1;
      const tvaRate = product.tva_rate || 0;
      const taxAmount = (product.price * tvaRate / 100) * quantity;
      return total + taxAmount;
    }, 0);
  };

  const calculateTaxFromHT = (priceHT, tvaRate) => {
    return (priceHT * tvaRate) / 100;
  };

  const calculateTaxBreakdown = () => {
    const breakdown = {};
    scannedProducts.forEach(product => {
      const quantity = cartQuantities[product.barcode] || 1;
      const tvaRate = product.tva_rate || 0;
      const taxAmount = (product.price * tvaRate / 100) * quantity;
      if (breakdown[tvaRate]) {
        breakdown[tvaRate] += taxAmount;
      } else {
        breakdown[tvaRate] = taxAmount;
      }
    });
    return breakdown;
  };

  const getCartSummary = () => {
    const subtotal = scannedProducts.reduce((total, product) => {
      const quantity = cartQuantities[product.barcode] || 1;
      return total + (product.price * quantity);
    }, 0);

    const totalTax = calculateTax();
    const total = subtotal + totalTax;

    return {
      subtotal, // HT
      totalTax, // TVA
      total,    // TTC
      taxBreakdown: calculateTaxBreakdown()
    };
  };

  const calculateHTFromTTC = (priceTTC, tvaRate) => {
    return priceTTC / (1 + tvaRate / 100);
  };

  return {
    scannedProducts,
    setScannedProducts,
    cartQuantities,
    addToCart,
    updateQuantity,
    calculateTotal,
    clearCart,
    calculateTax,
    calculateTaxFromHT,
    calculateTaxBreakdown,
    getCartSummary,
    calculateHTFromTTC
  };
};