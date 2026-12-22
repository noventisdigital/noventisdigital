# Product

## Platform
web

## Users
Primary: owner-managers of established UK SMEs with no in-house CTO or Head of IT, and managing directors of 50 to 200 person companies who need senior part-time technical leadership. They arrive via LinkedIn or referral and read on both desktop and phone.

Secondary audiences:
- Existing clients using the private portal at `/portal`: view project packs, quotes, documents and invoices, upload files, give review feedback.
- John Byrne as the sole operator, using `/admin` to manage clients, uploads, invoices, review sites and audit logs.

## Product Purpose
The public site exists to win first conversations for Noventis Digital, a one-person consultancy run by John Byrne. Success is a qualified enquiry through the contact form or by email to `hello@noventisdigital.co.uk`.

Secondary purposes: give existing clients a private portal (`/portal`), and host Noventis Labs (`/labs`), 24 interactive browser experiments written from scratch.

## Positioning
- Consultancy lockup leads (`NOVENTIS` with `Software Engineering, AI Transformation and IT Leadership` underneath), with John Byrne directly introduced underneath (`John Byrne · Software Engineer, AI Expert, Fractional CTO`).
- Three lines of work:
  1. **Build**: Replace manual work and spreadsheets with straightforward software the client owns.
  2. **Adopt**: Get practical AI into daily use with staff, with checks and reliability built in.
  3. **Run**: Part-time CTO leadership, challenging agencies, reviewing suppliers, and cutting subscription waste.
- Proof on the homepage:
  1. Live interactive workbench in the hero running three real browser pieces (`Spreadsheet -> System`, `Semantic search`, `DB cutover`).
  2. Real commercial track record (**Previous work**): Hospitality booking system and portal, Lead management software, Bespoke SEO suite of tools, Engineering measurement software, PPC management tools, and Engineering and process change consultancy.
  3. Link strip to all 24 interactive experiments in `/labs`.

## Operating Context
- Workflow: enquiry -> personal reply from John -> fixed-scope proposal or honest referral -> working software inside the first week -> packs, feedback, and invoices via `/portal`.
- Voice is first person singular ("I", never "we").
- British English throughout. No marketing hype, no exclamation marks, no em dashes, no LLM cliché antithesis or verbless triplets.
- Based in the East Midlands, UK, working with teams everywhere.
- Commercial constraints: no public prices, no fee model, no typical duration, and no phone number on the public site. Contact is via the form and `hello@noventisdigital.co.uk`.
- Deployment: GitHub Actions (`deploy.yml`) builds from `main` and publishes `dist/` to `gh-pages` at `https://noventisdigital.co.uk/`. Portal and admin run on Supabase (Auth, RLS, Edge Functions) with transactional email via Resend.

## Routes and Assets
- `/` Public homepage (Live Workbench)
- `/labs` 24 interactive self-contained browser experiments (`?pick=<id>` deep-link support, interactive picker strip, random experiment button, `R` keyboard shortcut)
- `/privacy` Privacy policy
- `/portal` Private client portal (dark-slate Live Workbench theme)
- `/admin` Operator console (dark-slate Live Workbench theme)
- Fonts: self-hosted `Manrope` (400–700) for public and secure worlds under `public/fonts/`, plus system monospace for badges and technical telemetry.
- Social card: `public/images/social-card.svg` and `public/images/social-card.png` (`1200x630`, Live Workbench drafting-grid design).
- Favicon: `public/favicon.svg` (slate `#0f172a` tile, crisp white `N`, Signal Blue `#2563eb` mark).

## Privacy and Evidence Rules
- Never name private clients, publish private logos, or fabricate testimonials or metrics.
- Private proposals (`proposals/`), invoices (`artifacts/`), and personal tax notes (`private/`) must never be committed or referenced publicly.
