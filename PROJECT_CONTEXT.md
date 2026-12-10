# HerMarket — Project Context

Read this file at the start of every task.

## Overview
- **Project:** HerMarket — a marketplace for women entrepreneurs (home bakers, tailors, craft and jewellery makers), built for a 2-day hackathon.
- **Audience:** Helping a beginner developer; keep everything clear, approachable, and well-structured.
- **Workspace:** Current folder (`vnev`).

## Tech Stack
- **Framework:** Next.js App Router (JavaScript only — NO TypeScript)
- **Styling:** Tailwind CSS
- **Backend / Database / Auth / Storage:** Supabase via `@supabase/supabase-js`
- **Maps:** Plain `leaflet` + OpenStreetMap (do NOT use `react-leaflet`)
- **Internationalization (i18n):** Custom JSON translations (`en`, `kn`, `hi`, `te`)
- **Deployment:** Vercel

## Rules
1. **Beginner-friendly code:** Keep code simple, commented, and beginner-readable. No unnecessary libraries.
2. **Phase discipline:** Work only on the phase given. Do not build ahead.
3. **Secrets safety:** Never hardcode secrets. Use `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Never print or repeat the key values.
4. **Responsive design:** Every page must be mobile-first and responsive.
5. **UI states:** Every page must handle loading, empty, and error states.
6. **Client boundaries & Leaflet:** Interactive pages use `"use client"` where needed. Load Leaflet only on the client.
7. **Post-phase summary:** After each phase, clearly report:
   1. Files created/changed
   2. Exact steps to test
   3. Anything to do manually (e.g., run SQL in Supabase)
8. **Clarification:** If something is ambiguous, ask before assuming.
9. **Build verification:** Do NOT run npm commands yourself. At the end of each phase, tell me to run `npm run build` in my own terminal. If I paste errors, fix them.

## Design Direction
- **Tone:** Warm, modern, professional.
- **Palette:** Deep plum primary colour, soft coral accents.
- **Components & Typography:** Rounded cards, clean typography.

