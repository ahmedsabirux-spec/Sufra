// Original illustration: a top-down sufra (shared floor cloth) laid for iftar.
// Filled plates = meals committed; empty plates = meals still needed.
export function SufraTable({ filled, total = 14, className, title }: { filled: number; total?: number; className?: string; title?: string }) {
  const perSide = Math.ceil(total / 2)
  const W = 560
  const H = 300
  const clothX = 40
  const clothY = 70
  const clothW = W - 80
  const clothH = 160
  const gap = clothW / perSide
  const plates = Array.from({ length: total }, (_, i) => {
    const top = i < perSide
    const idx = top ? i : i - perSide
    return { x: clothX + gap * (idx + 0.5), y: top ? clothY + 38 : clothY + clothH - 38, on: i < filled, i }
  })
  return (
    <svg viewBox={`20 36 ${W - 40} ${H - 50}`} className={className} role="img" aria-label={title ?? `A shared iftar cloth with ${filled} of ${total} plates filled`}>
      <defs>
        <pattern id="weave" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#F7F3E8" />
          <path d="M0 7h14M7 0v14" stroke="#EFE8D6" strokeWidth="1" />
        </pattern>
        <radialGradient id="rice" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#FFF6E2" />
          <stop offset="1" stopColor="#F1D49A" />
        </radialGradient>
      </defs>
      {/* floor shadow */}
      <ellipse cx={W / 2} cy={clothY + clothH + 26} rx={clothW / 2} ry="12" fill="#153B33" opacity="0.08" />
      {/* cloth */}
      <rect x={clothX} y={clothY} width={clothW} height={clothH} rx="14" fill="url(#weave)" stroke="#E2DCCB" />
      {/* woven border */}
      <rect x={clothX + 8} y={clothY + 8} width={clothW - 16} height={clothH - 16} rx="10" fill="none" stroke="#E8A94A" strokeWidth="3" strokeDasharray="10 4 4 4" opacity="0.9" />
      <rect x={clothX + 15} y={clothY + 15} width={clothW - 30} height={clothH - 30} rx="7" fill="none" stroke="#1F5D4E" strokeWidth="1.2" opacity="0.35" />

      {/* centre: dates bowls and water jugs */}
      {[0.3, 0.5, 0.7].map((f, k) => (
        <g key={k} transform={`translate(${clothX + clothW * f} ${clothY + clothH / 2})`}>
          <ellipse rx="22" ry="13" fill="#FFFDF8" stroke="#D9CFB6" />
          {[-9, -2, 5, 11, -5, 3].map((dx, j) => (
            <ellipse key={j} cx={dx} cy={j > 3 ? 4 : -2} rx="4.2" ry="2.6" fill={j % 2 ? '#6B3B1F' : '#7E4A26'} transform={`rotate(${dx * 3} ${dx} 0)`} />
          ))}
        </g>
      ))}
      {[0.4, 0.6].map((f, k) => (
        <g key={k} transform={`translate(${clothX + clothW * f} ${clothY + clothH / 2})`}>
          <circle r="7" fill="#DCEAF2" stroke="#9CB9C9" />
          <circle r="3.5" fill="#BFD7E4" />
        </g>
      ))}

      {/* plates */}
      {plates.map((p) => (
        <g key={p.i} transform={`translate(${p.x} ${p.y})`} style={{ transition: 'opacity 300ms' }}>
          <circle r="19" fill="#FFFFFF" stroke={p.on ? '#1F5D4E' : '#D9CFB6'} strokeWidth={p.on ? 2 : 1.5} strokeDasharray={p.on ? undefined : '3 3'} />
          {p.on ? (
            <>
              <circle r="13" fill="url(#rice)" />
              <circle cx="-4" cy="-3" r="3.2" fill="#B5652B" />
              <circle cx="4" cy="2" r="2.6" fill="#7A9A4B" />
              <circle cx="2" cy="-6" r="1.8" fill="#C9472F" />
            </>
          ) : (
            <circle r="12" fill="none" stroke="#EFE8D6" />
          )}
        </g>
      ))}

      {/* small cups beside top plates */}
      {plates
        .filter((p) => p.i < perSide)
        .map((p) => (
          <circle key={'c' + p.i} cx={p.x + 22} cy={p.y - 22} r="5" fill="#FFFDF8" stroke="#D9CFB6" />
        ))}
    </svg>
  )
}
