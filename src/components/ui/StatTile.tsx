interface StatTileProps {
  label: string
  value: string | number
  accent?: boolean
}

export function StatTile({ label, value, accent = false }: StatTileProps) {
  return (
    <div className="border-2 border-forest-700 bg-ink-800/60 px-3 py-3 text-center">
      <p className="font-display text-[8px] tracking-widest text-mist/70 uppercase">
        {label}
      </p>
      <p
        className={`mt-2 font-display text-[14px] ${accent ? 'text-bronze-300' : 'text-parchment'}`}
      >
        {value}
      </p>
    </div>
  )
}
