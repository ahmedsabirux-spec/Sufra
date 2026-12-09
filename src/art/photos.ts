// Photo manifest. Each key can point at a licensed photo (import it from src/assets/photos/…).
// While a key is empty, <Art> renders Sufra's original illustration for that slot.
// Image treatment rules: 4:3 crop (cards) / 16:9 (request headers), food as the focal point, natural warm light,
// no beneficiaries' faces, nothing implying a real organization or partnership.
import type { ArtKind } from './MealArt.tsx'

export const PHOTOS: Partial<Record<ArtKind, string>> = {}

export const PHOTO_CREDITS: { kind: ArtKind; credit: string }[] = []
