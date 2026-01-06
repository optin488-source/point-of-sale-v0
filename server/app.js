const express = require("express");
const axios = require("axios");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const fs = require('fs').promises;
const path = require('path');
require("dotenv").config();
const { calculateTax, getTaxInfo, calculateCartTotal } = require('./tax');

// Helper to calculate HT from TTC and taxRate
function calculateHTFromTTC(ttc, taxRate) {
    const rate = Number(taxRate) / 100;
    return Number((ttc / (1 + rate)).toFixed(2));
}

function getTaxType(rate) {
    if (Number(rate) === 5.5) return 'Alimentaire';
    if (Number(rate) === 20) return 'Standard';
    return 'Autre';
}

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use(limiter);

// Database paths
const dbFolderPath = path.join(__dirname, 'database');
const productsDbPath = path.join(dbFolderPath, 'products.json');

// Initialize database
async function initializeDatabase() {
    try {
        await fs.mkdir(dbFolderPath, { recursive: true });
        try {
            await fs.access(productsDbPath);
        } catch {
            // If products.json doesn't exist, create it with empty array
            await fs.writeFile(productsDbPath, JSON.stringify([], null, 2), 'utf-8');
        }
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
}

// Database operations
async function getProductsDb() {
    try {
        const data = await fs.readFile(productsDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

async function saveProductsDb(products) {
    await fs.writeFile(productsDbPath, JSON.stringify(products, null, 2), 'utf-8');
}

async function findProductByBarcode(barcode) {
    const products = await getProductsDb();
    return products.find(p => p.barcode === barcode);
}

async function addProductToDb(product) {
    const products = await getProductsDb();
    products.push(product);
    await saveProductsDb(products);
    return product;
}

// Replace calculatePrice with calculateBasePrice
const calculateBasePrice = (product) => {
    let basePrice = 1.00;
    if (!product) return basePrice;
    const categories = (product.categories_tags || []).map(cat => cat.toLowerCase());
    const productName = (product.product_name || '').toLowerCase();
    const brand = (product.brands || '').toLowerCase();
    if (categories.some(cat => cat.includes('beverage') || cat.includes('juice')) || 
        productName.includes('juice')) {
        basePrice = 2.00;
    } else if (categories.some(cat => cat.includes('snack'))) {
        basePrice = 1.75;
    } else if (categories.some(cat => cat.includes('dairy'))) {
        basePrice = 2.50;
    } else if (categories.some(cat => cat.includes('meat'))) {
        basePrice = 4.00;
    }
    if (brand.includes('coca-cola') || productName.includes('coca-cola')) {
        basePrice = 1.50;
    } else if (brand.includes('pepsi') || productName.includes('pepsi')) {
        basePrice = 1.40;
    }
    if (productName.includes('organic') || categories.some(cat => cat.includes('organic'))) {
        basePrice *= 1.2;
    }
    return Number(basePrice.toFixed(2));
};

// Routes
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        timestamp: new Date().toISOString()
    });
});

// Main product endpoint with database integration
app.get("/api/product/:barcode", async (req, res) => {
    const { barcode } = req.params;
    
    if (!barcode || barcode.length < 8) {
        return res.status(400).json({
            status: "error",
            message: "Invalid barcode format"
        });
    }
    
    try {
        const localProduct = await findProductByBarcode(barcode);
        if (localProduct) {
            // Utilise les valeurs déjà calculées si présentes
            return res.status(200).json({
                status: "success",
                source: "local_db",
                product: {
                    ...localProduct
                },
                timestamp: new Date().toISOString()
            });
        }
        
        // If not found locally, fetch from OpenFoodFacts
        const openFoodFactsUrl = `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`;
        const response = await axios.get(openFoodFactsUrl, {
            timeout: 5000
        });
        
        if (response.data.status === 0) {
            return res.status(404).json({
                status: "error",
                message: "Product not found"
            });
        }
        
        const product = response.data.product;
        const priceHT = calculateBasePrice(product);
        const taxInfo = calculateTax(priceHT, product);
        const newProduct = {
            barcode,
            product_name: product.product_name || '',
            brands: product.brands || '',
            quantity: product.quantity || '',
            categories_tags: product.categories_tags || [],
            nutriscore_grade: product.nutriscore_grade,
            nutriscore_score: product.nutriscore_score,
            priceHT: taxInfo.priceHT,
            price: taxInfo.priceTTC, // changed from priceTTC
            taxRate: taxInfo.taxRate,
            taxAmount: taxInfo.taxAmount,
            taxType: taxInfo.taxType,
            added_to_db_at: new Date().toISOString(),
            last_updated: new Date().toISOString()
        };
        
        // Save to local database
        await addProductToDb(newProduct);
        
        res.status(200).json({
            status: "success",
            source: "openfoodfacts",
            product: newProduct,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error("Error processing product request:", error.message);
        
        if (error.code === 'ECONNABORTED') {
            return res.status(504).json({
                status: "error",
                message: "Request timeout"
            });
        }
        
        res.status(500).json({
            status: "error",
            message: "Failed to fetch product data"
        });
    }
});

// New endpoint to view all local products
app.get("/api/local-products", async (req, res) => {
    try {
        const products = await getProductsDb();
        // Ne recalcule pas, renvoie les valeurs stockées
        res.status(200).json({
            status: "success",
            count: products.length,
            products: products
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve local products"
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        status: "error",
        message: "Something went wrong!",
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// POST - Add new product manually (price is TTC, taxRate selectable)
app.post("/api/products", async (req, res) => {
    try {
        const product = req.body;
        if (!product.barcode || !product.product_name || !product.price) {
            return res.status(400).json({
                status: "error",
                message: "Missing required fields"
            });
        }
        let taxRate = product.taxRate !== undefined ? Number(product.taxRate) : 5.5;
        if (taxRate !== 5.5 && taxRate !== 20) {
            taxRate = Number(product.taxRate);
        }
        const price = Number(product.price); // already using 'price'
        const priceHT = calculateHTFromTTC(price, taxRate);
        const taxAmount = Number((price - priceHT).toFixed(2));
        const taxType = getTaxType(taxRate);

        const existingProduct = await findProductByBarcode(product.barcode);
        if (existingProduct) {
            return res.status(409).json({
                status: "error",
                message: "Product with this barcode already exists"
            });
        }

        const newProduct = await addProductToDb({
            ...product,
            price,
            priceHT,
            taxRate,
            taxAmount,
            taxType,
            added_to_db_at: new Date().toISOString(),
            last_updated: new Date().toISOString()
        });

        res.status(201).json({
            status: "success",
            product: newProduct
        });
    } catch (error) {
        console.error("Error adding product:", error);
        res.status(500).json({
            status: "error",
            message: "Failed to add product"
        });
    }
});

// PATCH - Update product price (price is TTC, taxRate selectable)
app.patch("/api/products/:barcode", async (req, res) => {
    try {
        const { barcode } = req.params;
        const { price, taxRate } = req.body;
        if (!price || isNaN(price) || price <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Invalid price"
            });
        }
        const products = await getProductsDb();
        const productIndex = products.findIndex(p => p.barcode === barcode);
        if (productIndex === -1) {
            return res.status(404).json({
                status: "error",
                message: "Product not found"
            });
        }
        let rate = taxRate !== undefined ? Number(taxRate) : 5.5;
        if (rate !== 5.5 && rate !== 20) {
            rate = Number(taxRate);
        }
        const priceNum = Number(price); // already using 'price'
        const priceHT = calculateHTFromTTC(priceNum, rate);
        const taxAmount = Number((priceNum - priceHT).toFixed(2));
        const taxType = getTaxType(rate);

        products[productIndex] = {
            ...products[productIndex],
            price: priceNum,
            priceHT,
            taxRate: rate,
            taxAmount,
            taxType,
            last_updated: new Date().toISOString()
        };

        await saveProductsDb(products);

        res.status(200).json({
            status: "success",
            product: products[productIndex]
        });
    } catch (error) {
        console.error("Error updating product price:", error);
        res.status(500).json({
            status: "error",
            message: "Failed to update product price"
        });
    }
});

// DELETE - Remove product
app.delete("/api/products/:barcode", async (req, res) => {
    try {
        const { barcode } = req.params;
        const products = await getProductsDb();
        const filteredProducts = products.filter(p => p.barcode !== barcode);

        if (filteredProducts.length === products.length) {
            return res.status(404).json({
                status: "error",
                message: "Product not found"
            });
        }

        await saveProductsDb(filteredProducts);

        res.status(200).json({
            status: "success",
            message: "Product deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting product:", error);
        res.status(500).json({
            status: "error",
            message: "Failed to delete product"
        });
    }
});

// POST - Calculate cart total with tax breakdown
app.post("/api/cart/calculate", async (req, res) => {
    try {
        const { cart } = req.body; // cart: [{ barcode, quantity }]
        if (!Array.isArray(cart)) {
            return res.status(400).json({
                status: "error",
                message: "Cart must be an array"
            });
        }
        const products = await getProductsDb();
        const cartProducts = cart.map(item => {
            const product = products.find(p => p.barcode === item.barcode);
            if (!product) return null;
            return {
                product,
                quantity: item.quantity
            };
        }).filter(Boolean);
        const cartTotal = calculateCartTotal(cartProducts);
        res.status(200).json({
            status: "success",
            cartTotal
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Failed to calculate cart total"
        });
    }
});

// Initialize database and start server
const PORT = process.env.PORT || 3001;
initializeDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
        console.log(`Health check available at http://localhost:${PORT}/health`);
        console.log(`Database location: ${dbFolderPath}`);
    });
}).catch(console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    process.exit(0);
});