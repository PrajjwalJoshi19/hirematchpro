/**
 * Modal.jsx
 *
 * Reusable modal overlay with backdrop.
 * Renders above all page content using fixed positioning.
 * Clicking the backdrop closes the modal.
 * Locks page scroll while open.
 *
 * Props:
 *   isOpen   — boolean: whether modal is visible
 *   onClose  — function: called when backdrop is clicked or X is pressed
 *   title    — string: header text
 *   children — content to render inside the modal
 *   size     — 'sm' | 'md' | 'lg' (default 'md')
 */

import { useEffect } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
};

/**
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   title: string,
 *   children: React.ReactNode,
 *   size?: 'sm' | 'md' | 'lg'
 * }} props
 */
const Modal = ({ isOpen, onClose, title, children, size = 'md' }) => {
  // Lock body scroll while modal is open.
  // Cleanup restores scroll on unmount even if modal is still open.
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Render nothing when closed — keeps the DOM clean
  if (!isOpen) return null;

  return (
    // Outer fixed overlay: covers the entire viewport, scrollable for long content
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-8 sm:py-12">

      {/* Backdrop: semi-transparent black overlay behind the modal */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close modal"
      />

      {/* Modal content card — stopPropagation prevents backdrop click from firing */}
      <div
        className={`relative z-10 w-full ${SIZE_CLASSES[size]} bg-[#100F1C] rounded-2xl border border-[#2D2B4E] shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#2D2B4E]">
          <h2 className="text-base font-semibold text-[#FAFAFA]">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#FAFAFA] hover:bg-[#1A1830] transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="px-6 py-6 max-h-[70vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
