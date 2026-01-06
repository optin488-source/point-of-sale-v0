// src/utils/formatters.js
// All imports at the top of the file
export const formatPrice = (price) => {
    return `€${Number(price).toFixed(2)}`;
  };