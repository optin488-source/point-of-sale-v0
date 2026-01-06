import React, { useState, useEffect } from 'react';
import { useSales } from '../../hooks/useSales';

import './SalesDashboard.css';

const SalesDashboard = () => {
  const { getSales, loading, error } = useSales();
  const [sales, setSales] = useState([]);
  const [timeframe, setTimeframe] = useState('day');
  const [filter, setFilter] = useState('all');
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [totalSalesCount, setTotalSalesCount] = useState(0);
  const [averageBasket, setAverageBasket] = useState(0);
  const [topProducts, setTopProducts] = useState([]);
  const [selectedSale, setSelectedSale] = useState([]);


  

  const calculateMetrics = () => {
    const filtered = filterSalesByPayment(filterSalesByDate(sales, timeframe), filter);
    setFilteredTotal(filtered.reduce((sum, sale) => sum + sale.total, 0));
    setTotalSalesCount(filtered.length);
    setAverageBasket(filtered.length ? (filtered.reduce((sum, sale) => sum + sale.total, 0) / filtered.length).toFixed(2) : 0);
    setSelectedSale(filtered.length);

    const productCounts = {};
    filtered.forEach(sale => {
      sale.products.forEach(product => {
        if (!productCounts[product.barcode]) {
          productCounts[product.barcode] = { name: product.barcode, quantity: 0, revenue: 0 };
        }
        productCounts[product.barcode].quantity += product.quantity;
        productCounts[product.barcode].revenue += product.price * product.quantity;
      });
    });

    const sortedProducts = Object.values(productCounts).sort((a, b) => b.quantity - a.quantity);
    setTopProducts(sortedProducts.slice(0, 5)); // Top 5 produits vendus
  };

  useEffect(() => {
    calculateMetrics();
  }, [filter, timeframe, sales]);


  useEffect(() => {
    loadSales();
    const interval = setInterval(loadSales, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    calculateFilteredTotal();
  }, [filter, timeframe, sales]);

  const loadSales = async () => {
    const salesData = await getSales();
    setSales(salesData || []);
  };

  const filterSalesByDate = (sales, period) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return sales.filter(sale => {
      const saleDate = new Date(sale.timestamp);
      switch (period) {
        case 'day':
          return saleDate >= today;
        case 'week':
          const weekAgo = new Date(today);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return saleDate >= weekAgo;
        case 'month':
          const monthAgo = new Date(today);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          return saleDate >= monthAgo;
        default:
          return true;
      }
    });
  };

  const filterSalesByPayment = (sales, method) => {
    if (method === 'all') return sales;
    return sales.filter(sale => sale.paymentMethod.toLowerCase() === method.toLowerCase());
  };

  const calculateTotal = (sales) => {
    return sales.reduce((sum, sale) => sum + sale.total, 0);
  };

  const calculateFilteredTotal = () => {
    const filtered = filterSalesByPayment(filterSalesByDate(sales, timeframe), filter);
    setFilteredTotal(calculateTotal(filtered));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const filteredSales = filterSalesByPayment(filterSalesByDate(sales, timeframe), filter);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-text">Loading sales data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">Error loading sales: {error}</div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Summary Cards */}
      <div className="summary-cards">
        <h3>Average Basket</h3>
          <p>${averageBasket}</p>
        <button
          onClick={() => setTimeframe('day')}
          className={`summary-card ${timeframe === 'day' ? 'active' : ''}`}
        >
          <h3>Today's Sales</h3>
          <p>${calculateTotal(filterSalesByDate(sales, 'day')).toFixed(2)}</p>
        </button>

        <button
          onClick={() => setTimeframe('week')}
          className={`summary-card ${timeframe === 'week' ? 'active' : ''}`}
        >
          <h3>This Week</h3>
          <p>${calculateTotal(filterSalesByDate(sales, 'week')).toFixed(2)}</p>
        </button>

        <button
          onClick={() => setTimeframe('month')}
          className={`summary-card ${timeframe === 'month' ? 'active' : ''}`}
        >
          <h3>This Month</h3>
          <p>${calculateTotal(filterSalesByDate(sales, 'month')).toFixed(2)}</p>
        </button>
      </div>

      {/* Filters */}
      <div className="filters">
        <button
          onClick={() => setFilter('all')}
          className={`filter-button ${filter === 'all' ? 'active' : ''}`}
        >
          All Sales
        </button>
        <button
          onClick={() => setFilter('cash')}
          className={`filter-button ${filter === 'cash' ? 'active' : ''}`}
        >
          Cash Total
        </button>
        <button
          onClick={() => setFilter('card')}
          className={`filter-button ${filter === 'card' ? 'active' : ''}`}
        >
          Card Total
        </button>
      </div>

      {/* Display Filtered Total */}
      <div className="filtered-total">
        <h3>
          {filter === 'all'
            ? 'All Sales Total'
            : filter === 'cash'
            ? 'Cash Sales Total'
            : 'CB Sales Total'}
          : ${filteredTotal.toFixed(2)}
        </h3>
      </div>

      {/* Sales Table */}
      <div className="sales-table-container">
        <h2 className="sales-table-header">
          Sales History ({filter === 'all' ? 'All Sales' : filter === 'cash' ? 'Cash Sales' : 'CB Sales'}) - {timeframe === 'day' ? 'Today' : timeframe === 'week' ? 'This Week' : 'This Month'}
        </h2>
        <div className="table-wrapper">
          <table className="sales-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Items</th>
              </tr>
            </thead>
            <tbody>
              {filteredSales.map((sale) => (
                <tr
                  key={sale.id}
                  onClick={() => setSelectedSale(selectedSale?.id === sale.id ? null : sale)}
                >
                  <td>{formatDate(sale.timestamp)}</td>
                  <td>${sale.total}</td>
                  <td>{sale.paymentMethod}</td>
                  <td>{sale.products.length} items</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Sale Details */}
      {selectedSale && (
        <div className="sale-details">
          <h3>Sale Details</h3>
          <div className="sale-details-grid">
            <div className="sale-details-item">
              <p>Time</p>
              <p>{formatDate(selectedSale.timestamp)}</p>
            </div>
            <div className="sale-details-item">
              <p>Payment Method</p>
              <p>{selectedSale.paymentMethod}</p>
            </div>
            <div className="sale-details-item">
              <p>Total</p>
              <p>${selectedSale.total.toFixed(2)}</p>
            </div>
            {selectedSale.cashReceived && (
              <div className="sale-details-item">
                <p>Change</p>
                <p>${selectedSale.change.toFixed(2)}</p>
              </div>
            )}
          </div>

          <div>
            <h4 className="font-medium mb-2">Products</h4>
            <table className="products-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {selectedSale.products.map((product, index) => (
                  <tr key={index}>
                    <td>{product.barcode}</td>
                    <td>{product.quantity}</td>
                    <td>${product.price.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesDashboard;
