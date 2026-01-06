import { useCallback } from 'react';

const useActionLogger = (user = null) => {
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3005';

  // Helper to get browser/client info
  const getClientContext = () => ({
    url: window.location.href,
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    sessionId: sessionStorage.getItem('sessionId') || 'anonymous',
  });

  const sendLogToServer = useCallback(async (logData) => {
    try {
      await fetch(`${API_BASE_URL}/api/actions/log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(logData),
      });
    } catch (error) {
      // Silently fail - don't want logging to break the app
      console.warn('Failed to send log to server:', error.message);
    }
  }, [API_BASE_URL]);

  const logAction = useCallback((type, action, details = {}, extra = {}) => {
    const logData = {
      timestamp: new Date().toISOString(),
      type,
      action,
      details,
      user: user ? {
        username: user.username,
        role: user.role,
      } : null,
      ...getClientContext(),
      ...extra,
    };

    // Also log to browser console for development
    const timestamp = new Date().toLocaleTimeString();
    const icon = {
      'info': '🔵',
      'success': '✅',
      'warning': '⚠️',
      'error': '❌',
      'user': '👤',
    }[type] || '📝';

    console.log(`${icon} [${timestamp}] ${action}`, details);

    // Send to server
    sendLogToServer(logData);
  }, [user, sendLogToServer]);

  // Convenience methods
  const logInfo = useCallback((action, details, extra) => logAction('info', action, details, extra), [logAction]);
  const logSuccess = useCallback((action, details, extra) => logAction('success', action, details, extra), [logAction]);
  const logWarning = useCallback((action, details, extra) => logAction('warning', action, details, extra), [logAction]);
  const logError = useCallback((action, details, extra) => logAction('error', action, details, extra), [logAction]);
  const logUser = useCallback((action, details, extra) => logAction('user', action, details, extra), [logAction]);

  return {
    logAction,
    logInfo,
    logSuccess,
    logWarning,
    logError,
    logUser,
  };
};

export default useActionLogger;