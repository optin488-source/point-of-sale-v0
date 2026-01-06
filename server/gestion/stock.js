const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const fs = require('fs').promises;
const path = require('path');
require("dotenv").config();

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
const stockDbPath = path.join(dbFolderPath, 'stock.json');
const salesDbPath = path.join(dbFolderPath, 'sales.json');
const stockMovementsPath = path.join(dbFolderPath, 'stock_movements.json');

// Initialize databases
async function initializeDatabases() {
    try {
        await fs.mkdir(dbFolderPath, { recursive: true });
        
        // Initialize stock database
        try {
            await fs.access(stockDbPath);
        } catch {
            await fs.writeFile(stockDbPath, JSON.stringify([], null, 2), 'utf-8');
        }
        
        // Initialize stock movements database
        try {
            await fs.access(stockMovementsPath);
        } catch {
            await fs.writeFile(stockMovementsPath, JSON.stringify([], null, 2), 'utf-8');
        }
        
        console.log('Stock databases initialized successfully');
    } catch (error) {
        console.error('Failed to initialize stock databases:', error);
        process.exit(1);
    }
}

// Database operations
async function getStockDb() {
    try {
        const data = await fs.readFile(stockDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading stock database:', error);
        return [];
    }
}

async function saveStockDb(stock) {
    try {
        await fs.writeFile(stockDbPath, JSON.stringify(stock, null, 2), 'utf-8');
    } catch (error) {
        console.error('Error saving to stock database:', error);
        throw error;
    }
}

async function getSalesDb() {
    try {
        const data = await fs.readFile(salesDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading sales database:', error);
        return [];
    }
}

async function getStockMovements() {
    try {
        const data = await fs.readFile(stockMovementsPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading stock movements:', error);
        return [];
    }
}

async function saveStockMovements(movements) {
    try {
        await fs.writeFile(stockMovementsPath, JSON.stringify(movements, null, 2), 'utf-8');
    } catch (error) {
        console.error('Error saving stock movements:', error);
        throw error;
    }
}

// Stock movement logging
async function logStockMovement(barcode, type, quantity, reason, oldStock, newStock) {
    const movements = await getStockMovements();
    const movement = {
        id: Date.now().toString(),
        barcode,
        type, // 'in', 'out', 'adjustment'
        quantity,
        reason,
        oldStock,
        newStock,
        timestamp: new Date().toISOString()
    };
    movements.push(movement);
    await saveStockMovements(movements);
    return movement;
}

// Product management
async function addOrUpdateProduct(productData) {
    const stock = await getStockDb();
    const existingIndex = stock.findIndex(item => item.barcode === productData.barcode);
    
    if (existingIndex !== -1) {
        // Update existing product
        const oldProduct = stock[existingIndex];
        stock[existingIndex] = {
            ...oldProduct,
            ...productData,
            lastUpdated: new Date().toISOString()
        };
        
        // Log stock movement if quantity changed
        if (oldProduct.quantity !== productData.quantity) {
            await logStockMovement(
                productData.barcode,
                'adjustment',
                productData.quantity - oldProduct.quantity,
                'Product update',
                oldProduct.quantity,
                productData.quantity
            );
        }
    } else {
        // Add new product
        const newProduct = {
            ...productData,
            id: Date.now().toString(),
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };
        stock.push(newProduct);
        
        // Log initial stock
        await logStockMovement(
            productData.barcode,
            'in',
            productData.quantity || 0,
            'Initial stock',
            0,
            productData.quantity || 0
        );
    }
    
    await saveStockDb(stock);
    return stock.find(item => item.barcode === productData.barcode);
}

// Stock adjustment
async function adjustStock(barcode, quantity, reason = 'Manual adjustment') {
    const stock = await getStockDb();
    const productIndex = stock.findIndex(item => item.barcode === barcode);
    
    if (productIndex === -1) {
        throw new Error('Product not found');
    }
    
    const oldQuantity = stock[productIndex].quantity;
    const newQuantity = oldQuantity + quantity;
    
    if (newQuantity < 0) {
        throw new Error('Insufficient stock');
    }
    
    stock[productIndex].quantity = newQuantity;
    stock[productIndex].lastUpdated = new Date().toISOString();
    
    await saveStockDb(stock);
    
    // Log movement
    await logStockMovement(
        barcode,
        quantity > 0 ? 'in' : 'out',
        Math.abs(quantity),
        reason,
        oldQuantity,
        newQuantity
    );
    
    return stock[productIndex];
}

// Analyze sales data for stock insights
async function analyzeSalesData(days = 30) {
    const sales = await getSalesDb();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    const recentSales = sales.filter(sale => 
        new Date(sale.timestamp) >= cutoffDate && sale.products
    );
    
    const productStats = {};
    
    recentSales.forEach(sale => {
        sale.products.forEach(product => {
            if (!productStats[product.barcode]) {
                productStats[product.barcode] = {
                    barcode: product.barcode,
                    name: product.name || 'Unknown',
                    totalSold: 0,
                    totalRevenue: 0,
                    salesCount: 0,
                    averagePrice: 0
                };
            }
            
            productStats[product.barcode].totalSold += product.quantity;
            productStats[product.barcode].totalRevenue += (product.price * product.quantity);
            productStats[product.barcode].salesCount += 1;
        });
    });
    
    // Calculate averages and sort by popularity
    Object.values(productStats).forEach(stat => {
        stat.averagePrice = stat.totalRevenue / stat.totalSold;
        stat.dailyAverage = stat.totalSold / days;
    });
    
    return Object.values(productStats).sort((a, b) => b.totalSold - a.totalSold);
}

// Get stock alerts (low stock, overstocked, etc.)
async function getStockAlerts() {
    const stock = await getStockDb();
    const salesStats = await analyzeSalesData(30);
    const alerts = [];
    
    stock.forEach(product => {
        const salesStat = salesStats.find(stat => stat.barcode === product.barcode);
        const dailyAverage = salesStat ? salesStat.dailyAverage : 0;
        
        // Low stock alert
        if (product.minStock && product.quantity <= product.minStock) {
            alerts.push({
                type: 'low_stock',
                severity: 'high',
                barcode: product.barcode,
                name: product.name,
                currentStock: product.quantity,
                minStock: product.minStock,
                message: `Low stock: ${product.quantity} remaining (min: ${product.minStock})`
            });
        }
        
        // Out of stock
        if (product.quantity === 0) {
            alerts.push({
                type: 'out_of_stock',
                severity: 'critical',
                barcode: product.barcode,
                name: product.name,
                message: 'Product is out of stock'
            });
        }
        
        // Overstock alert
        if (product.maxStock && product.quantity >= product.maxStock) {
            alerts.push({
                type: 'overstock',
                severity: 'medium',
                barcode: product.barcode,
                name: product.name,
                currentStock: product.quantity,
                maxStock: product.maxStock,
                message: `Overstock: ${product.quantity} units (max: ${product.maxStock})`
            });
        }
        
        // Slow moving items (if daily average is very low)
        if (dailyAverage > 0 && dailyAverage < 0.1 && product.quantity > 10) {
            alerts.push({
                type: 'slow_moving',
                severity: 'low',
                barcode: product.barcode,
                name: product.name,
                dailyAverage: dailyAverage.toFixed(2),
                currentStock: product.quantity,
                message: `Slow moving item: ${dailyAverage.toFixed(2)} units/day average`
            });
        }
    });
    
    return alerts.sort((a, b) => {
        const severityOrder = { critical: 3, high: 2, medium: 1, low: 0 };
        return severityOrder[b.severity] - severityOrder[a.severity];
    });
}

// Input validation
function validateProductData(data) {
    const { barcode, name, quantity } = data;
    
    if (!barcode || typeof barcode !== 'string') {
        return { isValid: false, message: 'Barcode is required' };
    }
    
    if (!name || typeof name !== 'string') {
        return { isValid: false, message: 'Product name is required' };
    }
    
    if (typeof quantity !== 'number' || quantity < 0) {
        return { isValid: false, message: 'Valid quantity is required' };
    }
    
    return { isValid: true };
}

// Routes
app.get("/", (req, res) => {
    res.json({ message: "Stock Management API is running" });
});

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        timestamp: new Date().toISOString()
    });
});

// Get all products in stock
app.get("/api/stock", async (req, res) => {
    try {
        const stock = await getStockDb();
        res.status(200).json({
            status: "success",
            data: stock
        });
    } catch (error) {
        console.error('Error fetching stock:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve stock"
        });
    }
});

// Get product by barcode
app.get("/api/stock/:barcode", async (req, res) => {
    try {
        const stock = await getStockDb();
        const product = stock.find(item => item.barcode === req.params.barcode);
        
        if (!product) {
            return res.status(404).json({
                status: "error",
                message: "Product not found"
            });
        }
        
        res.status(200).json({
            status: "success",
            data: product
        });
    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve product"
        });
    }
});

// Add or update product
app.post("/api/stock", async (req, res) => {
    try {
        const validation = validateProductData(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                status: "error",
                message: validation.message
            });
        }
        
        const product = await addOrUpdateProduct(req.body);
        
        res.status(201).json({
            status: "success",
            data: product
        });
    } catch (error) {
        console.error('Error adding/updating product:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to add/update product"
        });
    }
});

// Adjust stock quantity
app.patch("/api/stock/:barcode/adjust", async (req, res) => {
    try {
        const { quantity, reason } = req.body;
        
        if (typeof quantity !== 'number') {
            return res.status(400).json({
                status: "error",
                message: "Valid quantity is required"
            });
        }
        
        const product = await adjustStock(req.params.barcode, quantity, reason);
        
        res.status(200).json({
            status: "success",
            data: product
        });
    } catch (error) {
        console.error('Error adjusting stock:', error);
        res.status(400).json({
            status: "error",
            message: error.message
        });
    }
});

// Get stock movements history
app.get("/api/stock/movements", async (req, res) => {
    try {
        const movements = await getStockMovements();
        const { barcode, limit } = req.query;
        
        let filteredMovements = movements;
        
        if (barcode) {
            filteredMovements = movements.filter(m => m.barcode === barcode);
        }
        
        if (limit) {
            filteredMovements = filteredMovements.slice(-parseInt(limit));
        }
        
        res.status(200).json({
            status: "success",
            data: filteredMovements.reverse() // Most recent first
        });
    } catch (error) {
        console.error('Error fetching stock movements:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve stock movements"
        });
    }
});

// Get sales analytics
app.get("/api/analytics/sales", async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const analytics = await analyzeSalesData(days);
        
        res.status(200).json({
            status: "success",
            data: {
                period: `${days} days`,
                products: analytics
            }
        });
    } catch (error) {
        console.error('Error fetching sales analytics:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve sales analytics"
        });
    }
});

// Get stock alerts
app.get("/api/stock/alerts", async (req, res) => {
    try {
        const alerts = await getStockAlerts();
        
        res.status(200).json({
            status: "success",
            data: alerts
        });
    } catch (error) {
        console.error('Error fetching stock alerts:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve stock alerts"
        });
    }
});

// Get dashboard summary
app.get("/api/dashboard", async (req, res) => {
    try {
        const stock = await getStockDb();
        const alerts = await getStockAlerts();
        const salesStats = await analyzeSalesData(7); // Last 7 days
        
        const summary = {
            totalProducts: stock.length,
            outOfStock: stock.filter(p => p.quantity === 0).length,
            lowStock: alerts.filter(a => a.type === 'low_stock').length,
            totalAlerts: alerts.length,
            topSellingProducts: salesStats.slice(0, 5),
            totalStockValue: stock.reduce((sum, p) => sum + (p.quantity * (p.price || 0)), 0)
        };
        
        res.status(200).json({
            status: "success",
            data: summary
        });
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve dashboard data"
        });
    }
});

// Delete product
app.delete("/api/stock/:barcode", async (req, res) => {
    try {
        const stock = await getStockDb();
        const productIndex = stock.findIndex(item => item.barcode === req.params.barcode);
        
        if (productIndex === -1) {
            return res.status(404).json({
                status: "error",
                message: "Product not found"
            });
        }
        
        const deletedProduct = stock[productIndex];
        stock.splice(productIndex, 1);
        await saveStockDb(stock);
        
        // Log deletion
        await logStockMovement(
            req.params.barcode,
            'out',
            deletedProduct.quantity,
            'Product deleted',
            deletedProduct.quantity,
            0
        );
        
        res.status(200).json({
            status: "success",
            message: "Product deleted successfully",
            data: deletedProduct
        });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to delete product"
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

// Initialize databases and start server
const PORT = 3003;
initializeDatabases().then(() => {
    app.listen(PORT, () => {
        console.log(`Stock Management server is running on port ${PORT}`);
        console.log(`Health check available at http://localhost:${PORT}/health`);
        console.log(`Database location: ${dbFolderPath}`);
        console.log('');
        console.log('Available endpoints:');
        console.log(`GET  /api/stock                    - Get all products`);
        console.log(`GET  /api/stock/:barcode           - Get specific product`);
        console.log(`POST /api/stock                    - Add/update product`);
        console.log(`PATCH /api/stock/:barcode/adjust   - Adjust stock quantity`);
        console.log(`GET  /api/stock/movements          - Get stock movements`);
        console.log(`GET  /api/analytics/sales          - Get sales analytics`);
        console.log(`GET  /api/stock/alerts             - Get stock alerts`);
        console.log(`GET  /api/dashboard                - Get dashboard summary`);
        console.log(`DELETE /api/stock/:barcode         - Delete product`);
    });
}).catch(console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    process.exit(0);
});