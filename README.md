# Rocio Photo Ops AI — Phase 4.5

Phase 4 + AI Effects + Recent Projects.

## What's new

### AI Effects Panel (right sidebar)
- **Remove BG** — BiRefNet, transparent PNG output
- **Relight** — Magic Image Refiner, fixes uneven/dark lighting
- **Replace Sky** — 6 preset skies (Golden Sunset, Clear Blue, Dramatic Storm, Pastel Dawn, Starry Night, Rainbow)

Each runs via Replicate, ~$0.005-0.02 per call, results cached.
Download button shows the processed result.

### Recent Projects (folder picker)
- Last 10 opened folders saved to localStorage
- One-click reopen
- Survives browser refresh
- Native folder picker hint button (browsers limit full path access)

## Setup

Same as Phase 4 — `.env.local` with `REPLICATE_API_TOKEN`.

```
npm install
npm run dev
```

## Usage

1. Open a photo
2. In the right sidebar, find the **AI Effects** card (between Color Match and Cull Decision)
3. Click **Remove BG**, **Relight**, or **Replace Sky → pick preset**
4. Wait 10-30 seconds (depending on model)
5. Result appears in the card with Download button

## Costs

- Background removal: ~$0.005 per photo
- Relight: ~$0.015 per photo
- Sky replace: ~$0.02 per photo

All results cached — second click on same photo is instant and free.

## What's still pending (Phase 5)

- C2PA Content Credentials (signing on export)
- Real Supabase backend (replaces localStorage)
- Smart search (pgvector)
- Marketing AI (bilingual captions)
- Multi-tenant / SaaS
