/**
 * main.jsx
 *
 * React application entry point.
 * Renders the root React tree into the #root div in index.html.
 *
 * Provider wrapping order (outermost to innermost):
 *   StrictMode        — development-only double-render to catch side effects
 *   BrowserRouter     — provides routing context for the whole app
 *   AuthProvider      — provides global auth state
 *   App               — route definitions
 *   Toaster           — renders toast notifications outside the component tree
 *
 * BrowserRouter must wrap AuthProvider because AuthProvider will use
 * React Router's navigate (indirectly through api.js interceptor) — they
 * need to be in the same Router context.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />

        {/* Toaster renders toast notifications in a portal at the top of the DOM.
            Styled to match our dark design system. */}
        <Toaster
          position="top-right"
          gutter={8}
          toastOptions={{
            // Default duration for all toasts
            duration: 4000,

            // Base style for all toasts — dark theme
            style: {
              background: '#100F1C',
              color: '#FAFAFA',
              border: '1px solid #2D2B4E',
              borderRadius: '10px',
              fontSize: '14px',
              fontFamily: 'Outfit, sans-serif',
              padding: '12px 16px',
            },

            // Override icon colors for success and error
            success: {
              iconTheme: {
                primary: '#22C55E',
                secondary: '#100F1C',
              },
            },
            error: {
              duration: 5000, // errors stay longer
              iconTheme: {
                primary: '#EF4444',
                secondary: '#100F1C',
              },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);