/**
 * Input.jsx
 *
 * Reusable form input with label, error display, and helper text.
 * Full width by default.
 *
 * Props:
 *   label      — string: text label rendered above the input
 *   error      — string: error message in red below input (also adds red border)
 *   helperText — string: subtle gray text below input (shown only when no error)
 *   className  — additional classes for the wrapper div
 *   ...rest    — all native input props (type, placeholder, value, onChange, etc.)
 */

/**
 * @param {{
 *   label?: string
 *   error?: string
 *   helperText?: string
 *   className?: string
 * } & React.InputHTMLAttributes<HTMLInputElement>} props
 */
const Input = ({
  label,
  error,
  helperText,
  className = '',
  id,
  ...rest
}) => {
  // Generate a unique id if not provided, for label htmlFor association
  // This links the label to the input for accessibility
  const inputId = id || `input-${label?.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {/* Label */}
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[#9CA3AF]"
        >
          {label}
        </label>
      )}

      {/* Input */}
      <input
        id={inputId}
        className={`
          w-full px-4 py-3 rounded-lg
          bg-[#1A1830] text-[#FAFAFA]
          text-sm font-outfit
          placeholder:text-[#6B7280]
          border transition-colors duration-200
          outline-none
          ${error
            ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-1 focus:ring-[#EF4444]'
            : 'border-[#2D2B4E] focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]'
          }
        `}
        {...rest}
      />

      {/* Error message — shown only when error prop exists */}
      {error && (
        <p className="text-xs text-[#EF4444] mt-0.5">{error}</p>
      )}

      {/* Helper text — shown only when no error */}
      {helperText && !error && (
        <p className="text-xs text-[#6B7280] mt-0.5">{helperText}</p>
      )}
    </div>
  );
};

export default Input;
