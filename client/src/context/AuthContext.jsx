/**
 * AuthContext.jsx
 *
 * Global authentication state for the entire application.
 *
 * What it provides to all child components:
 *   user    — the authenticated User object { id, name, email } or null
 *   token   — the JWT string or null
 *   loading — true while we are validating a stored token on page load
 *   login   — function to call after successful login/register
 *   logout  — function to call when user clicks logout
 *
 * The loading state solves a specific problem:
 *   On page refresh, localStorage might have a stored token.
 *   We don't know if it's valid until we call /auth/me.
 *   During this check, loading = true so ProtectedRoute shows a spinner
 *   instead of immediately redirecting to /login.
 *   Once /auth/me resolves (user found or token invalid), loading = false.
 */

import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api.js';

// createContext(null) creates the context with a default value of null.
// The default is only used if a component tries to read the context
// outside of an AuthProvider — our useAuth hook throws an error in that case.
const AuthContext = createContext(null);

// ─── Provider Component ───────────────────────────────────────────────────────

/**
 * AuthProvider wraps the app and provides auth state to all children.
 * Mount it once at the top level in main.jsx.
 *
 * @param {{ children: React.ReactNode }} props
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  // loading starts true because we always check localStorage on mount
  const [loading, setLoading] = useState(true);

  // ── Token Validation on Mount ─────────────────────────────────────────────
  // Runs once when the component mounts (empty dependency array []).
  // Checks if a stored token is still valid by calling /auth/me.
  // This is what keeps users logged in across page refreshes.
  useEffect(() => {
    const validateStoredToken = async () => {
      const storedToken = localStorage.getItem('hirematch_token');

      if (!storedToken) {
        // No token in localStorage — user is not logged in
        setLoading(false);
        return;
      }

      try {
        // api.js request interceptor automatically adds Authorization header
        // using the token from localStorage, so we don't pass it manually here
        const response = await api.get('/auth/me');

        // response.data.data is our standard payload location (as per API format spec)
        setUser(response.data.data.user);
        setToken(storedToken);
      } catch (error) {
        // Token is expired, invalid, or user was deleted
        // Clear the bad token — user will need to log in again
        localStorage.removeItem('hirematch_token');
        setUser(null);
        setToken(null);
      } finally {
        // Always set loading to false when done, regardless of success or error
        // This unblocks ProtectedRoute from showing the spinner
        setLoading(false);
      }
    };

    validateStoredToken();
  }, []); // empty array = run once on mount only

  // ── login ─────────────────────────────────────────────────────────────────
  /**
   * Called after successful register or login.
   * Saves token to localStorage (persists across browser restarts).
   * Updates React state so all consumers immediately see the new user.
   *
   * @param {{ id, name, email }} userData
   * @param {string} authToken
   */
  const login = (userData, authToken) => {
    localStorage.setItem('hirematch_token', authToken);
    setToken(authToken);
    setUser(userData);
  };

  // ── logout ────────────────────────────────────────────────────────────────
  /**
   * Called when user clicks Logout in the Navbar.
   * Clears localStorage and nullifies state.
   * ProtectedRoute sees user = null and redirects to /login.
   */
  const logout = () => {
    localStorage.removeItem('hirematch_token');
    setToken(null);
    setUser(null);
  };

  // ── Context Value ─────────────────────────────────────────────────────────
  // Everything inside value is accessible to any component calling useAuth()
  const contextValue = { user, token, loading, login, logout };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// ─── Custom Hook ──────────────────────────────────────────────────────────────

/**
 * useAuth — custom hook to access AuthContext.
 * Throws a descriptive error if used outside of AuthProvider.
 * This is better than silently returning null.
 *
 * Usage in any component:
 *   const { user, login, logout, loading } = useAuth();
 *
 * @returns {{ user, token, loading, login, logout }}
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider. ' +
      'Make sure AuthProvider wraps your component tree in main.jsx.'
    );
  }

  return context;
};
