import os, re, uuid
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()  # must run before the app modules below read their settings at import time
from fastapi import BackgroundTasks, Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import assets, engine, insight, mailer, sensors, storage, surrogate
from .ai import answer_question, model_menu
from .schemas import AIRequest, FixRequest, MailAlert, SimulationRequest

BASE = Path(__file__).resolve().parents[1]
UPLOAD_DIR = Path(os.getenv("MODEL_UPLOAD_DIR", str(BASE / "uploads")))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_UPLOAD = 50 * 1024 * 1024

app = FastAPI(title="GENESIS Simulation API", version="1.0.0",
              description="Physics-informed screening engine for buried pipelines. Not safety-grade.")
origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST", "DELETE"], allow_headers=["Content-Type", "X-Admin-Key"])

# ---- security: admin key, rate limiting, headers ----
import hmac, time
from collections import defaultdict, deque
ADMIN_KEY = os.getenv("ADMIN_KEY", "")
RATE_API = int(os.getenv("RATE_LIMIT_PER_MIN") or "240")
RATE_UPLOAD = int(os.getenv("RATE_LIMIT_UPLOAD_PER_MIN") or "6")
_hits: dict[str, deque] = defaultdict(deque)


def _limited(key: str, limit: int) -> bool:
    now, q = time.monotonic(), _hits[key]
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= limit:
        return True
    q.append(now)
    if len(_hits) > 5000:
        for k in [k for k, v in _hits.items() if not v or now - v[-1] > 60]:
            _hits.pop(k, None)
    return False


def require_admin(x_admin_key: str | None = Header(default=None)):
    if not ADMIN_KEY:
        raise HTTPException(403, "Model upload is disabled: the server has no ADMIN_KEY set.")
    if not x_admin_key or not hmac.compare_digest(x_admin_key.encode(), ADMIN_KEY.encode()):
        raise HTTPException(401, "Wrong or missing admin key.")


def _ip(request: Request) -> str:
    """Caller address: behind Render the real client is in X-Forwarded-For, otherwise the socket peer."""
    fwd = request.headers.get("x-forwarded-for", "")
    return fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "?")


@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/"):
        ip = _ip(request)
        if request.method in ("POST", "DELETE") and path.startswith("/api/v1/models"):
            if _limited("u:" + ip, RATE_UPLOAD):
                return JSONResponse({"detail": "Too many uploads. Try again in a minute."}, status_code=429)
        if _limited("a:" + ip, RATE_API):
            return JSONResponse({"detail": "Too many requests. Slow down."}, status_code=429)
    resp = await call_next(request)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    resp.headers["Permissions-Policy"] = "camera=(), microphone=(self), geolocation=()"
    if os.getenv("ENABLE_HSTS", "1") == "1" and request.headers.get("x-forwarded-proto") == "https":
        resp.headers["Strict-Transport-Security"] = "max-age=31536000"
    return resp
storage.init_db()

BUILTIN = {"id": "underground-pipeline-demo", "name": "Underground Water Main Network", "category": "pipeline",
           "description": "24-section buried distribution network with 30+ valves, hydrants, chambers and sensors. Driven by the GENESIS engine.",
           "asset_url": None, "built_in": True}


@app.get("/health")
def health():
    return {"status": "ok", "service": "genesis-api", "engine": "physics_limit_state_v1", "timestamp": datetime.now(timezone.utc).isoformat()}


# ------------------------------------------------------------- model library
def _name_from(path: Path) -> str:
    return re.sub(r"-[0-9a-f]{8}$", "", path.stem).replace("_", " ")


@app.get("/api/v1/models")
def list_models():
    uploaded = [{"id": p.stem, "name": _name_from(p), "category": "custom", "description": f"Imported 3D asset ({p.stat().st_size // 1024} KB)",
                 "asset_url": f"/assets/{p.name}", "built_in": False}
                for p in sorted(UPLOAD_DIR.iterdir()) if p.is_file() and p.suffix.lower() in {".glb", ".gltf"}]
    return {"items": [BUILTIN] + uploaded}


@app.post("/api/v1/models", dependencies=[Depends(require_admin)])
async def upload_model(file: UploadFile = File(...)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".glb", ".gltf"}:
        raise HTTPException(400, "Only .glb and .gltf files are supported.")
    stem = re.sub(r"[^A-Za-z0-9_ -]", "", Path(file.filename).stem)[:40].strip().replace(" ", "_") or "model"
    target = UPLOAD_DIR / f"{stem}-{uuid.uuid4().hex[:8]}{suffix}"
    size, head = 0, b""
    with target.open("wb") as out:
        while chunk := await file.read(1024 * 1024):
            if not head:
                head = chunk[:4]
            size += len(chunk)
            if size > MAX_UPLOAD:
                out.close(); target.unlink(missing_ok=True)
                raise HTTPException(413, "Model exceeds 50 MB upload limit.")
            out.write(chunk)
    if (suffix == ".glb" and head != b"glTF") or (suffix == ".gltf" and head[:1] != b"{"):
        target.unlink(missing_ok=True)
        raise HTTPException(400, "File content does not look like a valid glTF/GLB asset.")
    return {"id": target.stem, "name": _name_from(target), "asset_url": f"/assets/{target.name}"}


@app.delete("/api/v1/models/{model_id}", dependencies=[Depends(require_admin)])
def delete_model(model_id: str):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", model_id):
        raise HTTPException(400, "Bad id.")
    for ext in (".glb", ".gltf"):
        p = UPLOAD_DIR / f"{model_id}{ext}"
        if p.exists():
            p.unlink()
            return {"deleted": model_id}
    raise HTTPException(404, "Model not found.")


# ------------------------------------------------------------------- engine
def _check_params(asset: str, params: dict) -> None:
    selects = {x["key"] for x in assets.spec(asset)["selects"]}
    for k, v in params.items():
        if isinstance(v, str) and k not in selects:
            raise HTTPException(422, f"{k} must be a number")


def _run(payload: SimulationRequest) -> dict:
    if payload.asset not in assets.ORDER:
        raise HTTPException(400, "Unknown asset.")
    _check_params(payload.asset, payload.parameters)
    result = assets.run(payload.asset, payload.parameters, payload.horizons_days)
    try:
        insight.plan_cost(payload.asset, result["parameters"], result["plan"])
    except Exception:
        pass
    result.update(simulation_id=str(uuid.uuid4()), created_at=datetime.now(timezone.utc).isoformat(), model_id=payload.model_id, asset_id=payload.asset)
    # compatibility with the first prototype's response shape
    result["active_prediction"] = result["horizons"][0]
    result["timeline_forecast"] = result["horizons"]
    result["input_parameters"] = result["parameters"]
    if payload.save:
        storage.save_simulation(result)
    sensors.STATE["results"][payload.asset] = result
    return result


@app.get("/api/v1/assets")
def list_assets():
    return {"items": assets.listing()}


@app.get("/api/v1/assets/{asset}/spec")
def asset_spec(asset: str):
    if asset not in assets.ORDER:
        raise HTTPException(404, "Unknown asset.")
    return assets.spec(asset)


@app.get("/api/v1/engine/spec")
def engine_spec():
    return assets.spec("pipeline")


@app.get("/api/v1/config")
def public_config():
    """Firebase web config, read from env at runtime. These values are public by design; security comes from Firestore rules."""
    keys = {"apiKey": "FIREBASE_API_KEY", "authDomain": "FIREBASE_AUTH_DOMAIN", "projectId": "FIREBASE_PROJECT_ID", "appId": "FIREBASE_APP_ID", "storageBucket": "FIREBASE_STORAGE_BUCKET", "messagingSenderId": "FIREBASE_MESSAGING_SENDER_ID"}
    cfg = {k: os.environ.get(v, "") for k, v in keys.items()}
    ok = all(cfg[k] for k in ("apiKey", "authDomain", "projectId", "appId"))
    return {"firebase": {k: v for k, v in cfg.items() if v} if ok else None}


@app.post("/api/v1/engine/run")
def engine_run(payload: SimulationRequest):
    return _run(payload)


@app.post("/api/v1/engine/uncertainty")
def engine_uncertainty(payload: SimulationRequest):
    if payload.asset not in assets.ORDER:
        raise HTTPException(400, "Unknown asset.")
    _check_params(payload.asset, payload.parameters)
    return insight.uncertainty(payload.asset, payload.parameters)


@app.post("/api/v1/engine/fix")
def engine_fix(payload: FixRequest):
    if payload.asset not in assets.ORDER:
        raise HTTPException(400, "Unknown asset.")
    _check_params(payload.asset, payload.parameters)
    return insight.what_if(payload.asset, payload.parameters, payload.fixes)


@app.post("/api/v1/simulate")
def simulate(payload: SimulationRequest):
    if payload.model_id != BUILTIN["id"]:
        raise HTTPException(400, "Unknown simulation model.")
    return _run(payload)


@app.post("/api/v1/engine/surrogate")
def engine_surrogate(payload: SimulationRequest):
    if payload.asset not in assets.ORDER:
        raise HTTPException(400, "Unknown asset.")
    _check_params(payload.asset, payload.parameters)
    return surrogate.predict(payload.parameters, [0, 1, 2, 3, 5, 7, 10, 12, 15], payload.asset)


@app.get("/api/v1/simulations")
def simulations(limit: int = 30, asset: str | None = None):
    return {"items": storage.list_simulations(min(max(limit, 1), 100), asset)[:limit]}


@app.get("/api/v1/simulations/{simulation_id}")
def simulation_detail(simulation_id: str):
    r = storage.get_simulation(simulation_id)
    if not r:
        raise HTTPException(404, "Simulation not found.")
    return r


@app.delete("/api/v1/simulations/{simulation_id}")
def simulation_delete(simulation_id: str):
    if not storage.delete_simulation(simulation_id):
        raise HTTPException(404, "Simulation not found.")
    return {"deleted": simulation_id}


@app.get("/api/v1/simulations/{simulation_id}/forecast")
def simulation_forecast(simulation_id: str):
    r = storage.get_simulation(simulation_id)
    if not r:
        raise HTTPException(404, "Simulation not found.")
    return {"simulation_id": simulation_id, "timeline_forecast": r["timeline_forecast"], "timeline": r["timeline"]}


# ------------------------------------------------------------ sensors/alerts
@app.get("/api/v1/sensors")
def get_sensors(asset: str = "pipeline"):
    if asset not in assets.ORDER:
        raise HTTPException(400, "Unknown asset.")
    return sensors.snapshot(asset)


@app.get("/api/v1/alerts")
def get_alerts():
    return {"items": storage.list_alerts()}


@app.post("/api/v1/alerts/{alert_id}/ack")
def ack_alert(alert_id: int):
    if not storage.ack_alert(alert_id):
        raise HTTPException(404, "Open alert not found.")
    return {"acknowledged": alert_id}


@app.delete("/api/v1/alerts")
def clear_alerts():
    storage.clear_alerts()
    return {"cleared": True}


@app.get("/api/v1/ai/models")
def ai_models():
    return model_menu()


@app.post("/api/v1/ai/ask")
def ai_ask(payload: AIRequest):
    return answer_question(payload)


@app.get("/api/v1/mail/status")
def mail_status():
    return {"configured": mailer.configured()}


@app.post("/api/v1/mail/alert")
def mail_alert(p: MailAlert, request: Request, background: BackgroundTasks):
    if not mailer.configured():
        raise HTTPException(503, "Email is not set up on this server yet. The owner must add the email settings in Render.")
    ip = _ip(request)
    if _limited("m:" + ip, 5):
        raise HTTPException(429, "Too many email requests. Try again in a minute.")
    to = p.to.strip().lower()
    if not mailer.valid_email(to):
        raise HTTPException(422, "That email address does not look right.")
    if p.asset not in assets.ORDER:
        raise HTTPException(404, "Unknown asset.")
    name = assets.spec(p.asset)["asset"]["label"]
    key = f"{p.asset}:{p.key or p.headline}"
    why = mailer.reserve(to, key, dedupe=p.level != "test")   # limits apply to test emails too
    if why:
        if p.level == "test":
            raise HTTPException(429, why)
        return {"sent": False, "reason": why}
    host = request.headers.get("host", "")   # only links back to this very site may appear in an email
    link = p.link if host and re.match(rf"^https?://{re.escape(host)}(/|$)", p.link) else ""
    headline = "Test email: alerts are working" if p.level == "test" else p.headline
    lines = ["This is a test message from GENESIS."] if p.level == "test" else [l[:200] for l in p.lines]
    if p.level == "test":  # sent right away so a wrong setting shows a clear message
        subject, text, html = mailer.build(name, "warning", headline, lines, link)
        try:
            mailer.send(to, subject, text, html)
        except Exception as e:  # noqa: BLE001
            mailer.release(to, key)
            raise HTTPException(502, str(e)[:300] or "The mail service could not be reached.")
        return {"sent": True}
    background.add_task(mailer.dispatch, to, key, name, p.level, headline, lines, link)
    return {"sent": True}


app.mount("/assets", StaticFiles(directory=str(UPLOAD_DIR)), name="assets")
DIST = BASE.parent / "frontend" / "dist"
if DIST.exists():  # keep last: serves the website at /
    app.mount("/", StaticFiles(directory=str(DIST), html=True), name="web")
