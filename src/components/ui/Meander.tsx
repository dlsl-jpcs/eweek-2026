/** Greek key fret border, tiled across the full width. Used as a divider and panel trim. */
export function Meander({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      role="presentation"
      className={`h-3 w-full text-bronze-500/70 ${className}`}
    >
      <defs>
        <pattern
          id="meander-fret"
          x="0"
          y="0"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M1 11V1h10v8H4V5h4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#meander-fret)" />
    </svg>
  )
}
