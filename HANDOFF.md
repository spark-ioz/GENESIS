# GENESIS: hand-over notes

Paste or attach this file in a new chat together with the project zip, then say what you want changed.

## What it is
A demo platform for AI engineering simulation of seven assets: pipeline, bridge, engine, tank, wind turbine, dam and pressure vessel. Screening-level physics, not a certified design check. All forecasts run 15 years.

## Stack
- Backend: FastAPI, numpy/scipy, SQLite, sklearn surrogate (pipeline only), pytest (25 tests; `pip install -r backend/requirements-dev.txt`). Folder `backend/app`.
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

## v27 - island alerts and panes
- `Island.tsx` rewritten: resting pill unchanged; model ring is page 1 (left/right swipe turns it); up/down two-finger swipe (or drag, Up/Down keys, tabs) moves through 3D view, Risk, Alerts, Actions. Leaving the island resets to the ring.
- Alerts: open sensor alarms (current model) plus forecast risk >= 70% at the end of the horizon (all models, from RUN_CACHE). A new alert on the current model makes the pill expand for 2 s. Red dot on a model in the ring when it has alerts.
- `three/mini.ts`: small wireframe stand-in scenes for the 3D view (4 parts per model = its four most at-risk segments, pulsing red/amber).
- Smoother open/close: transform-centred, spring-like easing, staggered content fade.

## v28 - Realistic 3D page
- New nav page "Realistic 3D" (`pages/Realistic.tsx`, `three/real/*`): detailed procedural scenes for all 7 assets (sky, shadows, PBR + rust shader, depth of field, grain). Weathering and the part list follow the live forecast risk (parts matched by name to `result.segments`, years slider uses `risk_series`). The existing 3D Workspace is unchanged.
- Pipeline scene upgraded (cut-away with water, road, trees, rocks).

## v29 - looped pipe network in Realistic 3D
- Pipeline scene rebuilt as a gridded network: trunk main plus two ring mains and four cross links (six cycles), junction bodies, flanged joints, gate valves with handwheels, hydrants/air valve/flushing outlet/meter box fed by laterals, pump house, storage tank, road, trees. The four risk parts are the cross links E-2, C-2, A-2, F-2 with their fittings.

- run.bat now builds the website first (installs node modules when missing), so a new zip never shows {"detail":"Not Found"} locally. Needs Node.js.

## v31 - simulation inside Realistic 3D
- Realistic 3D page: "Run simulation" panel (all inputs, Run/Reset), live "Error check" from kpis.safety_factors (SF<1 fails, <1.5 low margin) plus diagnostics. Dark text on light panels; Low graphics is the default (DOF off). Labels toggle; engineering tags, flow arrows, thrust blocks, dismantling joints and CP posts on the pipeline; injection lines, header tank, doors, mounts on the engine.

## v32: email alerts and easy-English notice
- `backend/app/mailer.py`, `/api/v1/mail/status`, `/api/v1/mail/alert` (SMTP via env, caps, dedupe). See `EMAIL_SETUP.md`.
- `frontend/src/plain.ts` (plain-English summary and danger detection), `Notice.tsx` (card after a user-pressed Run), `mail.tsx` (MailWatcher + prefs), Settings "Email alerts" card.
- `run(params, {notify:true})` is how Run buttons ask for the notice (live recompute does not).
- Fixed: Simulation page crashed on direct reload (early return before a hook).

## v33: island fixes
- Island wheel listener and mini 3D renderer are now tied to `show` (page in SHOW_ON). Before, starting on a page without the island (Settings, Assets...) left the swipe dead, and returning to an island page left the 3D pane attached to a removed canvas (blank).
- Swipe up/down: one swipe = one page; touchpad inertia ignored until the wheel is quiet; line-mode wheels handled. ResizeObserver keeps the 3D canvas sized.

## v34: email works on free Render
- Render free blocks SMTP ports (25/465/587). `mailer.py` now supports HTTPS APIs: Brevo (`BREVO_API_KEY` + `MAIL_FROM`), Resend (`RESEND_API_KEY`), else SMTP. Blank env values are treated as unset. Test email is sent immediately and shows the real error (502).

## v35: island swipe and Realistic 3D layout
- Island wheel listener is on the whole island (only while open), so swiping works where the pointer rests at the top.
- Realistic 3D page rebuilt as a 3-column grid (controls | scene + bar | parts + error check); stacks below 1240px. `three/real/main.ts` now uses a ResizeObserver on the canvas.

## v36: fixes from an outside review (checked one by one)
Fixed: notice dismiss re-render (store deps), email watcher and island mixed alerts from other assets (alerts are keyed `asset:sensor`), tank CP-01 never alarming (and its model now reacts to corrosion), assistant tips for the 4 newer assets, string-input validation on uncertainty/fix, blank numeric env vars (`or` defaults), mail relay hardening (reserve-then-send limits that also cover test mails, links limited to this site, failures logged), SQLite handles now closed, CSV import no longer runs twice when live mode is on, wrong admin key is asked again once, `.chk` class collision (Realistic now uses `.rchk`), Settings and Reports no longer hardcode pipeline facts, sensor decimals, cement-mortar coating in 3D, tank liquid level follows the fill input, GPU resources freed in the Realistic and island scenes, blob URLs revoked, duplicate GLB part names, env templates completed, pytest added to requirements-dev.
Known and left as is: anyone can clear alerts or delete saved runs (shared demo data; needs real user accounts on the server), rate limits trust X-Forwarded-For, every preview run is stored in SQLite, Render free resets SQLite and uploads on restart.

## v37: smoother swipes
- Island: the wheel listener is on the window and uses the pointer position carried by the event (not the element under a pointer that has not moved), so a swipe works from the exact spot the island opened at.
- Realistic 3D side panels: hover intent in JS (90 ms to open, 380 ms grace to close, ignored while dragging or on touch), no backdrop blur over the canvas, no layout animation on pin, transform+opacity only with a softer easing, `overscroll-behavior: contain` so scrolling inside a panel never moves the page.

## v38: three fixes from the screen recording
- Removed the grey "handle" bubble at the left edge (main sidebar, when hidden).
- Realistic 3D panels: the scene stops drawing while a panel slides and draws ~6 fps while the pointer is on a panel (`st.hold` in `three/real/main.ts`, set from `pages/Realistic.tsx`); the stage sits 26 px further from the left edge so the main sidebar's edge trigger (x < 22) no longer fights the Controls panel.
- Island swipe: the lock no longer waits for the touchpad's momentum to end. A new swipe is recognised by a pause (>140 ms), a direction change, or the strength rising again.
- `rm()` in `three/real/core.ts` no longer passes `rustScale` / `dirt` to Three.js (console warning).
