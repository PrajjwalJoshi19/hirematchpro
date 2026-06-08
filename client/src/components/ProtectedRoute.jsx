/**
 * ProtectedRoute.jsx
 *
 * A wrapper component that guards private pages.
 *
 * Renders:
 *   - A full-screen spinner if auth state is still loading
 *     (prevents flash of redirect during token validation on page refresh)
 *   - <Navigate to="/login"> if no authenticated user
 *   - The children (the actual protected page) if user is authenticated
 *
 * Usage in App.jsx:
 *   <Route path="/analyze" element={
 *     <ProtectedRoute><AppLayout><AnalysisPage /></AppLayout></ProtectedRoute>
 *   } />
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * @param {{ children: React.ReactNode }} props
 */
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  // While AuthContext is validating the stored token, show a spinner.
  // Without this, the user would see /login flash before being redirected back.
  if (loading) {
    return (
      <div className="min-h-screen bg-[#06050E] flex items-center justify-center">
        {/* Spinning ring: border-t-transparent creates the gap that appears to spin */}
        <div className="w-10 h-10 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // No user after loading completes — redirect to login.
  // replace={true} replaces the current history entry so pressing Back
  // does not return to the protected page.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // User is authenticated — render the protected content
  return children;
};

export default ProtectedRoute;