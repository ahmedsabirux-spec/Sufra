import type React from 'react'
// Original Sufra illustration set — one consistent style: warm top-left light, flat forms with a single shadow plane,
// food colours from the brand palette. Every image slot goes through <Art>; drop licensed photos into PHOTOS to replace.
import type { MealType } from '../lib/types.ts'
import { useState } from 'react'
import { PHOTOS, PHOTO_ALT, PHOTO_POSITION } from './photos.ts'

export type ArtKind = 'box' | 'dates' | 'deg' | 'fruit' | 'kitchen' | 'volunteer' | 'handover' | 'table'

export const ART_FOR_MEAL: Record<MealType, ArtKind> = {
  'Packed iftar box': 'box',
  'Dates & water': 'dates',
  'Hot meal (bulk)': 'deg',
  'Fruit & snacks': 'fruit',
}

const ALT: Record<ArtKind, string> = {
  box: 'Illustration: an open iftar box with biryani, dates and a water bottle',
  dates: 'Illustration: a bowl of dates beside sealed water bottles and small packs',
  deg: 'Illustration: a large steaming deg of daal and rice with a ladle',
  fruit: 'Illustration: fruit cups and a juice box packed for children',
  kitchen: 'Illustration: a packing table stacked with labelled iftar boxes',
  volunteer: 'Illustration: a motorbike carrying a crate of iftar boxes',
  handover: 'Illustration: two hands passing a packed iftar box',
  table: 'Illustration: a shared iftar cloth laid with plates, dates and water',
}

const BG: Record<ArtKind, [string, string]> = {
  box: ['#F3D9A8', '#E6B76A'],
  dates: ['#E9CDB2', '#C98F63'],
  deg: ['#DCE6D4', '#9FB98C'],
  fruit: ['#F7DCC4', '#EFA86F'],
  kitchen: ['#E6E0CF', '#C8BC9C'],
  volunteer: ['#D5E3DD', '#8FB2A4'],
  handover: ['#F1E2C6', '#DDBB7D'],
  table: ['#EFE3C8', '#E3CFA2'],
}

export function Art({ kind, className = '', alt, decorative, rounded = true }: { kind: ArtKind; className?: string; alt?: string; decorative?: boolean; rounded?: boolean }) {
  const [failed, setFailed] = useState(false)
  const photo = failed ? undefined : PHOTOS[kind]
  const label = photo ? (alt && !alt.startsWith('Illustration') ? alt : PHOTO_ALT[kind] ?? ALT[kind]) : alt ?? ALT[kind]
  if (photo)
    return (
      <img
        src={photo}
        alt={decorative ? '' : label}
        className={`art-photo h-full w-full object-cover ${rounded ? '' : ''} ${className}`}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: PHOTO_POSITION[kind] }}
        onError={() => setFailed(true)}
      />
    )
  const [a, b] = BG[kind]
  const id = `g-${kind}`
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : label}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={`${id}-light`} cx="0.2" cy="0.1" r="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      <rect width="400" height="300" fill={`url(#${id}-light)`} />
      {SCENES[kind]()}
    </svg>
  )
}

const shadow = (cx: number, cy: number, rx: number, ry = rx * 0.22) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#3b2a1a" opacity="0.16" />

function Rice({ x, y, w = 90, h = 34 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2} fill="#F6E2B5" />
      <ellipse cx={x - w * 0.12} cy={y - h * 0.12} rx={w * 0.3} ry={h * 0.28} fill="#FBEFD0" />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={x - w / 2.6 + ((i * 37) % (w * 0.75))} y={y - h / 3 + ((i * 13) % (h * 0.6))} width="7" height="2.4" rx="1.2" fill={i % 3 ? '#E9C87F' : '#D98E3A'} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} opacity="0.9" />
      ))}
    </g>
  )
}

const Date = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <ellipse rx="15" ry="8" fill="#5A2A16" />
    <ellipse rx="12" ry="5" cy="-2" fill="#7A3B1F" />
    <path d="M-9 -3 Q0 -7 9 -3" stroke="#A5582E" strokeWidth="1.6" fill="none" opacity="0.7" />
  </g>
)

function Bottle({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="92" rx="22" ry="5" fill="#3b2a1a" opacity="0.15" />
      <rect x="-15" y="12" width="30" height="80" rx="9" fill="#DDEFF5" stroke="#A9CBD6" strokeWidth="1.5" />
      <rect x="-15" y="40" width="30" height="22" fill="#1F5D4E" />
      <rect x="-9" y="46" width="18" height="3" rx="1.5" fill="#F7F3E8" opacity="0.8" />
      <rect x="-8" y="0" width="16" height="14" rx="3" fill="#2B4C7E" />
      <rect x="-11" y="16" width="5" height="60" rx="2.5" fill="#fff" opacity="0.6" />
    </g>
  )
}

const SCENES: Record<ArtKind, () => React.ReactElement> = {
  box: () => (
    <g>
      {shadow(205, 250, 150, 22)}
      {/* lid */}
      <path d="M82 110 L210 60 L318 92 L196 146 Z" fill="#C99A5B" />
      <path d="M82 110 L196 146 L196 156 L82 120 Z" fill="#B3844A" />
      {/* box */}
      <path d="M70 150 L200 192 L338 140 L338 210 L200 258 L70 214 Z" fill="#D6A866" />
      <path d="M70 150 L200 192 L200 258 L70 214 Z" fill="#C4924F" />
      <path d="M70 150 L200 112 L338 140 L200 192 Z" fill="#FFF7E6" />
      <path d="M200 112 L200 192" stroke="#E8D9B9" strokeWidth="2" />
      <Rice x={168} y={150} w={110} h={46} />
      <g transform="translate(150 146)">
        <path d="M-14 -8 Q4 -26 22 -6 Q18 10 -2 8 Q-16 6 -14 -8 Z" fill="#A9552A" />
        <path d="M-6 -10 Q6 -20 16 -6" stroke="#C9713B" strokeWidth="3" fill="none" />
      </g>
      <ellipse cx="262" cy="148" rx="44" ry="20" fill="#F4E7C8" />
      <Date x={248} y={146} r={-12} />
      <Date x={272} y={152} r={8} />
      <Date x={262} y={138} r={20} />
      <circle cx="122" cy="168" r="9" fill="#E9EBD5" />
      <circle cx="120" cy="166" r="3" fill="#7A9A4B" />
      <Bottle x={344} y={98} s={0.95} />
    </g>
  ),
  dates: () => (
    <g>
      {shadow(170, 236, 120, 22)}
      <path d="M70 170 Q170 262 270 170 Z" fill="#F7F3E8" />
      <ellipse cx="170" cy="170" rx="100" ry="26" fill="#EFE3C8" />
      <ellipse cx="170" cy="168" rx="92" ry="20" fill="#E2CFA6" />
      {[[120, 160, -14], [148, 152, 10], [176, 158, -4], [204, 150, 18], [226, 162, -20], [134, 172, 22], [166, 174, -8], [198, 172, 12], [160, 142, 30], [190, 140, -26]].map(([x, y, r], i) => (
        <Date key={i} x={x} y={y} r={r} />
      ))}
      <path d="M90 196 Q170 250 250 196" stroke="#E2D6BC" strokeWidth="4" fill="none" />
      <Bottle x={300} y={110} />
      <Bottle x={346} y={128} s={0.85} />
      <g transform="translate(48 210) rotate(-8)">
        <rect width="70" height="50" rx="6" fill="#fff" opacity="0.85" stroke="#D9CFB6" />
        <rect y="10" width="70" height="3" fill="#E8A94A" />
        <Date x={22} y={32} r={-10} />
        <Date x={46} y={34} r={14} />
      </g>
    </g>
  ),
  deg: () => (
    <g>
      {shadow(200, 262, 150, 24)}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${170 + i * 30} 70 q-12 -18 0 -34 q12 -16 0 -34`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity={0.55 - i * 0.1} />
      ))}
      <path d="M70 120 Q60 250 200 256 Q340 250 330 120 Z" fill="#8A8F8C" />
      <path d="M70 120 Q64 240 200 248 Q300 244 316 150" fill="none" stroke="#B9BDBA" strokeWidth="6" opacity="0.6" />
      <ellipse cx="200" cy="120" rx="132" ry="30" fill="#6F7471" />
      <ellipse cx="200" cy="118" rx="120" ry="24" fill="#E3B35A" />
      <ellipse cx="170" cy="114" rx="70" ry="12" fill="#F0C86F" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={110 + ((i * 53) % 180)} cy={110 + ((i * 7) % 16)} r="3" fill="#C9472F" opacity="0.8" />
      ))}
      <path d="M56 118 Q36 120 40 140" stroke="#6F7471" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M344 118 Q364 120 360 140" stroke="#6F7471" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M262 112 L330 40" stroke="#5A3A22" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="258" cy="116" rx="18" ry="8" fill="#8A8F8C" />
    </g>
  ),
  fruit: () => (
    <g>
      {shadow(200, 248, 160, 22)}
      {[[110, 0], [210, 1]].map(([x, k]) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-46 140 L46 140 L36 236 L-36 236 Z" fill="#FFFFFF" opacity="0.85" stroke="#E2D6BC" />
          <ellipse cx="0" cy="140" rx="46" ry="12" fill={k ? '#F6B24A' : '#F28C5B'} />
          {[[-22, 136, '#F28C5B'], [0, 132, '#FBD35F'], [20, 138, '#8CBF5A'], [-8, 142, '#E2463A'], [14, 128, '#F6B24A']].map(([cx, cy, f], i) => (
            <circle key={i} cx={cx as number} cy={cy as number} r="11" fill={f as string} />
          ))}
          <path d="M-40 170 L40 170" stroke="#F3CF8F" strokeWidth="6" opacity="0.7" />
        </g>
      ))}
      <g transform="translate(300 120)">
        <rect x="-30" y="0" width="60" height="110" rx="6" fill="#E8A94A" />
        <rect x="-30" y="0" width="60" height="18" rx="6" fill="#C98A2E" />
        <circle cx="0" cy="62" r="20" fill="#FBEFD9" />
        <path d="M-8 62 q8 -16 16 0 q-8 16 -16 0" fill="#F28C5B" />
        <rect x="14" y="-34" width="5" height="40" rx="2" fill="#2B4C7E" transform="rotate(14 16 -14)" />
      </g>
      <g transform="translate(64 220) rotate(-24)">
        <path d="M0 0 Q40 -50 92 -20 Q48 -30 0 0 Z" fill="#F4D04E" stroke="#C9A12E" strokeWidth="2" />
      </g>
    </g>
  ),
  kitchen: () => (
    <g>
      <rect x="0" y="196" width="400" height="104" fill="#B78E5A" />
      <rect x="0" y="196" width="400" height="10" fill="#9C7646" />
      {[[60, 3], [150, 4], [240, 2]].map(([x, n]) => (
        <g key={x}>
          {shadow(x + 40, 200, 56, 8)}
          {Array.from({ length: n }, (_, i) => (
            <g key={i} transform={`translate(${x} ${196 - (i + 1) * 30})`}>
              <rect width="82" height="30" rx="3" fill={i % 2 ? '#D6A866' : '#CC9C5C'} />
              <rect x="30" width="22" height="30" fill="#E8D7B0" opacity="0.6" />
              <rect x="6" y="9" width="20" height="12" rx="2" fill="#FFFDF8" />
              <rect x="9" y="13" width="12" height="2" fill="#1F5D4E" />
            </g>
          ))}
        </g>
      ))}
      <g transform="translate(330 120)">
        {shadow(10, 80, 40, 7)}
        <rect x="-26" y="-6" width="56" height="84" rx="6" fill="#4D5651" />
        <rect x="-20" y="4" width="44" height="66" rx="3" fill="#FFFDF8" />
        {[14, 26, 38, 50].map((y) => (
          <g key={y}>
            <rect x="-14" y={y} width="7" height="7" rx="2" fill="#1F5D4E" />
            <rect x="-3" y={y + 2} width="22" height="3" rx="1.5" fill="#C9C0AA" />
          </g>
        ))}
        <rect x="-8" y="-12" width="20" height="12" rx="3" fill="#C9C0AA" />
      </g>
    </g>
  ),
  volunteer: () => (
    <g>
      <rect x="0" y="230" width="400" height="70" fill="#6E8F84" />
      <path d="M0 236 H400" stroke="#F7F3E8" strokeWidth="4" strokeDasharray="28 22" opacity="0.7" />
      {shadow(200, 236, 130, 10)}
      <circle cx="110" cy="200" r="34" fill="#252B28" />
      <circle cx="110" cy="200" r="16" fill="#8A8F8C" />
      <circle cx="292" cy="200" r="34" fill="#252B28" />
      <circle cx="292" cy="200" r="16" fill="#8A8F8C" />
      <path d="M110 200 L170 150 L250 150 L292 200" stroke="#1F5D4E" strokeWidth="12" fill="none" strokeLinejoin="round" />
      <path d="M150 158 Q210 120 270 150 L262 176 L170 176 Z" fill="#1F5D4E" />
      <path d="M250 150 L270 110 L292 106" stroke="#252B28" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="182" y="132" width="46" height="12" rx="6" fill="#252B28" />
      <g transform="translate(108 92)">
        <rect width="94" height="64" rx="4" fill="#E8A94A" />
        <rect y="0" width="94" height="12" fill="#C98A2E" />
        {[8, 38, 66].map((x) => (
          <rect key={x} x={x} y="18" width="22" height="40" rx="2" fill="#D6A866" stroke="#B3844A" />
        ))}
      </g>
      <path d="M108 156 L110 200" stroke="#252B28" strokeWidth="6" />
    </g>
  ),
  handover: () => (
    <g>
      {shadow(200, 250, 110, 16)}
      <path d="M0 220 Q70 196 128 186 L176 178 Q190 176 192 188 Q194 200 180 202 L150 206" fill="#C98F63" />
      <path d="M0 238 Q60 226 120 222 L176 214" stroke="#B37A50" strokeWidth="26" strokeLinecap="round" fill="none" />
      <path d="M400 210 Q330 190 272 182 L228 176 Q212 174 210 186 Q208 198 222 200 L250 206" fill="#8E5A3A" />
      <path d="M400 232 Q340 222 284 218 L230 212" stroke="#7A4A2E" strokeWidth="26" strokeLinecap="round" fill="none" />
      <g transform="translate(138 92)">
        <path d="M0 40 L62 60 L126 38 L126 104 L62 128 L0 104 Z" fill="#D6A866" />
        <path d="M0 40 L62 60 L62 128 L0 104 Z" fill="#C4924F" />
        <path d="M0 40 L62 18 L126 38 L62 60 Z" fill="#E3BC7E" />
        <rect x="74" y="66" width="38" height="22" rx="3" fill="#FFFDF8" transform="skewY(-18) translate(0 24)" />
        <path d="M30 29 L92 50" stroke="#1F5D4E" strokeWidth="6" />
      </g>
      <g transform="translate(300 70)">
        <circle r="26" fill="#FFFDF8" />
        <path d="M-11 0 L-3 9 L13 -9" stroke="#1F5D4E" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  ),
  table: () => (
    <g>
      <rect x="30" y="40" width="340" height="220" rx="18" fill="#F7F3E8" />
      <rect x="30" y="134" width="340" height="32" className="runner" fill="#7A2E1F" />
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <circle cx={70 + i * 65} cy="92" r="24" fill="#fff" stroke="#E2D6BC" />
          <circle cx={70 + i * 65} cy="92" r="15" fill={i < 4 ? '#E9C87F' : '#F7F3E8'} />
          <circle cx={70 + i * 65} cy="208" r="24" fill="#fff" stroke="#E2D6BC" />
          <circle cx={70 + i * 65} cy="208" r="15" fill={i < 2 ? '#E9C87F' : '#F7F3E8'} />
        </g>
      ))}
    </g>
  ),
}
