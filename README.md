# Rocio Photo Ops AI — Phase 4 (FULL)

The complete AI-native photography operating system for Rocio's studio.

## What's new in this build (Phase 4.2-4.4 merged)

🎯 **Cull-to-target** — type a target number ("80 photos"), AI picks the strongest with timeline distribution.

🎨 **Color Match** — pick any photo as reference, match the rest of the shoot to its color feel. Local, free, instant.

⚖️ **Authentic ↔ Editorial master slider** — one slider pulls all the others toward "documentary" or "polished."

💧 **Watermark Studio** — design your watermark once, apply on export. Text, color, position, opacity, shadow.

📋 **Burst Viewer** — when AI Cull groups photos into a burst, click "Burst (N)" to compare them side-by-side.

🌅 **Genre auto-detection** — when you open a folder, AI guesses the shoot mode from the photos. You confirm or override.

⭐ **Auto-Star from AI** — one click converts AI Cull scores into star ratings (90+ = 5★, 75+ = 4★, etc.)

## Setup

```
npm install
npm run dev
```

`.env.local` must have your Replicate token from Phase 4.1.

## Workflow

1. Open Folder → AI auto-suggests shoot mode → confirm
2. AI Cull → reviews 676 photos, scores them, finds duplicates, groups bursts
3. Cull to Target → "give me 80" → AI picks the spread
4. Pick a hero, set as Color Match reference, "Match all"
5. Process select photos with AI Retouch
6. Watermark Studio → design watermark
7. Export → choose scope + watermark toggle

## Sidebar tools

- **Watermark Studio** — design watermark
- **Cull to Target** — N best photos with narrative arc
- **Auto-Star from AI** — score → stars

## Architecture additions

```
+ /api/ai/color-match        Local LAB-space color transfer
+ /api/ai/cull-to-target     Distributed-timeline N selection
+ /api/ai/detect-mode        Heuristic genre detector
+ Components: cull-to-target-dialog, color-match-panel, watermark-studio, burst-viewer
+ Adjustments: styleSpectrum (Authentic ↔ Editorial master)
```

## What's NOT in this phase

C2PA Content Credentials — pushed to Phase 4.5 (needs a proper Rust binding). Coming next session.

## Phase 5 preview

Supabase persistence — projects survive refresh, recent projects sidebar, custom user-saved presets.
