---
name: Noventis Digital
description: Live Workbench design system. Crisp drafting-grid white canvas, slate ink, Signal Blue (#2563eb) accent, and a dark slate (#0b1120) instrument stage for live software demos, client portal, and admin console.
colors:
  bg: "#ffffff"
  surface: "#f8fafc"
  surface-alt: "#f1f5f9"
  ink: "#0f172a"
  ink-soft: "#475569"
  ink-mute: "#64748b"
  line: "#e2e8f0"
  line-strong: "#cbd5e1"
  blue: "#2563eb"
  blue-hover: "#1d4ed8"
  blue-soft: "#eff6ff"
  blue-border: "#bfdbfe"
  green: "#16a34a"
  stage: "#0b1120"
  stage-card: "#111827"
  stage-ink: "#f1f5f9"
  stage-mute: "#94a3b8"
  stage-blue: "#60a5fa"
typography:
  sans: "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"
---

# Noventis Digital — Live Workbench Design System

## Public World (`src/public.css`, scoped to `.pub`)

- **Backdrop:** Pure white (`#ffffff`) with a subtle 24px engineering drafting micro-grid (`rgba(15, 23, 42, 0.042)`) across the hero band, fading cleanly into white content sections below.
- **Wordmark lockup:** Small rounded-square Signal Blue mark (`11px`, `border-radius: 3px`, `#2563eb` with `#eff6ff` halo) beside tracked uppercase `NOVENTIS` (`13.5px`, `letter-spacing: 0.24em`) and one-line descriptor beneath.
- **Hero:** 5:7 asymmetric split pairing concise plainspoken copy and John Byrne's portrait byline on the left with `WorkbenchStage` on the right — a tabbed dark-slate (`#0b1120`) live instrument window running real self-contained simulations (`Spreadsheet -> System`, `Semantic search`, `DB cutover`) via `?embed=1&accent=blue`.
- **Sections:**
  - `What I do`: 3-column crisp white cards (`Build`, `Adopt`, `Run`).
  - `Previous work`: 3x2 grid of real commercial systems and engagements, followed by a compact `Noventis Labs` strip linking into the 24 browser experiments.
  - `About`: John Byrne portrait (`border-radius: 14px`), plainspoken career summary, and 2x2 ways-of-working grid.
  - `Contact`: 5:7 split with direct email option and enquiry form.
- **Controls:** `8px` button radius (`12px–14px` cards), Signal Blue primary actions (`#2563eb`, white text), dark slate header CTA (`#0f172a`, white text), `1px solid #e2e8f0` hairline borders, restrained shadows, zero heavy colour slabs.

## Secure World (`src/secure.css`, `/portal` and `/admin`)

- Shares the exact dark-instrument palette of the homepage's workbench stage: deep slate ground (`#0b1120`) with subtle blueprint grid, `#111827` surface panels, `rgba(148, 163, 184, 0.16)` hairline borders, `#f1f5f9` chalk ink, `#94a3b8` muted slate, and Signal Blue (`#2563eb` / `#60a5fa`) accents, using `Manrope` throughout.

## Labs Previews (`public/previews/*.html`)

- Self-contained zero-dependency HTML files (plus vendored Three.js where 3D).
- Standalone `/labs` views keep the dark `#0a0a0d` stage with bone `#f1ece3` and copper `#c4884d` accents.
- Homepage-embedded previews (`migrate.html`, `rag.html`, `cutover.html`) support additive `?embed=1&accent=blue` URL parameters to compact chrome and match the `#0b1120` / `#60a5fa` workbench stage seamlessly.
