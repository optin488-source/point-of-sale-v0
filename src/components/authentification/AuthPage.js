// src/components/authentification/AuthPage.js
import React, { useState, useEffect } from 'react';
import { Lock, User, Eye, EyeOff, AlertCircle } from 'lucide-react';
import './AuthPage.css';

const AuthPage = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Load remembered username on component mount
  useEffect(() => {
    const rememberedUsername = localStorage.getItem('rememberedUsername');
    if (rememberedUsername) {
      setUsername(rememberedUsername);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!username.trim()) {
      setError('Please enter your username');
      setLoading(false);
      return;
    }

    if (!password.trim()) {
      setError('Please enter your password');
      setLoading(false);
      return;
    }

    try {
      const result = await onLogin(username, password);
      
      if (result) {
        // Handle remember me functionality
        if (rememberMe) {
          localStorage.setItem('rememberedUsername', username);
        } else {
          localStorage.removeItem('rememberedUsername');
        }
      } else {
        setError('Invalid username or password. Please try again.');
      }
    } catch (err) {
      console.error('Login error:', err);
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

  const quickLogin = (user) => {
    setUsername(user.username);
    setPassword(user.password);
    setError('');
  };

  const demoUsers = [
    { username: 'admin1', password: 'admin123', role: 'Admin', description: 'Full access to all features' },
    { username: 'user1', password: 'user123', role: 'User', description: 'Access to cart and database' },
    { username: 'guest1', password: 'guest123', role: 'Guest', description: 'Limited access to cart only' }
  ];

  return (
    <div className="auth-container">
      <div className="auth-background">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">
              <Lock className="auth-icon" />
            </div>
            <h1>Welcome Back</h1>
            <p>Sign in to your POS System account</p>
          </div>
          
          <div className="auth-form">
            {error && (
              <div className="error-message">
                <AlertCircle className="error-icon" />
                <span>{error}</span>
              </div>
            )}
            
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <div className="input-container">
                <User className="input-icon" />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter your username"
                  disabled={loading}
                  autoFocus
                  autoComplete="username"
                />
              </div>
            </div>
            
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-container">
                <Lock className="input-icon" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter your password"
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="checkbox-container">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                <span className="checkmark"></span>
                Remember username
              </label>
            </div>
            
            <button 
              type="submit" 
              className="login-button" 
              disabled={loading || !username.trim() || !password.trim()}
              onClick={handleSubmit}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </div>
          
          <div className="demo-section">
            <div className="demo-header">
              <h3>Demo Accounts</h3>
              <p>Click on any account to auto-fill credentials</p>
            </div>
            
            <div className="demo-accounts">
              {demoUsers.map((user, index) => (
                <div 
                  key={index}
                  className="demo-account"
                  onClick={() => quickLogin(user)}
                >
                  <div className="demo-role">{user.role}</div>
                  <div className="demo-credentials">
                    <span className="demo-username">{user.username}</span>
                    <span className="demo-password">•••••••</span>
                  </div>
                  <div className="demo-description">{user.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;