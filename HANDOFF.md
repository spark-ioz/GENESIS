# GENESIS: hand-over notes

Paste or attach this file in a new chat together with the project zip, then say what you want changed.

## What it is
A demo platform for AI engineering simulation of three assets: a buried water pipeline, an arch bridge and a diesel/gas engine. Screening-level physics, not a certified design check. All forecasts run 15 years.

## Stack
- Backend: FastAPI, numpy/scipy, SQLite, sklearn surrogate (pipeline only), pytest (14 tests). Folder `backend/app`.
- Frontend: React + TypeScript + Vite, Three.js, recharts. Folder `frontend/src`. A prebuilt `frontend/dist` is included, so Node is not needed just to run it.
- Run: `run.bat`, or in `backend`: `python -m venv .venv`, `pip install -r requirements.txt`, `cp .env.example .env`, `uvicorn app.main:app --port 8000`, then open http://localhost:8000.
- Rebuild the frontend: in `frontend`, `npm install` then `npx vite build`.

## Where things live
- Physics: `engine.py` (pipeline), `bridge.py`, `machine.py`; shared runner `core.py` (`Asset`); registry `assets.py`.
- Damage plan text and status rules: `plan.py`. Ranges and what-if fixes (with costs): `insight.py`. Endpoints: `main.py`.
- Pages: `frontend/src/pages` (Dashboard, Design Studio, Workspace, Simulation, Forecast, Sensors, Library, Assistant, Reports, Settings, FixPlanner, PlanView).
- 3D: `frontend/src/three` (`SceneView.tsx`, `network.ts` pipeline, `bridge.ts`, `engine.ts`, `pipesection.ts`, `kit.ts`, `textures.ts`).
- Look and feel: all colours are CSS variables at the top of `theme.css`. Dark = black and gold. Light = warm cream (#F7F2E8) with warm white cards, brown accent #9A6A35, brown gradient primary buttons, near-black ink, warm sand 3D studio; theme switch fades via the `html.theming` class. Theme is stored in `localStorage` (`genesis-settings`). The 3D scenes read the theme when they build.
- Sidebar: `App.tsx` (auto-hide, single gliding glass bubble driven by a spring in `spring.ts`, icon rail, Assets group, light/dark switch). Search palette (Ctrl+K): `Palette.tsx`.

## Decisions to keep
- One glass bubble at a time in the sidebar, sharp edges, no cursor-following highlight, no sounds (the user rejected them), no orange glow.
- Status colours stay green, amber, red in both themes.
- Costs in the fix planner are rough planning figures, always labelled as such.

## Ideas not built yet
- Guided first-run tour; "follow my computer" theme option; theme-aware 3D snapshot and printed report.
- Risk ring on the dashboard (the user asked for it later, not on the logo).
- Pipeline 3D does not yet follow burial depth or coating from Design Studio, only diameter.

## Performance notes (v16)
Glass uses a single cheap `backdrop-filter:blur(14px)` (no saturate/brightness). No animated `filter:blur`, no SVG goo filter. Light theme renders the 3D scene without the post-processing composer. Medium quality: pixel ratio 1.25, no MSAA on the composer, shadows only on High.

## Phone support (v19)
Layouts under 900px: single-column grids (minmax(0,1fr)), scrollable workspace tabs and dock, 16px inputs, safe-area padding. Tested at iPhone 13 size (390px). Cursor-only effects (edge handle, right tab) are hidden on touch.

## v20 summary
New: tank, turbine, dam, vessel assets (backend `tank.py turbine.py dam.py vessel.py`, frontend `three/*.ts`); Firebase auth and Firestore (`cloud.tsx`, `fbsdk.ts`, `Account.tsx`, `pages/Projects.tsx`); GLB part linking (`SceneView` paintParts, Workspace parts panel); CSV readings import (Simulation); plan cost (`insight.plan_cost`); A/B forecast compare (Design); PWA (`public/sw.js`, manifest); tour; risk ring; print CSS. 18 backend tests pass.

## v21 fix
`schemas.py` rejected text inputs other than material/coating/fuel, so the tank, turbine, dam and vessel never ran from the UI (422 error: no risk shown, changes ignored). Now any select input is accepted and `main._run` rejects text for numeric inputs. Test added: `test_select_inputs_work_for_every_asset`.

## v22
Centre model switcher on the Dashboard (`AssetStage.tsx`, carousel). The top pill row now shows on all other pages.

## v23
The always-visible asset pill row and the dashboard carousel are gone. `Island.tsx` is a dynamic-island switcher at top centre: opens when the pointer nears the top (tap on phones), orbit or carousel (Settings), two-finger swipe, drag, arrow keys. `prefetch.ts` caches last results so switching models is instant.

## v24
Sidebar bottom redone: account card with large avatar (initial fallback if the photo fails), cleaner spacing, crisper sidebar background.

## v25
Island contents use a fixed-width layout so they no longer shift while it opens. Sidebar hover bubble is inset, fainter, and hidden over the active item so the two pills never overlap.

## v26
Island ring: front neighbours pulled closer to the selected model. Collapsed sidebar: search, icons, run button and account share one centre line (scrollbar hidden in rail).
