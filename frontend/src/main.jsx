import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App.jsx';
import { ConfirmHost } from './components/ConfirmHost.jsx';
import { TooltipProvider } from './components/ui/tooltip.jsx';
import './styles/theme.css';

createRoot(document.getElementById('root')).render(
  <TooltipProvider>
    <App />
    <ConfirmHost />
  </TooltipProvider>,
);
