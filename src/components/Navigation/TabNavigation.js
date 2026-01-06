//\components\Navigation\TabNavigation.js
// src/components/Navigation/TabNavigation.js
import React from 'react';
import { History, Database, TrendingUp, Lock } from 'lucide-react';
import './TabNavigation.css';

const TabNavigation = ({ activeTab, setActiveTab, role, user, onCartTabActive }) => {
  const tabs = [
    {
      id: 'recent',
      label: 'Cart',
      icon: History,
      allowedRoles: ['guest', 'user', 'admin'],
      description: 'Manage shopping cart'
    },
    {
      id: 'database',
      label: 'Database',
      icon: Database,
      allowedRoles: ['user', 'admin'],
      description: 'Product database management'
    },
    {
      id: 'sales',
      label: 'Sales',
      icon: TrendingUp,
      allowedRoles: ['admin'],
      description: 'Sales analytics and reports'
    },
    {
      id: 'Receipt',
      label: 'Receipt model',
      icon: TrendingUp,
      allowedRoles: ['admin'],
      description: 'Sales analytics and reports'
    },
    {
      id: 'etiquettes',
      label: 'Etiquettes',
      icon: Database, // You can choose a more appropriate icon if desired
      allowedRoles: ['guest', 'user', 'admin'],
      description: 'Generate and print product labels'
    }
  ];

  const canAccessTab = (tab) => {
    return tab.allowedRoles.includes(role);
  };

  const handleTabClick = (tabId, tab) => {
    if (canAccessTab(tab)) {
      setActiveTab(tabId);
      if (tabId === 'recent' && typeof onCartTabActive === 'function') {
        onCartTabActive();
      }
    }
  };

  return (
    <div className="tab-navigation">
      <div className="tabs-container">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const canAccess = canAccessTab(tab);
          
          return (
            <button
              key={tab.id}
              className={`tab ${isActive ? 'active' : ''} ${!canAccess ? 'disabled' : ''}`}
              onClick={() => handleTabClick(tab.id, tab)}
              disabled={!canAccess}
              title={canAccess ? tab.description : `Requires ${tab.allowedRoles.join(' or ')} role`}
            >
              <Icon className="tab-icon" />
              <span className="tab-label">{tab.label}</span>
              {!canAccess && <Lock className="tab-lock" />}
              {isActive && <div className="tab-indicator" />}
            </button>
          );
        })}
      </div>
      
      {/* Role indicator */}
      <div className="role-indicator">
        <span className="role-label">Role:</span>
        <span className={`role-badge role-${role}`}>
          {role.charAt(0).toUpperCase() + role.slice(1)}
        </span>
      </div>
    </div>
  );
};

export default TabNavigation;