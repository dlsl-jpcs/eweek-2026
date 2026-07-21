import type { ReactNode } from 'react'

export function DevSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="border-t border-white/10 px-3 py-3 first:border-t-0">
      <p className="mb-2 text-[10px] font-bold tracking-widest text-bronze-300 uppercase">
        {title}
      </p>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  )
}

export function DevButton({
  children,
  active = false,
  onClick,
}: {
  children: ReactNode
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border px-2 py-1.5 text-[11px] transition-colors ${
        active
          ? 'border-bronze-500 bg-bronze-500/20 text-bronze-100'
          : 'border-white/15 bg-white/5 text-white/70 hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  )
}

export function DevToggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-white/70">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-bronze-500"
      />
    </label>
  )
}

export function DevSlider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  suffix?: string
  onChange: (next: number) => void
}) {
  return (
    <label className="flex flex-col gap-1 text-[11px] text-white/70">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="text-bronze-300">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-bronze-500"
      />
    </label>
  )
}
