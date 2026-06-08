/**
 * AppLayout.jsx
 *
 * Layout wrapper for all authenticated pages.
 * Renders the Navbar at the top and content below with top padding
 * to account for the fixed Navbar height (h-14 = 56px).
 *
 * Props:
 *   children — the page component to render below the Navbar
 */

import Navbar from './Navbar.jsx';

/**
 * @param {{ children: React.ReactNode }} props
 */
const AppLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#06050E]">
      {/* Fixed Navbar */}
      <Navbar />

      {/* Page content — pt-14 offsets the fixed navbar height */}
      <main className="pt-14">
        {children}
      </main>
    </div>
  );
};

export default AppLayout;