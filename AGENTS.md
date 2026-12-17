# AGENTS.md — PlateLog Developer & Agent Guide

This document summarizes the architecture, the dual data layer (self-hosted SQLite & browser IndexedDB), the commands and the MCP server for developers and AI agents working on the **PlateLog** codebase.

---

## 1. Project Overview

- **Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript 5, Node.js 24 built-in `node:sqlite`, `@modelcontextprotocol/sdk`.
- **Two run modes:**
  1. **Self-Hosted (default):** All `/api/*` endpoints talk to a local SQLite database (`data/gym.db`). Automatic daily `VACUUM INTO` backups and the built-in `/api/mcp` server are active.
  2. **Browser Mode (`NEXT_PUBLIC_STORAGE_MODE=browser`):** Runs in static environments such as GitHub Pages. `src/lib/api-client.ts` (`apiFetch`) routes all `/api/*` requests to the in-browser IndexedDB (`platelog_local_db`) layer through `src/lib/browser-db.ts`.
- **Portability:** `GET/POST /api/backup` produces and restores the same JSON schema in both modes.

---

## 2. Directory & Data Architecture

- `src/lib/db.ts` — SQLite connection, runtime schema and migrations, automatic initial seeding (`ensureSeedExercises`, `seedFoods`) and daily backups.
- `src/lib/api-client.ts` — `apiFetch`, `IS_BROWSER_STORAGE`, `BASE_PATH`, `withBasePath`. All client `/api/*` calls must go through this wrapper.
- `src/lib/browser-db.ts` — Complete IndexedDB API router for browser mode (with an in-memory fallback for Node tests).
- `src/lib/demo-seed.ts` — Sample profile, 3 routines, 6 workouts, weight trend and nutrition logs loaded on the first launch in browser mode.
- `src/lib/validation.ts` — Zod schemas for workout and routine bodies, shared by the API routes and `browser-db.ts`.
- `src/lib/workout-helpers.ts` — Pure helpers of the workout screen (exercise statuses, progression hints).
- `src/lib/routine-day.ts` — Planned weekdays of routines (`routines.weekdays`), title-based fill-in.
- `src/lib/alert-prefs.ts` — Per-device sound and vibration switches.
- `src/lib/i18n/` — Turkish/English UI. `index.ts` holds `t()`, locale detection and `localeTag()`; `server.ts` holds `withLocale` for API routes; `en/` holds the English dictionaries.
- `src/lib/plates.ts` — Plate calculation engine based on bounded dynamic programming (bounded DP), bar/plate inventory and the loaded station algorithm. Inventories are stored in shared gym (`gyms`) records; each profile is linked to its active gym through `active_gym_id`.
- `src/lib/seed-exercises.ts` — 451 standard exercises (with Turkish instructions, media-independent).
- `src/lib/seed-foods.ts` — 196 built-in Turkish foods.
- `src/lib/nutrition-queries.ts` & `src/lib/browser-db.ts` — Calorie expenditure estimation uses the same calculation in both SQLite and IndexedDB mode; shared movement and calibration helpers live in `src/lib/nutrition.ts`.
- `src/lib/mcp-server.ts` & `src/app/api/mcp/route.ts` — Streamable HTTP MCP server running in self-hosted mode (41 tools, optional `PLATELOG_MCP_TOKEN` Bearer authentication; not active in browser mode).
- `src/lib/oauth.ts` & `src/app/.well-known/`, `/authorize`, `/register`, `/token`, `/revoke` — MCP OAuth 2.1, only on self-hosted installations with `PLATELOG_OAUTH_ISSUER` set; not part of the static browser export.
- `src/lib/routine-version-diff.ts` & `src/components/RoutineVersionHistoryModal.tsx` — Compare saved routine versions with the current routine.
- `src/components/SvgMuscleHeatmap.tsx` & `src/components/RoutineHeatmapCard.tsx` — Vector front/back muscle heatmap with no external image dependencies.

---

## 3. Development & Build Commands

- `npm run dev` — Starts the development server with LAN access (`0.0.0.0:3000`).
- `npx tsc --noEmit` — Type-checks TypeScript without touching the `.next/` directory.
- `npm test` — Runs the unit tests (Vitest).
- `npm run lint` — ESLint (Next.js + TypeScript rules). Errors fail CI, warnings don't.
- `npm run test:smoke` — Builds `out/`, then runs the Playwright tests in `tests/smoke` against both run modes (needs Chrome; stop `npm run dev` first).
- `npm run i18n` — Adds missing translation keys to `src/lib/i18n/en/common.ts` with empty values and lists unused ones (`-- --check` only reports).
- `npm run build` — Creates the self-hosted production build.
- `npm run start` — Starts the self-hosted production server.
- `npm run build:pages` — Produces the static GitHub Pages output (`out/`). During the build, `scripts/build-pages.mjs` temporarily renames the API and self-hosted-only OAuth route files in place and restores them in a `finally` block.

---

## 4. Development Rules

1. In client components, always use `apiFetch('/api/...')` instead of calling `fetch('/api/...')` directly, so that Self-Hosted and Browser Mode behave identically.
2. When you add a new API endpoint, also add its counterpart to `src/lib/browser-db.ts`.
3. Instead of dynamic path parameters, use query parameters that are compatible with static export (`/history/detail?id=...`, `/routines/edit?id=...`).
4. Write every user-facing string as `t('Turkish text')` (`src/lib/i18n`; the Turkish text is the key) and add its English translation under `src/lib/i18n/en/`. Do not call `t()` at module level. Text kept in a constant and translated later with `t(variable)` must be marked with `msg('...')` where it is defined. Run `npm run i18n` to add empty entries for new keys and fill in the English text. Use `localeTag()` for date/number formatting and `withLocale(...)` for language handling in new API routes.
5. For PWA asset paths, keep using `withBasePath(...)` or relative `./` paths.
6. Write code comments in English, and only when they explain something the code does not already show.
