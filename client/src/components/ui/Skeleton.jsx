/**
 * Skeleton.jsx
 *
 * Animated loading placeholder with a gradient sweep shimmer effect.
 * Used to show the approximate shape of content while it loads.
 *
 * The shimmer comes from the .shimmer CSS class defined in index.css.
 * It animates a gradient sweeping left to right, giving the appearance
 * of light reflecting off a surface.
 *
 * Props:
 *   className — Tailwind classes for width, height, border-radius, margin
 *               e.g. "h-8 w-48 rounded-lg" or "h-48 w-full rounded-xl"
 */

/**
 * @param {{ className?: string }} props
 */
const Skeleton = ({ className = '' }) => {
  return (
    // The .shimmer class provides the gradient animation from index.css
    // rounded-lg gives the default soft corners
    <div className={`shimmer rounded-lg ${className}`} />
  );
};

export default Skeleton;