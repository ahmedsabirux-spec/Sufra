// Photo manifest. Licensed free stock photos from Freepik (free licence, attribution required — see PHOTO_CREDITS,
// shown on the website footer and in the design system). They are linked from Freepik's CDN; if a photo can't load
// (offline, blocked network), <Art> falls back to Sufra's original illustration for that slot.
// Treatment rules: food and hands as the focal point, warm light, no beneficiaries' faces, nothing implying a real
// organization or partnership.
import type { ArtKind } from './MealArt.tsx'

const CDN = 'https://img.magnific.com/free-photo/'

export const PHOTOS: Partial<Record<ArtKind, string>> = {
  table: CDN + 'delicious-food-ramadan-feast_53876-16587.jpg',
  box: CDN + 'close-up-hands-holding-food-containers_23-2149177872.jpg',
  deg: CDN + 'high-angle-tasty-pakistani-dish_23-2148825123.jpg',
  dates: CDN + 'side-view-sweet-dried-date-fruits-saucer-with-glass-water-white-background_141793-8672.jpg',
  fruit: CDN + 'flat-lay-bowl-fresh-berries-fruits-with-juice_23-2148233352.jpg',
  kitchen: CDN + 'side-view-people-preparing-ramadan_23-2150234163.jpg',
  volunteer: CDN + 'unrecognizable-volunteers-packing-donated-food-cardboard-boxes_637285-10759.jpg',
  handover: CDN + 'front-view-black-food-bowl-delivering-from-female-male_140725-19098.jpg',
}

export const PHOTO_ALT: Partial<Record<ArtKind, string>> = {
  table: 'A Ramadan iftar spread of dishes, dates and drinks on a table',
  box: 'Hands holding packed food containers',
  deg: 'A Pakistani rice dish served from above',
  dates: 'Dates on a saucer beside a glass of water',
  fruit: 'A bowl of fresh fruit with juice',
  kitchen: 'People preparing food for Ramadan',
  volunteer: 'Volunteers packing donated food into cardboard boxes',
  handover: 'A bowl of food being handed from one person to another',
}

export const PHOTO_CREDITS: { kind: ArtKind; credit: string }[] = [
  { kind: 'table', credit: 'Delicious food for a Ramadan feast — Freepik' },
  { kind: 'box', credit: 'Close up hands holding food containers — Freepik' },
  { kind: 'deg', credit: 'High angle tasty pakistani dish — Freepik' },
  { kind: 'dates', credit: 'Sweet dried date fruits with a glass of water — Freepik' },
  { kind: 'fruit', credit: 'Flat-lay bowl of fresh berries and fruits with juice — Freepik' },
  { kind: 'kitchen', credit: 'Side view people preparing for ramadan — Freepik' },
  { kind: 'volunteer', credit: 'Unrecognizable volunteers packing donated food — Freepik' },
  { kind: 'handover', credit: 'Food bowl delivered from one person to another — Freepik' },
]
