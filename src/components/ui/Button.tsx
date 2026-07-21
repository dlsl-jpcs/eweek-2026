import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'play'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: Variant
  loading?: boolean
  fullWidth?: boolean
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-bronze-500 text-ink-900 border-bronze-700 shadow-[0_4px_0_var(--color-bronze-700)] active:shadow-[0_1px_0_var(--color-bronze-700)]',
  secondary:
    'bg-forest-600 text-parchment border-forest-800 shadow-[0_4px_0_var(--color-forest-800)] active:shadow-[0_1px_0_var(--color-forest-800)]',
  danger:
    'bg-blood-500 text-parchment border-blood-600 shadow-[0_4px_0_var(--color-blood-600)] active:shadow-[0_1px_0_var(--color-blood-600)]',
  ghost: 'bg-transparent text-mist border-forest-700 shadow-none',
  play:
    'rounded-2xl bg-royal-500 text-parchment border-ink-900 text-[15px] shadow-[0_5px_0_var(--color-royal-700),0_9px_0_var(--color-ink-900)] active:shadow-[0_2px_0_var(--color-royal-700),0_4px_0_var(--color-ink-900)]',
}

export function Button({
  children,
  variant = 'primary',
  loading = false,
  fullWidth = true,
  className = '',
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={[
        'font-display text-[11px] leading-relaxed tracking-wider uppercase',
        'border-2 px-5 py-4 transition-all duration-100 active:translate-y-0.75',
        'disabled:pointer-events-none disabled:opacity-40',
        fullWidth ? 'w-full' : '',
        VARIANTS[variant],
        className,
      ].join(' ')}
      {...rest}
    >
      {loading ? '. . .' : children}
    </button>
  )
}
