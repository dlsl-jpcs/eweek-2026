/** Drawn bow with a nocked arrow — the app's only loading indicator. */
export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-4" role="status">
      <svg
        viewBox="0 0 64 64"
        className="size-16 text-bronze-300"
        aria-hidden
        role="presentation"
      >
        {/* Bow limb */}
        <path
          d="M20 6c14 8 14 44 0 52"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Bowstring, drawn back in time with the arrow */}
        <path
          d="M20 7 L30 32 L20 57"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.7"
          className="origin-center animate-pulse"
        />
        {/* Arrow */}
        <g className="animate-[pulse_1.4s_ease-in-out_infinite] text-torch-400">
          <path
            d="M28 32h24"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M52 32l-8-5v10z" fill="currentColor" />
        </g>
      </svg>

      {label && (
        <p className="font-display text-[10px] tracking-widest text-mist uppercase">
          {label}
        </p>
      )}
    </div>
  )
}
