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
const predictionsDbPath = path.join(dbFolderPath, 'stock_predictions.json');

// Initialize databases
async function initializeDatabases() {
    try {
        await fs.mkdir(dbFolderPath, { recursive: true });
        
        // Initialize predictions database
        try {
            await fs.access(predictionsDbPath);
        } catch {
            await fs.writeFile(predictionsDbPath, JSON.stringify({
                lastAnalysis: null,
                predictions: []
            }, null, 2), 'utf-8');
        }
        
        console.log('Stock prediction databases initialized successfully');
    } catch (error) {
        console.error('Failed to initialize databases:', error);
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

async function getPredictionsDb() {
    try {
        const data = await fs.readFile(predictionsDbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading predictions database:', error);
        return { lastAnalysis: null, predictions: [] };
    }
}

async function savePredictionsDb(data) {
    try {
        await fs.writeFile(predictionsDbPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
        console.error('Error saving predictions database:', error);
        throw error;
    }
}

// Analyse des tendances de vente par produit
function analyzeSalesTrends(sales, daysBack = 30) {
    const now = new Date();
    const cutoffDate = new Date(now.getTime() - (daysBack * 24 * 60 * 60 * 1000));
    
    // Filtrer les ventes récentes avec des produits
    const recentSales = sales.filter(sale => {
        const saleDate = new Date(sale.timestamp);
        return saleDate >= cutoffDate && sale.products && Array.isArray(sale.products);
    });
    
    const productData = {};
    
    // Analyser chaque vente
    recentSales.forEach(sale => {
        const saleDate = new Date(sale.timestamp);
        const dayOfWeek = saleDate.getDay(); // 0 = dimanche, 6 = samedi
        const hour = saleDate.getHours();
        
        sale.products.forEach(product => {
            const barcode = product.barcode;
            
            if (!productData[barcode]) {
                productData[barcode] = {
                    barcode,
                    name: product.name || `Produit ${barcode}`,
                    price: product.price || 0,
                    totalSold: 0,
                    totalRevenue: 0,
                    salesCount: 0,
                    dailySales: {},
                    weeklyPattern: Array(7).fill(0),
                    hourlyPattern: Array(24).fill(0),
                    salesDates: []
                };
            }
            
            const data = productData[barcode];
            data.totalSold += product.quantity;
            data.totalRevenue += (product.price * product.quantity);
            data.salesCount += 1;
            data.weeklyPattern[dayOfWeek] += product.quantity;
            data.hourlyPattern[hour] += product.quantity;
            data.salesDates.push(saleDate);
            
            // Ventes par jour
            const dayKey = saleDate.toISOString().split('T')[0];
            data.dailySales[dayKey] = (data.dailySales[dayKey] || 0) + product.quantity;
        });
    });
    
    return productData;
}

// Calcul des métriques de performance
function calculateMetrics(productData, daysAnalyzed) {
    const metrics = {};
    
    Object.keys(productData).forEach(barcode => {
        const data = productData[barcode];
        const dailyAverage = data.totalSold / daysAnalyzed;
        const weeklyAverage = dailyAverage * 7;
        
        // Calcul de la variance pour mesurer la régularité
        const dailySalesValues = Object.values(data.dailySales);
        const variance = dailySalesValues.length > 1 ? 
            dailySalesValues.reduce((sum, val) => sum + Math.pow(val - dailyAverage, 2), 0) / dailySalesValues.length : 0;
        const volatility = Math.sqrt(variance);
        
        // Détection de tendance (croissante/décroissante)
        const trend = calculateTrend(data.salesDates, data.dailySales);
        
        // Score de popularité (basé sur fréquence et régularité)
        const popularityScore = (data.salesCount / daysAnalyzed) * (1 - (volatility / (dailyAverage + 1)));
        
        metrics[barcode] = {
            ...data,
            dailyAverage,
            weeklyAverage,
            volatility,
            trend,
            popularityScore: Math.max(0, popularityScore),
            daysAnalyzed
        };
    });
    
    return metrics;
}

// Calcul de tendance simple
function calculateTrend(salesDates, dailySales) {
    const sortedDates = Object.keys(dailySales).sort();
    if (sortedDates.length < 3) return 'stable';
    
    const firstHalf = sortedDates.slice(0, Math.floor(sortedDates.length / 2));
    const secondHalf = sortedDates.slice(Math.floor(sortedDates.length / 2));
    
    const firstHalfAvg = firstHalf.reduce((sum, date) => sum + dailySales[date], 0) / firstHalf.length;
    const secondHalfAvg = secondHalf.reduce((sum, date) => sum + dailySales[date], 0) / secondHalf.length;
    
    const changePercent = ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100;
    
    if (changePercent > 20) return 'croissante';
    if (changePercent < -20) return 'décroissante';
    return 'stable';
}

// Prédiction des besoins de stock
function predictStockNeeds(metrics, predictionDays = 14) {
    const predictions = [];
    
    Object.values(metrics).forEach(product => {
        // Ajustement basé sur la tendance
        let trendMultiplier = 1;
        if (product.trend === 'croissante') trendMultiplier = 1.3;
        if (product.trend === 'décroissante') trendMultiplier = 0.7;
        
        // Ajustement basé sur la volatilité (plus de stock de sécurité si volatile)
        const volatilityBuffer = 1 + (product.volatility / product.dailyAverage * 0.5);
        
        // Prédiction de base
        const basePrediction = product.dailyAverage * predictionDays;
        
        // Prédiction ajustée
        const adjustedPrediction = basePrediction * trendMultiplier * volatilityBuffer;
        
        // Stock de sécurité (minimum 3 jours de ventes moyennes)
        const safetyStock = Math.max(product.dailyAverage * 3, 5);
        
        // Quantité recommandée à commander
        const recommendedOrder = Math.ceil(adjustedPrediction + safetyStock);
        
        // Calcul du niveau d'urgence
        let urgency = 'low';
        if (product.popularityScore > 2) urgency = 'high';
        else if (product.popularityScore > 1) urgency = 'medium';
        
        // Calcul du ROI potentiel
        const potentialRevenue = recommendedOrder * product.price;
        const investmentReturn = (product.totalRevenue / product.daysAnalyzed) * predictionDays;
        
        predictions.push({
            barcode: product.barcode,
            name: product.name,
            currentMetrics: {
                dailyAverage: Math.round(product.dailyAverage * 100) / 100,
                weeklyAverage: Math.round(product.weeklyAverage * 100) / 100,
                totalSold: product.totalSold,
                trend: product.trend,
                volatility: Math.round(product.volatility * 100) / 100,
                popularityScore: Math.round(product.popularityScore * 100) / 100
            },
            prediction: {
                periodDays: predictionDays,
                predictedSales: Math.ceil(adjustedPrediction),
                recommendedOrder,
                safetyStock: Math.ceil(safetyStock),
                urgency,
                confidence: Math.min(100, Math.max(20, 100 - (product.volatility / product.dailyAverage * 50)))
            },
            financial: {
                unitPrice: product.price,
                potentialRevenue: Math.round(potentialRevenue * 100) / 100,
                estimatedROI: Math.round((investmentReturn / potentialRevenue) * 100),
                averageDailyRevenue: Math.round((product.totalRevenue / product.daysAnalyzed) * 100) / 100
            },
            patterns: {
                bestDays: product.weeklyPattern.map((sales, day) => ({
                    day: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][day],
                    avgSales: Math.round(sales / (product.daysAnalyzed / 7) * 100) / 100
                })).sort((a, b) => b.avgSales - a.avgSales).slice(0, 3),
                
                bestHours: product.hourlyPattern.map((sales, hour) => ({
                    hour: `${hour}h`,
                    avgSales: Math.round(sales / product.daysAnalyzed * 100) / 100
                })).sort((a, b) => b.avgSales - a.avgSales).slice(0, 3)
            }
        });
    });
    
    // Trier par urgence et popularité
    return predictions.sort((a, b) => {
        const urgencyOrder = { high: 3, medium: 2, low: 1 };
        if (urgencyOrder[a.prediction.urgency] !== urgencyOrder[b.prediction.urgency]) {
            return urgencyOrder[b.prediction.urgency] - urgencyOrder[a.prediction.urgency];
        }
        return b.currentMetrics.popularityScore - a.currentMetrics.popularityScore;
    });
}

// Analyse complète et génération des prédictions
async function generateStockPredictions(daysToAnalyze = 30, predictionDays = 14) {
    try {
        const sales = await getSalesDb();
        
        if (sales.length === 0) {
            return {
                analysis: {
                    totalSales: 0,
                    productsAnalyzed: 0,
                    daysAnalyzed: daysToAnalyze,
                    predictionPeriod: predictionDays
                },
                predictions: [],
                summary: {
                    totalRecommendedInvestment: 0,
                    highPriorityItems: 0,
                    estimatedTotalRevenue: 0
                }
            };
        }
        
        // Analyse des tendances
        const productData = analyzeSalesTrends(sales, daysToAnalyze);
        const metrics = calculateMetrics(productData, daysToAnalyze);
        const predictions = predictStockNeeds(metrics, predictionDays);
        
        // Résumé global
        const summary = {
            totalRecommendedInvestment: predictions.reduce((sum, p) => sum + (p.prediction.recommendedOrder * p.financial.unitPrice), 0),
            highPriorityItems: predictions.filter(p => p.prediction.urgency === 'high').length,
            mediumPriorityItems: predictions.filter(p => p.prediction.urgency === 'medium').length,
            estimatedTotalRevenue: predictions.reduce((sum, p) => sum + p.financial.potentialRevenue, 0),
            averageConfidence: predictions.length > 0 ? predictions.reduce((sum, p) => sum + p.prediction.confidence, 0) / predictions.length : 0
        };
        
        const result = {
            analysis: {
                totalSales: sales.length,
                productsAnalyzed: Object.keys(productData).length,
                daysAnalyzed: daysToAnalyze,
                predictionPeriod: predictionDays,
                generatedAt: new Date().toISOString()
            },
            predictions,
            summary: {
                ...summary,
                totalRecommendedInvestment: Math.round(summary.totalRecommendedInvestment * 100) / 100,
                estimatedTotalRevenue: Math.round(summary.estimatedTotalRevenue * 100) / 100,
                averageConfidence: Math.round(summary.averageConfidence)
            }
        };
        
        // Sauvegarder les prédictions
        await savePredictionsDb({
            lastAnalysis: new Date().toISOString(),
            ...result
        });
        
        return result;
    } catch (error) {
        console.error('Error generating predictions:', error);
        throw error;
    }
}

// Routes
app.get("/", (req, res) => {
    res.json({ 
        message: "Système de Gestion de Stock Automatique",
        description: "Analyse les ventes pour prédire les besoins de stock"
    });
});

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        timestamp: new Date().toISOString()
    });
});

// Générer de nouvelles prédictions
app.post("/api/predictions/generate", async (req, res) => {
    try {
        const { daysToAnalyze = 30, predictionDays = 14 } = req.body;
        
        console.log(`Generating predictions: analyzing ${daysToAnalyze} days, predicting ${predictionDays} days`);
        
        const predictions = await generateStockPredictions(daysToAnalyze, predictionDays);
        
        res.status(200).json({
            status: "success",
            data: predictions
        });
    } catch (error) {
        console.error('Error generating predictions:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to generate predictions"
        });
    }
});

// Obtenir les dernières prédictions
app.get("/api/predictions", async (req, res) => {
    try {
        const data = await getPredictionsDb();
        
        if (!data.predictions || data.predictions.length === 0) {
            return res.status(200).json({
                status: "success",
                message: "No predictions available. Generate predictions first.",
                data: null
            });
        }
        
        res.status(200).json({
            status: "success",
            data: {
                lastAnalysis: data.lastAnalysis,
                analysis: data.analysis,
                predictions: data.predictions,
                summary: data.summary
            }
        });
    } catch (error) {
        console.error('Error fetching predictions:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve predictions"
        });
    }
});

// Obtenir les prédictions pour un produit spécifique
app.get("/api/predictions/:barcode", async (req, res) => {
    try {
        const data = await getPredictionsDb();
        const prediction = data.predictions?.find(p => p.barcode === req.params.barcode);
        
        if (!prediction) {
            return res.status(404).json({
                status: "error",
                message: "Prediction not found for this product"
            });
        }
        
        res.status(200).json({
            status: "success",
            data: prediction
        });
    } catch (error) {
        console.error('Error fetching product prediction:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve product prediction"
        });
    }
});

// Obtenir le résumé pour le dashboard
app.get("/api/dashboard", async (req, res) => {
    try {
        const data = await getPredictionsDb();
        
        if (!data.predictions) {
            return res.status(200).json({
                status: "success",
                data: {
                    message: "Aucune prédiction disponible. Générez d'abord les prédictions.",
                    needsGeneration: true
                }
            });
        }
        
        const highPriority = data.predictions.filter(p => p.prediction.urgency === 'high');
        const topProducts = data.predictions.slice(0, 10);
        
        res.status(200).json({
            status: "success",
            data: {
                lastAnalysis: data.lastAnalysis,
                summary: data.summary,
                alerts: {
                    highPriorityProducts: highPriority.length,
                    totalInvestmentNeeded: data.summary?.totalRecommendedInvestment || 0,
                    productsToOrder: data.predictions?.length || 0
                },
                topProducts: topProducts.map(p => ({
                    barcode: p.barcode,
                    name: p.name,
                    recommendedOrder: p.prediction.recommendedOrder,
                    urgency: p.prediction.urgency,
                    dailyAverage: p.currentMetrics.dailyAverage,
                    trend: p.currentMetrics.trend
                }))
            }
        });
    } catch (error) {
        console.error('Error fetching dashboard:', error);
        res.status(500).json({
            status: "error",
            message: "Failed to retrieve dashboard data"
        });
    }
});

// Obtenir les analyses de vente brutes
app.get("/api/analytics/sales", async (req, res) => {
    try {
        const daysBack = parseInt(req.query.days) || 30;
        const sales = await getSalesDb();
        const productData = analyzeSalesTrends(sales, daysBack);
        const metrics = calculateMetrics(productData, daysBack);
        
        res.status(200).json({
            status: "success",
            data: {
                period: `${daysBack} days`,
                totalSales: sales.length,
                productsAnalyzed: Object.keys(productData).length,
                metrics: Object.values(metrics).sort((a, b) => b.popularityScore - a.popularityScore)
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
        console.log(`Système de Gestion de Stock Automatique running on port ${PORT}`);
        console.log(`Health check: http://localhost:${PORT}/health`);
        console.log(`Database location: ${dbFolderPath}`);
        console.log('');
        console.log('🔍 Endpoints disponibles:');
        console.log(`POST /api/predictions/generate    - Générer nouvelles prédictions`);
        console.log(`GET  /api/predictions             - Obtenir les prédictions`);
        console.log(`GET  /api/predictions/:barcode    - Prédiction pour un produit`);
        console.log(`GET  /api/dashboard               - Résumé dashboard`);
        console.log(`GET  /api/analytics/sales         - Analyses de vente`);
        console.log('');
        console.log('💡 Usage: Démarrez par POST /api/predictions/generate');
    });
}).catch(console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    process.exit(0);
});