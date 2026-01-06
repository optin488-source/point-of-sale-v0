// src/hooks/useSales.js
import { useState } from 'react';

export const useSales = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createSale = async (saleData) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Sending sale data:', saleData);
      
      const response = await fetch('http://localhost:3002/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to create sale');
      }

      const newSale = result.data;
      setSales(prevSales => [...prevSales, newSale]);
      return newSale;
      
    } catch (err) {
      console.error('Sale creation error:', err);
      setError(err.message);
      return null;
      
    } finally {
      setLoading(false);
    }
  };

  const getSales = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('http://localhost:3002/api/sales');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch sales');
      }

      setSales(result.data);
      return result.data;
      
    } catch (err) {
      console.error('Sales fetch error:', err);
      setError(err.message);
      return [];
      
    } finally {
      setLoading(false);
    }
  };

  const getTodaySales = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('http://localhost:3002/api/sales/today');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch today\'s sales');
      }

      return result.data;
      
    } catch (err) {
      console.error('Today\'s sales fetch error:', err);
      setError(err.message);
      return { sales: [], totalRevenue: 0, count: 0 };
      
    } finally {
      setLoading(false);
    }
  };

  return {
    sales,
    loading,
    error,
    createSale,
    getSales,
    getTodaySales
  };
};