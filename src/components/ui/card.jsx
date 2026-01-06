// src/components/ui/card.jsx
import React from 'react';
import './cards.css';

export const Card = React.forwardRef(({ 
  className = '', 
  variant = '', 
  children, 
  ...props 
}, ref) => (
  <div
    ref={ref}
    className={`card ${variant ? `card-${variant}` : ''} ${className}`}
    {...props}
  >
    {children}
  </div>
));
Card.displayName = 'Card';

export const CardHeader = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div
    ref={ref}
    className={`card-header ${className}`}
    {...props}
  >
    {children}
  </div>
));
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <h3
    ref={ref}
    className={`card-title ${className}`}
    {...props}
  >
    {children}
  </h3>
));
CardTitle.displayName = 'CardTitle';

export const CardContent = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div
    ref={ref}
    className={`card-content ${className}`}
    {...props}
  >
    {children}
  </div>
));
CardContent.displayName = 'CardContent';

export const CardDescription = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <p
    ref={ref}
    className={`card-description ${className}`}
    {...props}
  >
    {children}
  </p>
));
CardDescription.displayName = 'CardDescription';

export const CardFooter = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div
    ref={ref}
    className={`card-footer ${className}`}
    {...props}
  >
    {children}
  </div>
));
CardFooter.displayName = 'CardFooter';

export const CardActions = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <div
    ref={ref}
    className={`card-actions ${className}`}
    {...props}
  >
    {children}
  </div>
));
CardActions.displayName = 'CardActions';

export const CardMedia = React.forwardRef(({ 
  className = '', 
  src, 
  alt = '', 
  ...props 
}, ref) => (
  <div
    ref={ref}
    className={`card-media ${className}`}
    {...props}
  >
    <img src={src} alt={alt} />
  </div>
));
CardMedia.displayName = 'CardMedia';