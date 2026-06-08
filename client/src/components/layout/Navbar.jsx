/**
 * Navbar.jsx
 *
 * Top navigation bar for authenticated pages.
 * Fixed at the top of the viewport.
 * Shows: Logo (left), user name + logout button (right).
 */

import { useNavigate } from 'react-router-dom';
import { LogOut, History, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../ui/Button.jsx';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();           // clears localStorage + React state
    navigate('/login'); // redirect to login page
  };

  return (
    <nav className="
      fixed top-0 left-0 right-0 z-50
      h-14 px-6
      bg-[#100F1C] border-b border-[#1E1C36]
      flex items-center justify-between
      backdrop-blur-sm
    ">
      {/* Logo */}
      <button
        onClick={() => navigate('/analyze')}
        className="text-base font-bold text-[#FAFAFA] hover:text-[#A78BFA] transition-colors flex items-center gap-2"
      >
        <Zap size={18} className="text-[#8B5CF6]" />
        Hire<span className="text-[#8B5CF6]">Match</span> Pro
      </button>

      {/* Right side: History link + user info + logout */}
      <div className="flex items-center gap-4">
        {/* History navigation link */}
        <button
          onClick={() => navigate('/history')}
          className="hidden sm:flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#FAFAFA] transition-colors"
        >
          <History size={15} />
          History
        </button>

        {/* User name — truncated on small screens */}
        {user && (
          <span className="text-sm text-[#9CA3AF] hidden sm:block max-w-[150px] truncate">
            {user.name}
          </span>
        )}

        {/* Logout */}
        <Button
          variant="ghost"
          onClick={handleLogout}
          className="text-xs py-1.5 px-3 flex items-center gap-1.5"
        >
          <LogOut size={14} />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </nav>
  );
};

export default Navbar;