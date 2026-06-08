/**
 * api.js
 *
 * Configured Axios instance for all API calls to the HireMatch Pro backend.
 *
 * Two interceptors:
 *
 * REQUEST interceptor:
 *   Runs before every outgoing request.
 *   Reads the JWT from localStorage and attaches it as an Authorization header.
 *   This means every component that calls api.get/post automatically sends the token —
 *   no need to manually add headers in each component.
 *
 * RESPONSE interceptor:
 *   Runs after every response (success or error).
 *   On 401 Unauthorized for non-auth routes: the token is expired or invalid.
 *   Clears localStorage and redirects to login.
 *   On other errors: re-throws so the calling component's catch block handles it.
 */

import axios from 'axios';

// import.meta.env.VITE_API_URL reads from client/.env
// Vite exposes only VITE_-prefixed variables to browser code
// Value in development: http://localhost:5000/api/v1
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// ─── Request Interceptor ──────────────────────────────────────────────────────

api.interceptors.request.use(
  (config) => {
    // Read token from localStorage on every request
    // localStorage is synchronous — no await needed
    const token = localStorage.getItem('hirematch_token');

    if (token) {
      // Attach token as Bearer in the Authorization header
      // The auth middleware on the server reads this exact header
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config; // must return config to allow the request to proceed
  },
  (error) => {
    // Request setup error (e.g., bad URL) — rare but must be handled
    return Promise.reject(error);
  }
);

// ─── Response Interceptor ─────────────────────────────────────────────────────

api.interceptors.response.use(
  // Success handler — response status 2xx
  // Return the response as-is so calling code receives it normally
  (response) => response,

  // Error handler — response status 4xx or 5xx
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    // 401 on a protected route means the token is expired or invalid.
    // Auth routes (/auth/login, /auth/register, /auth/me) return 401 for
    // legitimate reasons (wrong password) — do NOT redirect those.
    const isAuthRoute = requestUrl.includes('/auth/');

    if (status === 401 && !isAuthRoute) {
      // Clear stored credentials
      localStorage.removeItem('hirematch_token');

      // Hard redirect to login page.
      // We cannot use React Router's navigate() here because this code runs
      // outside the React component tree (in the Axios interceptor).
      // window.location.href triggers a full page reload which also resets
      // the React app state — clean slate for the login flow.
      window.location.href = '/login';
    }

    // Re-throw the error so the calling component's .catch() or try/catch handles it.
    // Components read the error message via: error.response?.data?.message
    return Promise.reject(error);
  }
);

export default api;