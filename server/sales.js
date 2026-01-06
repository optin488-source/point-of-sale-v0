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
const salesDbPath = path.join(dbFolderPath, 'sales.json');

// Initialize database
async function initializeDatabase() {
    try {
        await fs.mkdir(dbFolderPath, { recursive: true });
        try {
            await fs.access(salesDbPath);
        } catch {
            await fs.writeFile(salesDbPath, JSON.stringify([], null, 2), 'utf-8');
        }
        console.log('Sales database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize sales database:', error);
        process.exit(1);
    }
}

// Database operations
async function getSalesDb() {
    try {
        const data = await fs.readFile(salesDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading sales database:', error);
        return [];
    }
}

async function saveSalesDb(sales) {
    try {
        await fs.writeFile(salesDbPath, JSON.stringify(sales, null, 2), 'utf-8');
    } catch (error) {
        console.error('Error saving to sales database:', error);
        throw error;
    }
}

async function addSaleToDb(sale) {
    const sales = await getSalesDb();
    const newSale = {
        ...sale,
        id: Date.now().toString(),
        timestamp: new Date().toISOString()
    };
    sales.push(newSale);
    await saveSalesDb(sales);
    return newSale;
}

// Input validation
function validateSaleData(data) {
    const { products, total, paymentMethod } = data;
    
    if (typeof total !== 'number' || isNaN(total) || total <= 0) {
        return { isValid: false, message: 'Invalid total amount' };
    }
    
    if (!Array.isArray(products) || products.length === 0) {
        return { isValid: false, message: 'Products array is required' };
    }
    
    if (typeof paymentMethod !== 'string' || !paymentMethod) {
        return { isValid: false, message: 'Payment method is required' };
    }

    // Validate each product
    const invalidProduct = products.find(product => 
        !product.barcode || 
        typeof product.quantity !== 'number' || 
        typeof product.price !== 'number'
    );

    if (invalidProduct) {
        return { isValid: false, message: 'Invalid product data' };
    }
    
    return { isValid: true };
}

// Routes
app.get("/", (req, res) => {
    res.json({ message: "Sales API is running" });
});

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        timestamp: new Date().toISOString()
    });
});

// Create new sale
app.post("/api/sales", async (req, res) => {
    try {
        console.log('Received sale data:', req.body);
        
        const validation = validateSaleData(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                status: "error",
                message: validation.message
            });
        }

        const sale = await addSaleToDb(req.body);

        res.status(201).json({
            status: "success",
            data: sale
        });
    } catch (error) {
        console.error('Error creating sale:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to create sale"
        });
    }
});

// Get all sales
app.get("/api/sales", async (req, res) => {
    try {
        const sales = await getSalesDb();
        res.status(200).json({
            status: "success",
            data: sales
        });
    } catch (error) {
        console.error('Error fetching sales:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve sales"
        });
    }
});

// Get today's sales
app.get("/api/sales/today", async (req, res) => {
    try {
        const allSales = await getSalesDb();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todaySales = allSales.filter(sale => {
            const saleDate = new Date(sale.timestamp);
            saleDate.setHours(0, 0, 0, 0);
            return saleDate.getTime() === today.getTime();
        });

        const totalRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);

        res.status(200).json({
            status: "success",
            data: {
                sales: todaySales,
                totalRevenue,
                count: todaySales.length
            }
        });
    } catch (error) {
        console.error('Error fetching today\'s sales:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve today's sales"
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

// Initialize database and start server
const PORT = 3002;
initializeDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Sales server is running on port ${PORT}`);
        console.log(`Health check available at http://localhost:${PORT}/health`);
        console.log(`Database location: ${dbFolderPath}`);
    });
}).catch(console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});