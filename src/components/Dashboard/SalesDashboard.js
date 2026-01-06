import React, { useState, useEffect, useMemo } from 'react';
import { useSales } from '../../hooks/useSales';
import './SalesDashboard.css';

const SalesDashboard = () => {
  const { getSales, loading, error } = useSales();
  const [sales, setSales] = useState([]);
  const [timeframe, setTimeframe] = useState('day');
  const [filter, setFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  
  const filterSalesByDate = (sales, period) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (period === 'custom' && selectedDate) {
      const customDate = new Date(selectedDate);
      return sales.filter(sale => {
        const saleDate = new Date(sale.timestamp);
        return saleDate >= customDate && saleDate < new Date(customDate.getTime() + 24 * 60 * 60 * 1000);
      });
    }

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
        case 'all':
        default:
          return true;
      }
    });
  };

  const filterSalesByPayment = (sales, method) => {
    if (method === 'all') return sales;
    return sales.filter(sale => sale.paymentMethod.toLowerCase() === method.toLowerCase());
  };

  const loadSales = async () => {
    const salesData = await getSales();
    setSales(salesData || []);
  };

  useEffect(() => {
    loadSales();
    const interval = setInterval(loadSales, 60000); // Auto-refresh every 60s
    return () => clearInterval(interval);
  }, []);

  const filteredSales = useMemo(() => {
    const dateFilteredSales = filterSalesByDate(sales, timeframe);
    return filterSalesByPayment(dateFilteredSales, filter);
  }, [sales, timeframe, filter, selectedDate]);

  const metrics = useMemo(() => {
    // Calculate general metrics
    const total = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
    const totalSalesCount = filteredSales.length;
    const averageBasket = totalSalesCount ? (total / totalSalesCount).toFixed(2) : 0;

    // Calculate metrics for different timeframes without filtering by payment method
    const dayTotal = filterSalesByDate(sales, 'day').reduce((sum, sale) => sum + sale.total, 0);
    const weekTotal = filterSalesByDate(sales, 'week').reduce((sum, sale) => sum + sale.total, 0);
    const monthTotal = filterSalesByDate(sales, 'month').reduce((sum, sale) => sum + sale.total, 0);

    // Calculate top products
    const productCounts = {};
    filteredSales.forEach(sale => {
      sale.products.forEach(product => {
        if (!productCounts[product.barcode]) {
          productCounts[product.barcode] = { name: product.barcode, quantity: 0, revenue: 0 };
        }
        productCounts[product.barcode].quantity += product.quantity;
        productCounts[product.barcode].revenue += product.price * product.quantity;
      });
    });

    const topProducts = Object.values(productCounts)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    return { 
      total, 
      totalSalesCount, 
      averageBasket, 
      topProducts,
      dayTotal,
      weekTotal,
      monthTotal
    };
  }, [filteredSales, sales]);

  const handleTimeframeChange = (newTimeframe) => {
    setTimeframe(newTimeframe);
    if (newTimeframe !== 'custom') {
      setSelectedDate('');
    }
  };

  const handleCustomDateChange = (event) => {
    setSelectedDate(event.target.value);
    setTimeframe('custom');
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <div className="loading-text">Loading sales data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">
        <div className="error-icon">⚠️</div>
        <div>Error loading sales: {error}</div>
        <button onClick={loadSales} className="retry-button">Retry</button>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">Sales Dashboard</h1>
      
      <div className="timeframe-selection">
        <button 
          onClick={() => handleTimeframeChange('day')} 
          className={`timeframe-button ${timeframe === 'day' ? 'active' : ''}`}
        >
          Today
        </button>
        <button 
          onClick={() => handleTimeframeChange('week')} 
          className={`timeframe-button ${timeframe === 'week' ? 'active' : ''}`}
        >
          This Week
        </button>
        <button 
          onClick={() => handleTimeframeChange('month')} 
          className={`timeframe-button ${timeframe === 'month' ? 'active' : ''}`}
        >
          This Month
        </button>
        <button 
          onClick={() => handleTimeframeChange('all')} 
          className={`timeframe-button ${timeframe === 'all' ? 'active' : ''}`}
        >
          All Time
        </button>
        <div className="custom-date-container">
          <button 
            onClick={() => handleTimeframeChange('custom')} 
            className={`timeframe-button ${timeframe === 'custom' ? 'active' : ''}`}
          >
            Custom
          </button>
          <input 
            type="date" 
            value={selectedDate}
            onChange={handleCustomDateChange}
            className="date-picker"
            disabled={timeframe !== 'custom'}
          />
        </div>
      </div>

      <div className="summary-section">
        <div className="summary-cards">
          <div className="summary-card">
            <h3>Today's Sales</h3>
            <p className="metric">€{metrics.dayTotal.toFixed(2)}</p>
          </div>
          
          <div className="summary-card">
            <h3>This Week</h3>
            <p className="metric">€{metrics.weekTotal.toFixed(2)}</p>
          </div>
          
          <div className="summary-card">
            <h3>This Month</h3>
            <p className="metric">€{metrics.monthTotal.toFixed(2)}</p>
          </div>
          
          <div className="summary-card">
            <h3>Average Basket</h3>
            <p className="metric">€{metrics.averageBasket}</p>
          </div>
          
          <div className="summary-card">
            <h3>Total Transactions</h3>
            <p className="metric">{metrics.totalSalesCount}</p>
          </div>
        </div>
      </div>

      <div className="filter-section">
        <h3>Filter by Payment Method:</h3>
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
            Cash Sales
          </button>
          <button
            onClick={() => setFilter('card')}
            className={`filter-button ${filter === 'card' ? 'active' : ''}`}
          >
            Card Sales
          </button>
        </div>
      </div>

      <div className="filtered-total-section">
        <h3>
          {filter === 'all'
            ? 'Total Sales'
            : filter === 'cash'
            ? 'Cash Sales Total'
            : 'Card Sales Total'}
          {timeframe === 'day' ? ' (Today)' : 
           timeframe === 'week' ? ' (This Week)' : 
           timeframe === 'month' ? ' (This Month)' : 
           timeframe === 'custom' ? ` (${selectedDate})` : ' (All Time)'}
        </h3>
        <p className="filtered-total">€{metrics.total.toFixed(2)}</p>
      </div>

      <div className="dashboard-grid">
        <div className="top-products-section">
          <h3>Top Products</h3>
          {metrics.topProducts.length > 0 ? (
            <ul className="top-products-list">
              {metrics.topProducts.map((product, index) => (
                <li key={index} className="product-item">
                  <span className="product-name">{product.name}</span>
                  <span className="product-quantity">{product.quantity} sold</span>
                  <span className="product-revenue">€{product.revenue.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="no-data">No products data available for the selected period</p>
          )}
        </div>

        <div className="sales-table-container">
          <h3>Sales History</h3>
          {filteredSales.length > 0 ? (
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
                  <tr key={sale.id}>
                    <td>{formatDate(sale.timestamp)}</td>
                    <td>€{sale.total.toFixed(2)}</td>
                    <td>{sale.paymentMethod}</td>
                    <td>{sale.products.length} items</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="no-data">No sales data available for the selected filters</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard;