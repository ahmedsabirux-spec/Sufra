// Photo manifest. Free-licence stock photos from Freepik (attribution in the site footer), bundled with the
// app so they load offline and never depend on a third-party server. Each is cropped and compressed for
// phones (src/assets/photos). If a slot has no photo, or a photo fails, <Art> shows Sufra's illustration.
// Treatment rules: food and hands as the focal point, no recipients' faces, nothing implying a real
// organization or partnership.
import type { ArtKind } from './MealArt.tsx'
import table from '../assets/photos/table.jpg'
import box from '../assets/photos/box.jpg'
import deg from '../assets/photos/deg.jpg'
import dates from '../assets/photos/dates.jpg'
import fruit from '../assets/photos/fruit.jpg'
import handover from '../assets/photos/handover.jpg'

export const PHOTOS: Partial<Record<ArtKind, string>> = {
  table,
  box,
  deg,
  dates,
  fruit,
  handover,
  kitchen: deg, // a hot dish fresh from the pan stands in for the kitchen
  volunteer: box, // hands carrying packed boxes stand in for collection
}

export const PHOTO_ALT: Partial<Record<ArtKind, string>> = {
  table: 'An iftar table with flatbreads, soups and shared dishes',
  box: 'Gloved hands holding two packed meal boxes',
  deg: 'A steaming pan of green chicken curry with naan',
  dates: 'Dates on a glass saucer beside a glass of water',
  fruit: 'A bowl of fresh berries and kiwi with a glass of juice',
  handover: 'A sealed meal box passed from one gloved hand to another',
  kitchen: 'A steaming pan of curry, fresh from the kitchen',
  volunteer: 'Gloved hands carrying packed meal boxes',
}

/** Where each photo should sit inside a cropped slot. */
export const PHOTO_POSITION: Partial<Record<ArtKind, string>> = {
  deg: '65% 50%',
  kitchen: '65% 50%',
  dates: '50% 70%',
  handover: '50% 55%',
}

export const PHOTO_CREDITS: { kind: ArtKind; credit: string }[] = [
  { kind: 'table', credit: 'Iftar table with flatbreads — Freepik' },
  { kind: 'box', credit: 'Hands holding meal boxes — Freepik' },
  { kind: 'deg', credit: 'Green chicken curry with naan — Freepik' },
  { kind: 'dates', credit: 'Dates with a glass of water — Freepik' },
  { kind: 'fruit', credit: 'Fruit bowl with juice — Freepik' },
  { kind: 'handover', credit: 'Food box handed over — Freepik' },
]
