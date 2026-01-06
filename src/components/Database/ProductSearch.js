// src/components/Database/ProductSearch.js
import React from 'react';
import { Search } from 'lucide-react';

const ProductSearch = ({ searchQuery, onSearchChange }) => (
  <div className="search-container">
    <div className="search-input-group">
      <Search className="search-icon" size={20} />
      <input
        type="text"
        placeholder="Search products..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        className="search-input"
      />
    </div>
  </div>
);

export default ProductSearch;