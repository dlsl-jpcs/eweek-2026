import type { InputHTMLAttributes } from 'react'

type Variant = 'panel' | 'pill'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  /** `pill` is the bright over-the-forest style from the title screen. */
  variant?: Variant
}

const INPUT_VARIANTS: Record<Variant, string> = {
  panel:
    'border-2 bg-ink-800/85 px-4 py-3.5 text-parchment placeholder:text-forest-500',
  pill: 'rounded-full border-4 bg-parchment px-5 py-3.5 text-center font-display text-[12px] text-royal-700 placeholder:text-royal-500/40',
}

const BORDERS: Record<Variant, { normal: string; error: string }> = {
  panel: {
    normal: 'border-forest-700 focus:border-bronze-500',
    error: 'border-blood-500',
  },
  pill: {
    normal: 'border-ink-900/70 focus:border-royal-500',
    error: 'border-blood-500',
  },
}

export function TextField({
  label,
  hint,
  error,
  variant = 'panel',
  className = '',
  id,
  ...rest
}: TextFieldProps) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\s+/g, '-')}`
  const borders = BORDERS[variant]

  return (
    <label htmlFor={inputId} className="flex flex-col gap-2">
      <span
        className={
          variant === 'pill'
            ? 'text-center font-display text-[9px] tracking-widest text-parchment uppercase text-pixel-outline'
            : 'font-display text-[10px] tracking-widest text-bronze-300 uppercase'
        }
      >
        {label}
      </span>

      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={[
          'w-full focus:outline-none',
          INPUT_VARIANTS[variant],
          error ? borders.error : borders.normal,
          className,
        ].join(' ')}
        {...rest}
      />

      {(error || hint) && (
        <span
          role={error ? 'alert' : undefined}
          className={[
            'text-center text-xs',
            error ? 'text-blood-500' : 'text-parchment/80',
            variant === 'pill' ? 'text-pixel-shadow' : '',
          ].join(' ')}
        >
          {error ?? hint}
        </span>
      )}
    </label>
  )
}
