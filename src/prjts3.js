// Additional database paths
const salesDbPath = path.join(dbFolderPath, 'sales.json');
const cartsDbPath = path.join(dbFolderPath, 'carts.json');

// Constants
const TAX_RATE = 0.10; // 10% tax rate

// Initialize additional database files
async function initializeDatabase() {
    try {
        await fs.mkdir(dbFolderPath, { recursive: true });
        
        // Initialize all required database files
        const dbFiles = {
            [productsDbPath]: [],
            [salesDbPath]: [],
            [cartsDbPath]: []
        };

        for (const [filePath, defaultContent] of Object.entries(dbFiles)) {
            try {
                await fs.access(filePath);
            } catch {
                await fs.writeFile(filePath, JSON.stringify(defaultContent, null, 2), 'utf-8');
            }
        }
        
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
}

// Database operations for sales and carts
async function getSalesDb() {
    try {
        const data = await fs.readFile(salesDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

async function getCartsDb() {
    try {
        const data = await fs.readFile(cartsDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

async function saveCartsDb(carts) {
    await fs.writeFile(cartsDbPath, JSON.stringify(carts, null, 2), 'utf-8');
}

async function saveSalesDb(sales) {
    await fs.writeFile(salesDbPath, JSON.stringify(sales, null, 2), 'utf-8');
}

// Cart Management Endpoints
app.post("/api/cart/create", async (req, res) => {
    try {
        const carts = await getCartsDb();
        const newCart = {
            id: Date.now().toString(),
            clientNumber: carts.length + 1,
            items: [],
            status: 'active',
            created_at: new Date().toISOString()
        };
        
        carts.push(newCart);
        await saveCartsDb(carts);
        
        res.status(201).json({
            status: "success",
            cart: newCart
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Failed to create cart"
        });
    }
});

app.post("/api/cart/:cartId/add", async (req, res) => {
    try {
        const { cartId } = req.params;
        const { barcode, quantity } = req.body;
        
        if (!barcode || !quantity || quantity < 1) {
            return res.status(400).json({
                status: "error",
                message: "Invalid product data"
            });
        }
        
        const product = await findProductByBarcode(barcode);
        if (!product) {
            return res.status(404).json({
                status: "error",
                message: "Product not found"
            });
        }
        
        const carts = await getCartsDb();
        const cartIndex = carts.findIndex(c => c.id === cartId);
        
        if (cartIndex === -1) {
            return res.status(404).json({
                status: "error",
                message: "Cart not found"
            });
        }
        
        const cart = carts[cartIndex];
        const existingItem = cart.items.find(item => item.barcode === barcode);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.items.push({
                barcode,
                product_name: product.product_name,
                price: product.price,
                quantity
            });
        }
        
        await saveCartsDb(carts);
        
        res.status(200).json({
            status: "success",
            cart
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Failed to add item to cart"
        });
    }
});

app.post("/api/cart/:cartId/checkout", async (req, res) => {
    try {
        const { cartId } = req.params;
        const carts = await getCartsDb();
        const cartIndex = carts.findIndex(c => c.id === cartId);
        
        if (cartIndex === -1) {
            return res.status(404).json({
                status: "error",
                message: "Cart not found"
            });
        }
        
        const cart = carts[cartIndex];
        if (cart.status !== 'active') {
            return res.status(400).json({
                status: "error",
                message: "Cart is not active"
            });
        }
        
        // Calculate totals
        const subtotal = cart.items.reduce((sum, item) => 
            sum + (item.price * item.quantity), 0);
        const tax = subtotal * TAX_RATE;
        const total = subtotal + tax;
        
        // Create sale record
        const sale = {
            id: Date.now().toString(),
            cart_id: cartId,
            client_number: cart.clientNumber,
            items: cart.items,
            subtotal,
            tax,
            total,
            timestamp: new Date().toISOString()
        };
        
        // Update databases
        const sales = await getSalesDb();
        sales.push(sale);
        await saveSalesDb(sales);
        
        cart.status = 'completed';
        await saveCartsDb(carts);
        
        res.status(200).json({
            status: "success",
            sale
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Failed to process checkout"
        });
    }
});

// Dashboard Endpoints
app.get("/api/dashboard/daily", async (req, res) => {
    try {
        const sales = await getSalesDb();
        const today = new Date().toISOString().split('T')[0];
        
        // Filter today's sales
        const todaySales = sales.filter(sale => 
            sale.timestamp.startsWith(today));
        
        // Calculate metrics
        const dailyStats = {
            total_sales: todaySales.length,
            total_revenue: todaySales.reduce((sum, sale) => sum + sale.total, 0),
            total_tax: todaySales.reduce((sum, sale) => sum + sale.tax, 0),
            clients_served: todaySales.length,
            timestamp: new Date().toISOString()
        };
        
        // Calculate best-selling products
        const productSales = {};
        todaySales.forEach(sale => {
            sale.items.forEach(item => {
                if (!productSales[item.barcode]) {
                    productSales[item.barcode] = {
                        product_name: item.product_name,
                        quantity: 0,
                        revenue: 0
                    };
                }
                productSales[item.barcode].quantity += item.quantity;
                productSales[item.barcode].revenue += item.price * item.quantity;
            });
        });
        
        const bestSellers = Object.entries(productSales)
            .map(([barcode, data]) => ({
                barcode,
                ...data
            }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);
        
        res.status(200).json({
            status: "success",
            data: {
                ...dailyStats,
                best_sellers: bestSellers,
                recent_sales: todaySales.slice(-10).reverse()
            }
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Failed to fetch dashboard data"
        });
    }
});