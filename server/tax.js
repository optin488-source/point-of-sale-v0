/**
 * Tax calculation system for products
 * Handles different tax rates based on product categories
 */

// Tax rates (as percentages)
const TAX_RATES = {
    STANDARD: 5.5,     // Standard tax rate (5.5%)
    ALCOHOL: 20.0,     // Alcohol tax rate (20%)
    OTHER: 0.0         // Other (custom, to be set manually)
};

/**
 * Determine tax rate based on product categories and attributes
 * @param {Object} product - Product object
 * @returns {number} Tax rate as percentage
 */
function getTaxRate(product) {
    if (!product) return TAX_RATES.STANDARD;
    const categories = (product.categories_tags || []).map(cat => cat.toLowerCase());
    const productName = (product.product_name || '').toLowerCase();
    const brand = (product.brands || '').toLowerCase();

    const alcoholKeywords = [
        'alcoholic', 'beer', 'wine', 'spirits', 'liqueur', 'champagne', 
        'whiskey', 'whisky', 'vodka', 'rum', 'gin', 'brandy', 'cognac',
        'aperitif', 'cocktail', 'cider'
    ];
    const isAlcoholic = categories.some(cat => 
        alcoholKeywords.some(keyword => cat.includes(keyword))
    ) || alcoholKeywords.some(keyword => 
        productName.includes(keyword) || brand.includes(keyword)
    );
    if (isAlcoholic) {
        return TAX_RATES.ALCOHOL;
    }
    // Par défaut 5.5%
    return TAX_RATES.STANDARD;
}

/**
 * Calculate tax amount based on price and product
 * @param {number} basePrice - Base price before tax (HT - Hors Taxes)
 * @param {Object} product - Product object
 * @returns {Object} Tax calculation details
 */
function calculateTax(basePrice, product) {
    if (!basePrice || basePrice <= 0) {
        return {
            priceHT: 0,
            taxRate: 0,
            taxAmount: 0,
            priceTTC: 0,
            taxType: 'none'
        };
    }
    
    const taxRate = product.taxRate !== undefined ? Number(product.taxRate) : getTaxRate(product);
    const taxAmount = Number((basePrice * (taxRate / 100)).toFixed(2));
    const priceTTC = Number((basePrice + taxAmount).toFixed(2));
    
    // Determine tax type for description
    let taxType = 'standard';
    if (taxRate === TAX_RATES.ALCOHOL) taxType = 'alcohol';
    else if (taxRate !== TAX_RATES.STANDARD) taxType = 'other';
    
    return {
        priceHT: Number(basePrice.toFixed(2)),        // Prix Hors Taxes (before tax)
        taxRate: taxRate,                             // Tax rate percentage
        taxAmount: taxAmount,                         // Tax amount in currency
        priceTTC: priceTTC,                          // Prix Toutes Taxes Comprises (final price)
        taxType: taxType
    };
}

/**
 * Get tax information for display purposes
 * @param {Object} product - Product object
 * @returns {Object} Tax information
 */
function getTaxInfo(product) {
    const taxRate = getTaxRate(product);
    
    return {
        rate: taxRate,
        description: getTaxDescription(taxRate),
        type: taxRate === TAX_RATES.ALCOHOL ? 'alcohol' : 
              taxRate === TAX_RATES.STANDARD ? 'standard' : 'other'
    };
}

/**
 * Get human-readable tax description
 * @param {number} taxRate - Tax rate percentage
 * @returns {string} Tax description
 */
function getTaxDescription(taxRate) {
    switch (taxRate) {
        case TAX_RATES.ALCOHOL:
            return 'Alcool (20%)';
        case TAX_RATES.STANDARD:
            return 'Standard (5.5%)';
        default:
            return `Autre (${taxRate}%)`;
    }
}

/**
 * Calculate total for multiple products with tax
 * @param {Array} products - Array of products with quantities
 * @returns {Object} Total calculation with tax breakdown
 */
function calculateCartTotal(products) {
    let totalPriceHT = 0;
    let totalTaxAmount = 0;
    let totalPriceTTC = 0;
    const taxBreakdown = {};

    products.forEach(item => {
        const { product, quantity = 1 } = item;
        // Utilise les valeurs déjà calculées si présentes
        const itemPriceHT = (product.priceHT || product.basePrice || 0) * quantity;
        const itemPrice = (product.price || (itemPriceHT + (product.taxAmount || 0))) * quantity; // changed from priceTTC
        const itemTaxAmount = (product.taxAmount || 0) * quantity;
        totalPriceHT += itemPriceHT;
        totalTaxAmount += itemTaxAmount;
        totalPriceTTC += itemPrice;

        const taxType = product.taxType || 'standard';
        const taxRate = product.taxRate || 5.5;
        if (!taxBreakdown[taxType]) {
            taxBreakdown[taxType] = {
                rate: taxRate,
                amount: 0,
                description: getTaxDescription(taxRate)
            };
        }
        taxBreakdown[taxType].amount += itemTaxAmount;
    });

    return {
        priceHT: Number(totalPriceHT.toFixed(2)),
        totalTax: Number(totalTaxAmount.toFixed(2)),
        priceTTC: Number(totalPriceTTC.toFixed(2)),
        taxBreakdown: taxBreakdown
    };
}

module.exports = {
    TAX_RATES,
    getTaxRate,
    calculateTax,
    getTaxInfo,
    getTaxDescription,
    calculateCartTotal
};