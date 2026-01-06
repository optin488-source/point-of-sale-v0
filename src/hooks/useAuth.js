// src/hooks/useAuth.js
import { useState, useEffect } from 'react';

const USERS = [
  { username: 'admin1', password: 'admin123', role: 'admin' },
  { username: 'user1', password: 'user123', role: 'user' },
  { username: 'guest1', password: 'guest123', role: 'guest' },
];

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on component mount
  useEffect(() => {
    const checkExistingSession = () => {
      try {
        const savedUser = sessionStorage.getItem('currentUser');
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          // Validate the saved user data
          if (parsedUser && parsedUser.username && parsedUser.role) {
            setUser(parsedUser);
          } else {
            // Invalid session data, clear it
            sessionStorage.removeItem('currentUser');
          }
        }
      } catch (error) {
        console.error('Error parsing saved user data:', error);
        sessionStorage.removeItem('currentUser');
      } finally {
        setLoading(false);
      }
    };

    checkExistingSession();
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    
    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      // Find matching user
      const matched = USERS.find(u => 
        u.username === username && u.password === password
      );
      
      if (matched) {
        // Create user session without password
        const userSession = {
          username: matched.username,
          role: matched.role,
          loginTime: new Date().toISOString()
        };
        
        setUser(userSession);
        sessionStorage.setItem('currentUser', JSON.stringify(userSession));
        
        return userSession;
      }
      
      return null;
    } catch (error) {
      console.error('Login error:', error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('currentUser');
    
    // Optional: Clear other session data if needed
    // sessionStorage.clear();
  };

  const hasRole = (requiredRole) => {
    if (!user) return false;
    
    const roleHierarchy = {
      'guest': 1,
      'user': 2,
      'admin': 3
    };
    
    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;
    
    return userLevel >= requiredLevel;
  };

  const canAccess = (feature) => {
    if (!user) return false;
    
    const permissions = {
      'cart': ['guest', 'user', 'admin'],
      'database': ['user', 'admin'],
      'sales': ['admin'],
      'reports': ['admin'],
      'user-management': ['admin']
    };
    
    const allowedRoles = permissions[feature] || [];
    return allowedRoles.includes(user.role);
  };

  return { 
    user, 
    login, 
    logout, 
    loading, 
    hasRole, 
    canAccess,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isUser: user?.role === 'user',
    isGuest: user?.role === 'guest'
  };
};