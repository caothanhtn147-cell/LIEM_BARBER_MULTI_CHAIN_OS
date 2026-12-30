# DESIGN.md — LIEM HERITAGE (V6.0 TITANIUM)

## Visual World & Thesis
**LIEM HERITAGE** replaces generic cyber-slate neon SaaS styling with authentic **Saigon–Chicano Craft Barbershop** materiality: deep warm ink (`#12100E`), opaque aged leather POS surfaces (`#1C1815`), polished walnut elevation (`#26201B`), warm bone-ivory type (`#F3EBDD`), brushed antique brass primary actions (`#C89D54`), oxblood accents (`#9E2A2B`), and muted sage financial confirmation (`#4E9F6E`).

## Color Tokens
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--surface-ink` | `#12100E` | Primary page canvas |
| `--surface-leather` | `#1C1815` | Opaque cards, POS panels, tables (100% opaque — zero watermark bleed) |
| `--surface-walnut` | `#26201B` | Elevated drawers, active panels, modal shells |
| `--border-brass` | `rgba(200, 157, 84, 0.24)` | Structural hairlines (`1px`) |
| `--border-subtle` | `rgba(243, 235, 221, 0.10)` | Quiet row dividers |
| `--text-ivory` | `#F3EBDD` | Primary headings & body (`>14:1` contrast) |
| `--text-parchment` | `#B5A895` | Secondary metadata (`>6.5:1` contrast, min `12px`) |
| `--accent-brass` | `#C89D54` | Primary CTA fill (`#12100E` text on brass, `>7.2:1`) |
| `--accent-oxblood` | `#9E2A2B` | Destructive / overdue / classic barber stripe |
| `--status-sage` | `#4E9F6E` | Settled revenue / available chair |

## Typography (Self-Hosted Vietnamese WOFF2)
- **Display (`--font-display`):** `'Fraunces', Georgia, serif` (weights `600, 700`; Vietnamese + Latin subsets; `text-wrap: balance`)
- **UI & Body (`--font-sans`):** `'Be Vietnam Pro', system-ui, sans-serif` (weights `400, 500, 600, 700`; Vietnamese + Latin subsets; `tabular-nums` for all prices/times)
- **Monospace (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace` (weights `500, 600`; receipt codes, bank accounts, timers only)
- **Minimum readable floors:** Body `16px/24px`, secondary `14px/20px`, metadata `12px/18px` (never `<12px` for operational text); inputs `>=16px` on coarse pointers to prevent iOS Safari focus zoom.

## Craft Floor & Anti-Slop Bans
1. **Zero emojis as UI icons:** All icons come exclusively from `lucide-react` or authored SVG (`SacredHeartCrest`). Never place emoji alongside an SVG icon.
2. **Zero nested cards, zero gradient text, zero neon glow halos, zero `transition: all`, zero decorative `animate-pulse`.**
3. **Zero clickable `<div>`:** Interactive elements use semantic `<button>` or `<a>` with visible `:focus-visible` brass outline (`2px solid #C89D54`, `outline-offset: 2px`).
4. **Zero modal clipping:** All dialogs/sheets render via React Portal directly into `document.body`; ancestors never hold retained CSS `transform` or persistent `will-change`.
5. **Touch & Mobile Native:** `100dvh`, `viewport-fit=cover`, `env(safe-area-inset-*)`, `-webkit-tap-highlight-color: transparent`, hover gated behind `@media (hover: hover) and (pointer: fine)`, touch targets `>=44px` (`>=48px` on POS).
6. **Motion Budget:** One authored focal moment (Heritage Ticket stamp on booking/payment confirmation); routine UI uses `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` at `90–200ms`, animating `transform`/`opacity` only; full `prefers-reduced-motion: reduce` support.
