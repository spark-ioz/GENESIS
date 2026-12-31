# GENESIS — Engineering Simulation (7 assets)

A platform for studying seven assets, each with its own physics model, 3D model, factors and sensors: a buried water main,
a deck-arch bridge, a diesel/gas generator set, a storage tank, a wind turbine, a gravity dam and a pressure vessel.
Switch between them with the island at the top. All outlooks run 15 years. Results are screening estimates, not a design check.
The interface has a dark (black and gold) and a light (cream) theme and an auto-hiding liquid-glass sidebar: move the mouse to the left edge
(or press `\`) to open it, pin it to keep it open.

> **Engineering safety:** This is a screening tool. It is not a design-code check and its scores are not
> validated failure probabilities. Do not use it to operate or approve real infrastructure without
> validation by qualified engineers and real field data.

## Quick start (Windows)
Double-click `run.bat`. It creates a Python environment, installs the backend, starts it and opens
http://localhost:8000 (the backend serves the prebuilt website from `frontend/dist`).

Manual: `cd backend`, `pip install -r requirements.txt`, `uvicorn app.main:app --port 8000`.
Frontend development: `cd frontend`, `npm install`, `npm run dev` (http://localhost:5173, proxies `/api`). Rebuild with `npm run build`.
Tests: `cd backend`, `python -m pytest`.

## Pages
In the 3D Workspace, a Live controls panel hides on the right edge and slides out when the cursor nears it (or press `L`): drag key factors and the model, colours and risk update at once. The full Simulation page is unchanged.

Dashboard · Design Studio · 3D Workspace · Simulation · Forecast · Sensors & Alerts · Reports · Model Library · Assistant · Settings.
In the 3D Workspace: orbit with the mouse, click pipes/valves/sensors to inspect, double-click a valve (or use the
Inspector) to open or close it, use Cutaway / Risk map / X-ray, scrub the forecast year, take a PNG snapshot.

## Design Studio
Change the structure (bridge: arches, span, rise, deck width, rib size; engine: cylinders, bore, stroke, power; pipeline: diameter,
wall, burial depth, coating) and watch a live 3D preview and risk estimate update. "Apply" feeds the design into the simulation
and the 3D Workspace. Sensible warnings appear for unrealistic designs.

## Damage and action plan
After the 15-year run, Dashboard and Reports list the parts that will need monitoring, repair or rebuilding, why, by what year,
and the steps to prevent, repair or rebuild each one (`backend/app/plan.py`).

## Bridge and engine models
`bridge.py`: arch thrust, combined bending, Fick chloride ingress, steel section loss, scour and Miner fatigue (19 factors).
`machine.py`: liner wear, thermal fatigue, cooling margin, bearing oil film, crank fatigue and turbo thermal limits (18 factors).
Both share the `core.py` framework (lognormal reliability per limit state, sensitivity, 15-year timeline). In the engine
workspace the run switch, fuel valve and coolant valve are operable, and the pistons move in the cutaway.

## Pipeline model engine (`backend/app/engine.py`)
21 input factors: pipe geometry (diameter, wall, burial depth, age, material, coating), operation (pressure,
temperature, velocity, valve closure time, pressure cycles), soil chemistry (moisture, pH, resistivity, chloride,
sulfate, cathodic protection), loads (wheel load, seismic PGA) and defects (pit depth, defect length, inspection age).
Relations: Barlow hoop stress, Joukowsky surge, Spangler ring deflection, modified-B31G burst with a corrosion
pit, soil-corrosivity points, coating decay, Miner fatigue; five limit states combined with lognormal reliability.
Each of the 24 sections gets its own soil, age, depth, pressure and defect variation. A gradient-boosting surrogate
(`surrogate.py`) is trained on engine samples and shown against the physics, with factor importance.

## API
`GET /health` · `GET /api/v1/assets` · `GET /api/v1/assets/{asset}/spec` · `GET /api/v1/engine/spec` · `POST /api/v1/engine/run` (body has `asset`) · `POST /api/v1/engine/surrogate` ·
`POST /api/v1/simulate` (legacy shape) · `GET/DELETE /api/v1/simulations[/{id}]` · `GET /api/v1/sensors?asset=` ·
`GET/DELETE /api/v1/alerts`, `POST /api/v1/alerts/{id}/ack` · `GET/POST/DELETE /api/v1/models` · `POST /api/v1/ai/ask`.
Docs at http://localhost:8000/docs. Sensors are simulated from the current scenario; no hardware is connected.

## Notes
- The assistant answers from engine output. Set `AI_API_BASE_URL`, `AI_API_KEY`, `AI_MODEL` in `backend/.env` (or Render → Environment) for an external LLM. Optionally add `AI_MODEL_FAST` and `AI_MODEL_STRONG`: simple questions go to the fast model, hard ones to the strong model, and the others act as backups if one is busy.
- Uploaded GLB/glTF files are validated by header and size (50 MB) but add authentication before any network deployment.
- The Android shell mentioned in the first README was not in the original zip and is not included.
- Fonts load from Google Fonts when online and fall back to system fonts offline.


## Sidebar
Glass sidebar that appears near the left edge: single sharp glass bubble that glides to the hovered item, blur cross-fade on open, a collapse button to a slim icon rail with glass labels on hover, an expanding Assets group (switches Pipeline, Bridge, Engine), clear glass that blends with the page, and a risk ring on the logo showing the average risk after 15 years. The Live controls panel in the 3D Workspace uses the same glow and blur-in.

## Themes
Two themes: Dark (black, gold #C9A227, brown #8B6B3E) and Light (soft cream #F7F2E8 with warm white cards, brown accent #9A6A35, tan #E0BF86). Switch with the Light mode row in the sidebar (above Settings) or in Settings; colours fade across the app when you switch. The 3D scenes use a warm sand studio in light. Pages ease in with a soft blur, and the health index and tile numbers count up. Status colours stay green, amber and red.

## Ranges, fixes and damage view
- **Likely range:** the dashboard and forecast charts show a shaded band (10th to 90th percentile over 64 trials that vary the uncertain inputs), plus the chance of at least one rebuild and which inputs the range depends on. API: `POST /api/v1/engine/uncertainty`.
- **What if you fix it?** Reports lists each fix with a rough cost, the risk after it and risk removed per $100k. Tick several to see them combined and apply them to the simulation. API: `POST /api/v1/engine/fix`. Costs are planning figures, not quotes.
- **Damage at 15 yr:** a button in the 3D Workspace dock sets the year to 15, turns on the risk map and tags every damaged part (rebuild, repair, monitor). The pipeline 3D model also follows the pipe diameter set in Design Studio.
- **Search (Ctrl+K)** jumps to any page, asset or action. **Compare designs** in Design Studio pins Design A and shows it next to Design B.

See `HANDOFF.md` for a short guide to the code and the decisions made so far.

## Deploy 24/7 (see SECURITY.md)
See the Dockerfile at the project root. It builds the website and runs the API and the site from one container on `$PORT`. On Render, Railway or Fly.io choose "Docker", point at the repo and deploy.

## Version 20 additions
- **Seven asset types:** pipeline, bridge, engine, storage tank, wind turbine, dam, pressure vessel, each with its own model, sensors, action plan and 3D scene.
- **Accounts (optional):** Firebase login with Google or email and password. Guests can explore and simulate; saving needs an account. Setup: `FIREBASE_SETUP.md`. Rules: `firestore.rules`.
- **Projects page:** save and reopen a design with all inputs.
- **Your own 3D models:** signed-in users keep `.glb` files (up to 5 MB) permanently in Firestore. Click parts in 3D and link each to a component to see its risk colour.
- **Inspection data:** Simulation page, "Load inspection data (CSV)". Rows are `parameter,value`; use "CSV template" for the exact names.
- **Compare designs:** pin A, edit B, see risk over 15 years plus estimated action cost.
- **Installable app (PWA)**, first-run tour, risk ring on the dashboard, themed print report.
- Endpoint `GET /api/v1/config` serves the public Firebase config from `FIREBASE_*` env vars.
- Costs are screening-level estimates (share of the asset's replacement value), not quotes.
