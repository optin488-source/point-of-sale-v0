// src/hooks/useProductValidation.js
export const useProductValidation = () => {
    const validateProduct = (product) => {
      const errors = {};
      
      if (!product.barcode || product.barcode.length < 8) {
        errors.barcode = 'Barcode must be at least 8 characters';
      }
      
      if (!product.product_name || product.product_name.trim() === '') {
        errors.product_name = 'Product name is required';
      }
      
      if (!product.price || isNaN(product.price) || product.price <= 0) {
        errors.price = 'Price must be a positive number';
      }
      
      return {
        isValid: Object.keys(errors).length === 0,
        errors
      };
    };
  
    return { validateProduct };
  };
  