// action.js - Node.js Server for Action Logging
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware
app.use(cors());
app.use(express.json());

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
};

// Helper function to format terminal output
const formatLogForTerminal = (logData) => {
  const { timestamp, type, action, details, user } = logData;
  const time = new Date(timestamp).toLocaleTimeString();
  
  // Choose color and icon based on log type
  let color = colors.white;
  let icon = '📝';
  
  switch (type) {
    case 'info':
      color = colors.blue;
      icon = '🔵';
      break;
    case 'success':
      color = colors.green;
      icon = '✅';
      break;
    case 'warning':
      color = colors.yellow;
      icon = '⚠️';
      break;
    case 'error':
      color = colors.red;
      icon = '❌';
      break;
    case 'user':
      color = colors.cyan;
      icon = '👤';
      break;
  }

  // Format user info
  const userInfo = user ? `${user.username}(${user.role})` : 'Anonymous';
  
  // Format details
  const detailsStr = Object.keys(details).length > 0 ? 
    `\n    ${colors.dim}${JSON.stringify(details, null, 2).replace(/\n/g, '\n    ')}${colors.reset}` : '';

  return `${color}${icon} [${time}] ${colors.bright}${userInfo}${colors.reset}${color} - ${action}${colors.reset}${detailsStr}`;
};

// Helper function to save logs to file
const saveLogToFile = (logData) => {
  const logDir = path.join(__dirname, 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
  }

  const today = new Date().toISOString().split('T')[0];
  const logFile = path.join(logDir, `actions-${today}.log`);
  
  const logEntry = JSON.stringify(logData) + '\n';
  fs.appendFileSync(logFile, logEntry);
};

// Path for cart actions JSON file
const cartActionsFile = path.join(__dirname, 'logs', 'cart-actions.json');

// Helper to read cart actions from file
const readCartActions = () => {
  try {
    if (!fs.existsSync(cartActionsFile)) return [];
    const data = fs.readFileSync(cartActionsFile, 'utf8');
    return data ? JSON.parse(data) : [];
  } catch (err) {
    return [];
  }
};

// Helper to save a cart action to file
const saveCartAction = (cartAction) => {
  let actions = [];
  try {
    actions = readCartActions();
  } catch {}
  actions.push(cartAction);
  fs.writeFileSync(cartActionsFile, JSON.stringify(actions, null, 2), 'utf8');
};

// Store active sessions for real-time monitoring
const activeSessions = new Map();

// Store the latest cart actions per session
const latestCartActions = new Map();

// Helper function to get client info
const getClientInfo = (req) => ({
  ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
  userAgent: req.headers['user-agent'] || '',
  method: req.method,
  endpoint: req.originalUrl,
});

// API Routes
app.post('/api/actions/log', (req, res) => {
  const logData = req.body;

  // Add server timestamp and client info
  logData.serverTimestamp = new Date().toISOString();
  logData.clientInfo = getClientInfo(req);

  // Display in terminal (remove category)
  if (logData.action === 'cart_update') {
    // Only display timestamp, user, action
    const time = new Date(logData.timestamp).toLocaleTimeString();
    const userInfo = logData.user ? `${logData.user.username}(${logData.user.role})` : 'Anonymous';
    console.log(`${colors.green}[${time}] ${userInfo} - cart_update${colors.reset}`);
    // Display cart details
    console.log(JSON.stringify(logData.details, null, 2));
  } else {
    console.log(formatLogForTerminal(logData));
  }

  // Save to file
  try {
    saveLogToFile(logData);
  } catch (error) {
    console.error(`${colors.red}❌ Error saving log to file:${colors.reset}`, error.message);
  }

  // Save cart actions to dedicated file
  if (logData.action === 'cart_update') {
    saveCartAction({
      timestamp: logData.timestamp,
      user: logData.user,
      details: logData.details
    });
  }

  // Track active sessions
  if (logData.sessionId) {
    activeSessions.set(logData.sessionId, {
      lastActivity: new Date(),
      user: logData.user,
      clientInfo: logData.clientInfo,
    });

    // Track latest cart action for this session if relevant
    if (
      logData.action &&
      (
        logData.action.includes('cart') ||
        logData.action.includes('barcode_scan') ||
        logData.action === 'cart_update'
      )
    ) {
      latestCartActions.set(logData.sessionId, {
        timestamp: logData.timestamp,
        action: logData.action,
        details: logData.details,
        user: logData.user,
      });
    }
  }

  res.json({ success: true, received: logData.serverTimestamp });
});

// Get active sessions
app.get('/api/actions/sessions', (req, res) => {
  const sessions = Array.from(activeSessions.entries()).map(([sessionId, data]) => ({
    sessionId,
    ...data,
  }));

  // Log session list access
  const logData = {
    timestamp: new Date().toISOString(),
    type: 'info',
    action: 'get_sessions',
    details: { count: sessions.length },
    user: null,
    clientInfo: getClientInfo(req),
    serverTimestamp: new Date().toISOString(),
  };
  console.log(formatLogForTerminal(logData));
  try { saveLogToFile(logData); } catch {}

  res.json(sessions);
});

// Get logs for a specific date
app.get('/api/actions/logs/:date', (req, res) => {
  const { date } = req.params;
  const logFile = path.join(__dirname, 'logs', `actions-${date}.log`);

  // Log log file access
  const logData = {
    timestamp: new Date().toISOString(),
    type: 'info',
    action: 'get_logs',
    details: { date },
    user: null,
    clientInfo: getClientInfo(req),
    serverTimestamp: new Date().toISOString(),
  };
  console.log(formatLogForTerminal(logData));
  try { saveLogToFile(logData); } catch {}

  try {
    if (fs.existsSync(logFile)) {
      const logContent = fs.readFileSync(logFile, 'utf8');
      const logs = logContent.trim().split('\n').map(line => JSON.parse(line));
      res.json(logs);
    } else {
      res.json([]);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to read log file' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  // Log health check
  const logData = {
    timestamp: new Date().toISOString(),
    type: 'info',
    action: 'health_check',
    details: { activeSessions: activeSessions.size },
    user: null,
    clientInfo: getClientInfo(req),
    serverTimestamp: new Date().toISOString(),
  };
  console.log(formatLogForTerminal(logData));
  try { saveLogToFile(logData); } catch {}

  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    activeSessions: activeSessions.size 
  });
});

// Live cart state endpoint
app.get('/api/actions/cart', (req, res) => {
  // Compose a live view of all active sessions and their latest cart actions
  const cartStates = Array.from(activeSessions.entries()).map(([sessionId, sessionData]) => {
    const cartAction = latestCartActions.get(sessionId) || null;
    return {
      sessionId,
      user: sessionData.user,
      lastActivity: sessionData.lastActivity,
      cartAction,
    };
  });

  // Log cart state access
  const logData = {
    timestamp: new Date().toISOString(),
    type: 'info',
    action: 'get_cart_live',
    details: { count: cartStates.length },
    user: null,
    clientInfo: getClientInfo(req),
    serverTimestamp: new Date().toISOString(),
  };
  console.log(formatLogForTerminal(logData));
  try { saveLogToFile(logData); } catch {}

  res.json({
    status: 'success',
    data: cartStates,
    serverTime: new Date().toISOString(),
  });
});

// Endpoint to retrieve all cart actions history
app.get('/api/actions/cart/history', (req, res) => {
  try {
    const actions = readCartActions();
    res.json({
      status: 'success',
      count: actions.length,
      data: actions
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Failed to read cart actions' });
  }
});

// Clean up old sessions (remove inactive sessions older than 1 hour)
setInterval(() => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  for (const [sessionId, data] of activeSessions.entries()) {
    if (data.lastActivity < oneHourAgo) {
      activeSessions.delete(sessionId);
      console.log(`${colors.dim}🧹 Cleaned up inactive session: ${sessionId}${colors.reset}`);
    }
  }
}, 5 * 60 * 1000); // Run every 5 minutes

// Start server
app.listen(PORT, () => {
  console.log(`${colors.bright}${colors.green}🚀 Action Logger Server started on port ${PORT}${colors.reset}`);
  console.log(`${colors.dim}📊 Logs will be saved to ./logs/ directory${colors.reset}`);
  console.log(`${colors.dim}🔍 Health check: http://localhost:${PORT}/api/health${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}👀 Watching for user actions...${colors.reset}\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log(`\n${colors.yellow}⏹️  Shutting down Action Logger Server...${colors.reset}`);
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log(`\n${colors.yellow}⏹️  Shutting down Action Logger Server...${colors.reset}`);
  process.exit(0);
});





