# ASMÉ COUTURE — identity system

**Tagline:** The Art of Elegance. **Personality:** elegant, timeless, artistic, feminine, sophisticated — tradition with modern restraint.

## Palette (Tailwind tokens in `tailwind.config.ts`)
| Name | Hex | Use |
|---|---|---|
| Deep Burgundy | `#5B1A2B` (deep `#3E0F1C`) | Primary — headings, buttons, footer |
| Champagne Gold | `#C9A66B` (light `#E3CFA4`, deep `#A8834A`) | Accents, rules, eyebrows, CTA on dark |
| Warm Ivory | `#FAF6EF` | Page background |
| Soft Beige | `#E9DFD0` | Surfaces, borders |
| Espresso Brown | `#3B2A22` | Body text |
| Rose Gold | `#B76E79` | Low-stock and delicate accents only |

## Typography
- **Cormorant Garamond** (300–500, italic) — editorial headings, oversized display type; italic for the emotional word in a headline.
- **Jost** (300–500) — body and UI; uppercase with 0.2–0.32em tracking for eyebrows and buttons.
- **Noto Serif Bengali** — Bangla names and future Bangla UI.
Fonts are self-hosted via `@fontsource` (no Google Fonts requests).

## Logo
`public/logo.svg` — a double-diamond "loom" mark (warp and weft crossing) beside the ASMÉ wordmark in widely tracked Cormorant, with COUTURE in Jost beneath. Favicon: `src/app/icon.svg`. Keep clear space equal to the height of the É; never recolour outside burgundy/gold/ivory.

## Packaging (`public/brand/`)
- `shopping-bag.svg` — burgundy bag with a subtle jamdani diamond texture, gold rope handles and a gold base band.
- `saree-box.svg` — burgundy lidded box, gold grosgrain ribbon, wordmark on the side panel, tagline opposite.
- `thank-you-card.svg` — ivory card, double gold frame, handwritten-feel italic "Thank you".
- **Invoice** — printable branded invoice at `/admin/orders/[id]/invoice` (print → Save as PDF).
These are design references for your printer; supply vector files at final dimensions when ordering.

## Motion principles
Slow, silk-like easing (`cubic-bezier(0.22, 1, 0.36, 1)`), long durations (0.8–1.6 s), reveals rather than bounces. Nothing loops except the hero silk. All motion respects `prefers-reduced-motion`.

## Voice
Warm, precise, unhurried. Describe fabric honestly; prefer "Jamdani-style" unless provenance is documented. No fake scarcity — the "only N left" and "N made" labels are live data.
