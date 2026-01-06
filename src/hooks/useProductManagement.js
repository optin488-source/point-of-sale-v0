// src/hooks/useProductManagement.js
import { useState } from 'react';
import axios from 'axios';

export const useProductManagement = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const addNewProduct = async (productData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('/api/products', {
        ...productData,
        added_to_db_at: new Date().toISOString(),
        last_updated: new Date().toISOString()
      });
      setLoading(false);
      return response.data.product;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return null;
    }
  };

  const updateProductPrice = async (barcode, newPrice) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.patch(`/api/products/${barcode}`, {
        price: Number(newPrice),
        last_updated: new Date().toISOString()
      });
      setLoading(false);
      return response.data.product;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return null;
    }
  };

  const deleteProduct = async (barcode) => {
    setLoading(true);
    setError(null);
    try {
      await axios.delete(`/api/products/${barcode}`);
      setLoading(false);
      return true;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return false;
    }
  };

  return {
    loading,
    error,
    addNewProduct,
    updateProductPrice,
    deleteProduct,
  };
};


