// Sufra image slots, in the locked typographic language (direction G).
// There is no illustration and no SVG: every slot is a typeset plate. Small italic "chatter" — the way offers
// arrive today — sits above one calm, upright statement of what the slot is about. Drop licensed photos into
// PHOTOS (src/art/photos.ts) to replace a plate; photos must never imply a real organization or partnership.
import type { MealType } from '../lib/types.ts'
import { PHOTOS } from './photos.ts'

export type ArtKind = 'box' | 'dates' | 'deg' | 'fruit' | 'kitchen' | 'volunteer' | 'handover' | 'table'

export const ART_FOR_MEAL: Record<MealType, ArtKind> = {
  'Packed iftar box': 'box',
  'Dates & water': 'dates',
  'Hot meal (bulk)': 'deg',
  'Fruit & snacks': 'fruit',
}

type Plate = { chatter: [string, string]; word: string; ur: string; ground: string; ink: string; soft: string }

const PLATES: Record<ArtKind, Plate> = {
  box: { chatter: ['anyone doing 20 more boxes?? fwd', 'boxes for G-9 tomorrow'], word: 'Iftar boxes', ur: 'افطار باکس', ground: '#FFFFFF', ink: '#121417', soft: '#5E6875' },
  dates: { chatter: ['who is bringing water', 'dates + water for the bus stop?'], word: 'Dates & water', ur: 'کھجور اور پانی', ground: '#FFFFFF', ink: '#121417', soft: '#5E6875' },
  deg: { chatter: ['daal chawal for 120?', 'deg ready by 4, collect pls'], word: 'Hot meals', ur: 'گرم کھانا', ground: '#FFFFFF', ink: '#121417', soft: '#5E6875' },
  fruit: { chatter: ['juice for the kids', 'nut-free please, allergies'], word: 'Fruit & juice', ur: 'پھل اور جوس', ground: '#FFFFFF', ink: '#121417', soft: '#5E6875' },
  kitchen: { chatter: ['packing starts at 3', 'need two more hands'], word: 'The kitchen', ur: 'باورچی خانہ', ground: '#E7EBEF', ink: '#121417', soft: '#4F5965' },
  volunteer: { chatter: ['can someone collect from F-10?', 'bike free after 4'], word: 'Collection', ur: 'وصولی', ground: '#E7EBEF', ink: '#121417', soft: '#4F5965' },
  handover: { chatter: ['code is 4821', 'received, 50 packs'], word: 'Handed over', ur: 'حوالگی', ground: '#E3EFE8', ink: '#0F3F28', soft: '#3D5E4C' },
  table: { chatter: ['150 tomorrow at G-9', 'before maghrib inshallah'], word: 'The table', ur: 'سفرہ', ground: '#E3EFE8', ink: '#0F3F28', soft: '#3D5E4C' },
}

const ALT: Record<ArtKind, string> = {
  box: 'Typeset plate: iftar boxes',
  dates: 'Typeset plate: dates and water',
  deg: 'Typeset plate: hot meals',
  fruit: 'Typeset plate: fruit and juice',
  kitchen: 'Typeset plate: the community kitchen',
  volunteer: 'Typeset plate: volunteer collection',
  handover: 'Typeset plate: handed over',
  table: 'Typeset plate: the iftar table',
}

export function Art({ kind, className = '', alt, decorative }: { kind: ArtKind; className?: string; alt?: string; decorative?: boolean; rounded?: boolean }) {
  const photo = PHOTOS[kind]
  const label = alt ?? ALT[kind]
  if (photo) return <img src={photo} alt={decorative ? '' : label} className={`h-full w-full object-cover ${className}`} loading="lazy" decoding="async" />
  const p = PLATES[kind]
  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden ${className}`}
      style={{ background: p.ground, color: p.ink, containerType: 'size', padding: 'clamp(10px, 6cqw, 28px)' }}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : label}
    >
      <div className="plate-chatter" style={{ color: p.soft, fontStyle: 'italic', fontSize: 'clamp(9px, 4.2cqw, 15px)', lineHeight: 1.3 }}>
        <p className="truncate">{p.chatter[0]}</p>
        <p className="truncate" style={{ paddingInlineStart: '7ch' }}>{p.chatter[1]}</p>
        <p className="truncate" style={{ paddingInlineStart: '3ch' }}>{p.chatter[0]}</p>
      </div>
      <div className="mt-auto flex items-end justify-between gap-2">
        <p className="plate-word" style={{ fontWeight: 650, fontSize: 'clamp(16px, 12.5cqw, 64px)', lineHeight: 0.92, letterSpacing: '-0.045em' }}>{p.word}</p>
        <p className="plate-ur" lang="ur" dir="rtl" style={{ fontFamily: 'Gulzar, serif', fontSize: 'clamp(11px, 6cqw, 28px)', lineHeight: 1.9, color: p.soft }}>
          {p.ur}
        </p>
      </div>
    </div>
  )
}
