// src/hooks/useAuth.js
import { useState } from 'react';

const USERS = [
  { username: 'admin1', password: 'admin123', role: 'admin' },
  { username: 'user1', password: 'user123', role: 'user' },
  { username: 'guest1', password: 'guest123', role: 'guest' },
];

export const useAuth = () => {
  const [user, setUser] = useState(null);

  const login = async (username, password) => {
    await new Promise((resolve) => setTimeout(resolve, 500)); // simulate delay
    const matched = USERS.find(u => u.username === username && u.password === password);
    return matched ? (setUser(matched), matched) : null;
  };

  const logout = () => setUser(null);

  return { user, login, logout };
};


export default App;



//
import React, { useState, useEffect } from 'react';
import { History, Database, User, Lock, LogOut } from 'lucide-react';

// Enhanced useAuth hook with session persistence
const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const USERS = [
    { username: 'admin1', password: 'admin123', role: 'admin' },
    { username: 'user1', password: 'user123', role: 'user' },
    { username: 'guest1', password: 'guest123', role: 'guest' },
  ];

  // Check for existing session on component mount
  useEffect(() => {
    const savedUser = sessionStorage.getItem('currentUser');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error('Error parsing saved user data:', error);
        sessionStorage.removeItem('currentUser');
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500)); // simulate delay
    
    const matched = USERS.find(u => u.username === username && u.password === password);
    
    if (matched) {
      const userSession = { ...matched };
      delete userSession.password; // Don't store password in session
      setUser(userSession);
      sessionStorage.setItem('currentUser', JSON.stringify(userSession));
      setLoading(false);
      return userSession;
    }
    
    setLoading(false);
    return null;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('currentUser');
  };

  return { user, login, logout, loading };
};

// AuthPage Component
const AuthPage = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      setLoading(false);
      return;
    }

    try {
      const result = await onLogin(username, password);
      if (!result) {
        setError('Invalid username or password');
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <Lock className="auth-icon" />
          <h1>Login to POS System</h1>
        </div>
        
        <div className="auth-form">
          {error && <div className="error-message">{error}</div>}
          
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter username"
              disabled={loading}
              autoFocus
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter password"
              disabled={loading}
            />
          </div>
          
          <button 
            type="submit" 
            className="login-button" 
            disabled={loading}
            onClick={handleSubmit}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </div>
        
        <div className="demo-accounts">
          <h3>Demo Accounts:</h3>
          <div className="demo-list">
            <div className="demo-account">
              <strong>Admin:</strong> admin1 / admin123
            </div>
            <div className="demo-account">
              <strong>User:</strong> user1 / user123
            </div>
            <div className="demo-account">
              <strong>Guest:</strong> guest1 / guest123
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Enhanced TabNavigation with role-based access
const TabNavigation = ({ activeTab, setActiveTab, role }) => (
  <div className="tabs">
    <button
      className={`tab ${activeTab === 'recent' ? 'active' : ''}`}
      onClick={() => setActiveTab('recent')}
    >
      <History className="tab-icon" />
      Cart
    </button>

    {/* Only user or admin can access Database */}
    {role !== 'guest' && (
      <button
        className={`tab ${activeTab === 'database' ? 'active' : ''}`}
        onClick={() => setActiveTab('database')}
      >
        <Database className="tab-icon" />
        Database
      </button>
    )}

    {/* Only admin can access Sales */}
    {role === 'admin' && (
      <button
        className={`tab ${activeTab === 'sales' ? 'active' : ''}`}
        onClick={() => setActiveTab('sales')}
      >
        Sales
      </button>
    )}
  </div>
);

// Main App Component with Authentication
const App = () => {
  const { user, login, logout, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('recent');

  // Show loading spinner while checking authentication
  if (authLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!user) {
    return <AuthPage onLogin={login} />;
  }

  // Main application for authenticated users
  return (
    <div className="app-container">
      {/* Header with user info and logout */}
      <header className="app-header">
        <div className="header-left">
          <h1>POS System</h1>
        </div>
        <div className="header-right">
          <div className="user-info">
            <User className="user-icon" />
            <span className="username">{user.username}</span>
            <span className="user-role">({user.role})</span>
          </div>
          <button className="logout-button" onClick={logout}>
            <LogOut className="logout-icon" />
            Logout
          </button>
        </div>
      </header>

      {/* Navigation */}
      <TabNavigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        role={user.role}
      />

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'recent' && (
          <div className="cart-section">
            <h2>Shopping Cart</h2>
            <p>Cart functionality goes here...</p>
            {user.role === 'guest' && (
              <div className="role-notice">
                <p>🔒 As a guest, you have limited access to features.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'database' && user.role !== 'guest' && (
          <div className="database-section">
            <h2>Product Database</h2>
            <p>Database functionality goes here...</p>
            {user.role === 'user' && (
              <div className="role-notice">
                <p>ℹ️ You have user-level access to the database.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'sales' && user.role === 'admin' && (
          <div className="sales-section">
            <h2>Sales Dashboard</h2>
            <p>Sales analytics and reports go here...</p>
            <div className="role-notice">
              <p>👑 Admin access: Full sales dashboard available.</p>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        /* Authentication Styles */
        .auth-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 20px;
        }

        .auth-card {
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
          width: 100%;
          max-width: 400px;
        }

        .auth-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .auth-icon {
          width: 48px;
          height: 48px;
          color: #667eea;
          margin-bottom: 16px;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-group label {
          font-weight: 600;
          color: #374151;
        }

        .form-group input {
          padding: 12px;
          border: 2px solid #e5e7eb;
          border-radius: 8px;
          font-size: 16px;
          transition: border-color 0.2s;
        }

        .form-group input:focus {
          outline: none;
          border-color: #667eea;
        }

        .form-group input:disabled {
          background-color: #f9fafb;
          cursor: not-allowed;
        }

        .login-button {
          background: #667eea;
          color: white;
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .login-button:hover:not(:disabled) {
          background: #5a67d8;
        }

        .login-button:disabled {
          background: #9ca3af;
          cursor: not-allowed;
        }

        .error-message {
          background: #fee2e2;
          color: #dc2626;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #fecaca;
          text-align: center;
        }

        .demo-accounts {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }

        .demo-accounts h3 {
          margin-bottom: 12px;
          color: #374151;
          font-size: 14px;
        }

        .demo-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .demo-account {
          font-size: 12px;
          color: #6b7280;
          padding: 8px;
          background: #f9fafb;
          border-radius: 6px;
        }

        /* Loading Styles */
        .loading-container {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          gap: 16px;
        }

        .loading-spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #e5e7eb;
          border-top: 4px solid #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        /* App Header Styles */
        .app-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: white;
          padding: 16px 24px;
          border-bottom: 1px solid #e5e7eb;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .header-left h1 {
          margin: 0;
          color: #374151;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .user-info {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #6b7280;
        }

        .user-icon {
          width: 20px;
          height: 20px;
        }

        .username {
          font-weight: 600;
          color: #374151;
        }

        .user-role {
          font-size: 14px;
          text-transform: capitalize;
        }

        .logout-button {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #ef4444;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          transition: background-color 0.2s;
        }

        .logout-button:hover {
          background: #dc2626;
        }

        .logout-icon {
          width: 16px;
          height: 16px;
        }

        /* Tab Navigation Styles */
        .tabs {
          display: flex;
          background: white;
          border-bottom: 1px solid #e5e7eb;
        }

        .tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 16px 24px;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 16px;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.2s;
          border-bottom: 3px solid transparent;
        }

        .tab:hover {
          background: #f9fafb;
          color: #374151;
        }

        .tab.active {
          color: #667eea;