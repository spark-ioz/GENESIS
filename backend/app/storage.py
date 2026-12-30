import json, os, sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

DB_URL = os.getenv("DATABASE_URL", "sqlite:///./genesis.db")
DB_PATH = Path(DB_URL.replace("sqlite:///", "")) if DB_URL.startswith("sqlite:///") else Path("./genesis.db")
if not DB_PATH.is_absolute():
    DB_PATH = Path(__file__).resolve().parents[1] / DB_PATH


@contextmanager
def connect():
    """Open the database, commit on success (roll back on error) and always close the handle."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    try:
        with c:
            yield c
    finally:
        c.close()


def init_db():
    with connect() as c:
        c.execute("CREATE TABLE IF NOT EXISTS simulations (id TEXT PRIMARY KEY, created_at TEXT, payload TEXT NOT NULL)")
        c.execute("""CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, sensor_id TEXT NOT NULL, segment TEXT,
            level TEXT NOT NULL, message TEXT NOT NULL, value REAL, status TEXT NOT NULL DEFAULT 'open')""")


def save_simulation(result):
    with connect() as c:
        c.execute("INSERT OR REPLACE INTO simulations VALUES (?,?,?)",
                  (result["simulation_id"], result["created_at"], json.dumps(result)))


def get_simulation(simulation_id):
    with connect() as c:
        row = c.execute("SELECT payload FROM simulations WHERE id=?", (simulation_id,)).fetchone()
    return json.loads(row["payload"]) if row else None


def list_simulations(limit=30, asset=None):
    out = []
    with connect() as c:
        # scan newest first and filter by asset as we go, so one busy asset cannot hide the others
        for row in c.execute("SELECT payload FROM simulations ORDER BY created_at DESC LIMIT 600"):
            r = json.loads(row["payload"])
            k = r.get("kpis")
            if not k or (asset and r.get("asset_id", "pipeline") != asset):  # legacy rows / other asset
                continue
            out.append(dict(simulation_id=r["simulation_id"], created_at=r["created_at"], asset_id=r.get("asset_id", "pipeline"), parameters=r["parameters"], kpis=k,
                            timeline=[dict(year=t["year"], network_risk=t["network_risk"]) for t in r["timeline"]]))
            if len(out) >= limit:
                break
    return out


def delete_simulation(simulation_id):
    with connect() as c:
        return c.execute("DELETE FROM simulations WHERE id=?", (simulation_id,)).rowcount


# ---- alerts
def open_alert(sensor_id, segment, level, message, value):
    with connect() as c:
        # an acknowledged alert still counts as "known": the same condition must not re-open it on the next poll
        row = c.execute("SELECT id, level FROM alerts WHERE sensor_id=? AND status IN ('open','acknowledged') ORDER BY id DESC LIMIT 1", (sensor_id,)).fetchone()
        if row and row["level"] == level:
            return None
        if row:  # escalate/de-escalate: close the old one
            c.execute("UPDATE alerts SET status='resolved' WHERE sensor_id=? AND status IN ('open','acknowledged')", (sensor_id,))
        c.execute("INSERT INTO alerts (created_at,sensor_id,segment,level,message,value) VALUES (?,?,?,?,?,?)",
                  (datetime.now(timezone.utc).isoformat(), sensor_id, segment, level, message, value))


def resolve_alert_for_sensor(sensor_id):
    with connect() as c:
        c.execute("UPDATE alerts SET status='resolved' WHERE sensor_id=? AND status IN ('open','acknowledged')", (sensor_id,))


def list_alerts(limit=100):
    with connect() as c:
        return [dict(r) for r in c.execute("SELECT * FROM alerts ORDER BY id DESC LIMIT ?", (limit,))]


def ack_alert(alert_id):
    with connect() as c:
        return c.execute("UPDATE alerts SET status='acknowledged' WHERE id=? AND status='open'", (alert_id,)).rowcount


def clear_alerts():
    with connect() as c:
        c.execute("DELETE FROM alerts")
