# Round 2 context — Sufra, locked direction G

Locked on 11 Dec 2026. Ahmed asked Claude to choose from the shortlist A / G / I and build it; Claude chose G for clarity and trust. This file is the authority for all further Sufra design work. Reopen only for new evidence, an accessibility or implementation failure, a changed need, or an explicit override.

## Original concept capsule (unchanged)


**Premise.** Today iftar offers are scattered across WhatsApp forwards — the same messages repeated, out of order. Sufra turns that chatter into one calm, legible statement of need.

**Font and licence.** Schibsted Grotesk (variable wght, roman + italic) — Bakken & Bæck for Schibsted, Norway; github.com/schibsted/schibsted-grotesk; SIL OFL 1.1. Urdu via Gulzar. Fonts are loaded locally from `../fonts/`; licence files in `../fonts/licenses/`. Fallback: system sans/serif/monospace (not proof of the typography).

**Type rules.** Chatter .8–.9rem italic 400, leading 1.35, repeated lines at irregular indents. Statement 2.6–6.8rem, 640, tracking −.04em, leading .92. Side column 1–1.12rem/500; need line 1.5em/800.

**Colour.** Canvas #F3F5F7. Primary #121417 (~55%, statement and body); secondary #5E6875 (~30%, the chatter); accent #146C43 (~15%, the need line and action).

**Space and whitespace.** Three rows: name top-right; chatter block with indents measured in ch; calm block bottom with 7:3 columns. 5vw margins, 5vh row gaps.

**Signature relationship.** Repeated, misaligned small messages resolving into one large aligned sentence.

**Candidate invariants.** Disorder above, order below; chatter always secondary and italic; green only for the remaining need and action.

**Assumptions and risks.** Working copy is provisional product copy using the fictional sample organization from the demo (Al-Noor Community Masjid); not a real need. Repetition could be misread as an error; must stay clearly intentional. Indents reset below 700px.

**Round 2 translation.** Use on the website to tell the before/after story; in the app, notifications and activity feeds use the 'chatter' style while decisions use the calm style.

## Decisions made while building Round 2

- Applied to the full product: website, role-based app (donor, organization, volunteer, Sufra team) and installable PWA. All v2 behaviour, states and tests kept.
- Signature on the website: the landing hero is a labelled block of sample messages resolving into "Goodness is better when shared." with the remaining need in green beside it.
- Signature in the app: activity feeds (contribution timeline, admin recent activity) use the italic slate `t-chatter` style; decisions, numbers and actions stay upright.
- Image slots are typeset plates — chatter above, one word below, Urdu name beside it. They collapse to the word alone in small slots. Licensed photography can replace them via `src/art/photos.ts` (none is bundled; photos must not imply a real organization).
- No icon family and no SVG. Directional and confirming marks are typed glyphs (→ ← ↗ › ✓ × + − !). Every former icon was beside a word, so meaning is unchanged.
- Progress: a row of marks (black received, green accepted, grey awaiting review, pale still needed) plus a slim bar.
- App chrome is light (white sidebar, ink for the selected item). Dark ink bands remain only for the impact story and the footer.
- PWA icon: ink square, upright "S", short green rule beneath.
- Contrast: all text pairs pass WCAG AA (axe: 0 violations across 36 routes at 1440 and 390 px).

## Invariant / variable / reopen

| Invariant | May vary | Needs an explicit reopening |
|---|---|---|
| Chatter small, italic, slate; statements large, upright | Number of chatter lines, their indents (reset below 700 px) | Adding illustration, icons or photography as decoration |
| Green only for remaining need and next action | Size of statements per screen | A second accent colour |
| Schibsted Grotesk + Gulzar | Weight 400–800 within the scale | Changing typefaces |
| Type, flat colour, hairlines, whitespace | Radius 10/14/18 within components | Gradients, textures, heavy shadows |
