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

  const addProduct = async (newProduct) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:3001/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newProduct),
      });
      const data = await response.json();
      if (data.status === 'success') {
        await fetchLocalProducts();
        return data.product;
      } else {
        setError(data.message || 'Failed to add product');
        return null;
      }
    } catch (err) {
      setError('Error connecting to server');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updatePrice = async (barcode, newPrice, newTaxRate) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:3001/api/products/${barcode}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        // Ensure we send 'price', not 'priceTTC'
        body: JSON.stringify({ price: Number(newPrice), taxRate: Number(newTaxRate) }),
      });
      const data = await response.json();
      if (data.status === 'success') {
        await fetchLocalProducts();
        return data.product;
      } else {
        setError(data.message || 'Failed to update price');
        return null;
      }
    } catch (err) {
      setError('Error connecting to server');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateTva = async (barcode, tvaRate) => {
    try {
      // API call to update TVA rate
      const response = await fetch(`http://localhost:3001/api/products/${barcode}/tva`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tva_rate: tvaRate }),
      });

      if (response.ok) {
        // Update local state
        setLocalProducts(prevProducts =>
          prevProducts.map(p =>
            p.barcode === barcode ? { ...p, tva_rate: tvaRate } : p
          )
        );
        return true;
      }
      return false;
    } catch (error) {
      setError('Failed to update TVA rate');
      return false;
    }
  };

  const calculateTVA = (priceHT, tvaRate) => {
    return (priceHT * tvaRate) / 100;
  };

  const getTaxTypeFromRate = (rate) => {
    switch (rate) {
      case 20:
        return 'Standard';
      case 10:
        return 'Reduced';
      case 5.5:
        return 'Super Reduced';
      case 2.1:
        return 'Special';
      case 0:
        return 'Zero Rate';
      default:
        return 'Custom';
    }
  };

  return {
    localProducts,
    setLocalProducts,
    loading,
    error,
    handleScan,
    fetchLocalProducts,
    addProduct,
    updatePrice,
    updateTva,
    calculateTVA,
    getTaxTypeFromRate
  };
};