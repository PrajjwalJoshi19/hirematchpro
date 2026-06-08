/**
 * Button.jsx
 *
 * Reusable button with four visual variants and a loading state.
 *
 * Props:
 *   variant   — 'primary' | 'secondary' | 'ghost' | 'danger'
 *   loading   — boolean: shows spinner, disables interaction
 *   disabled  — boolean: reduces opacity, disables interaction
 *   children  — button label
 *   className — additional Tailwind classes for sizing, margin, etc.
 *   ...rest   — any other HTML button attributes (onClick, type, etc.)
 */

import { Loader2 } from 'lucide-react';

// Style map: each variant gets its own Tailwind class string
const VARIANT_STYLES = {
  primary: `
    bg-[#8B5CF6] hover:bg-[#7C3AED] text-white
    border border-[#8B5CF6] hover:border-[#7C3AED]
  `,
  secondary: `
    bg-transparent hover:bg-[#1A1830] text-[#A78BFA]
    border border-[#8B5CF6] hover:border-[#A78BFA]
  `,
  ghost: `
    bg-transparent hover:bg-[#1A1830] text-[#9CA3AF] hover:text-[#FAFAFA]
    border border-transparent
  `,
  danger: `
    bg-transparent hover:bg-[#EF4444]/10 text-[#EF4444]
    border border-[#EF4444]/50 hover:border-[#EF4444]
  `,
};

/**
 * @param {{
 *   variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
 *   loading?: boolean
 *   disabled?: boolean
 *   children: React.ReactNode
 *   className?: string
 * }} props
 */
const Button = ({
  variant = 'primary',
  loading = false,
  disabled = false,
  children,
  className = '',
  ...rest
}) => {
  const isDisabled = disabled || loading;

  return (
    <button
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center gap-2
        px-5 py-2.5 rounded-lg
        font-outfit font-medium text-sm
        transition-all duration-200
        cursor-pointer
        ${VARIANT_STYLES[variant]}
        ${isDisabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
        ${className}
      `}
      {...rest}
    >
      {/* Loading spinner replaces no icon — Loader2 is a spinning circle from lucide-react */}
      {loading && (
        <Loader2
          size={16}
          className="animate-spin"
          // aria-label makes the spinner visible to screen readers
          aria-label="Loading"
        />
      )}
      {children}
    </button>
  );
};

export default Button;