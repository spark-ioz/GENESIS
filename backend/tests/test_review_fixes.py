import os, tempfile
import numpy as np
import pytest

from app import assets, storage, surrogate


@pytest.fixture()
def db(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "DB_PATH", tmp_path / "t.db")
    storage.init_db()


def _sim(i, asset):
    return {"simulation_id": f"{asset}{i}", "created_at": f"2026-01-01T00:00:{i:02d}", "asset_id": asset, "parameters": {}, "kpis": {"network_risk": 1},
            "timeline": [{"year": 0, "network_risk": 1}]}


def test_history_not_hidden_by_other_asset(db):
    storage.save_simulation(_sim(0, "bridge"))
    for i in range(1, 49):
        storage.save_simulation(_sim(i, "tank"))
    assert len(storage.list_simulations(12, "bridge")) == 1
    assert len(storage.list_simulations(12, "tank")) == 12


def test_acknowledged_alert_does_not_reopen(db):
    storage.open_alert("tank:CP-01", "S1", "alarm", "m", 1.0)
    a = storage.list_alerts()[0]
    storage.ack_alert(a["id"])
    storage.open_alert("tank:CP-01", "S1", "alarm", "m", 1.0)          # same condition on the next poll
    assert [x["status"] for x in storage.list_alerts()] == ["acknowledged"]
    storage.open_alert("tank:CP-01", "S1", "warn", "m", 1.0)           # condition changed -> new alert, old one closed
    assert sorted(x["status"] for x in storage.list_alerts()) == ["open", "resolved"]
    storage.resolve_alert_for_sensor("tank:CP-01")                      # back to normal -> a later recurrence alerts again
    storage.open_alert("tank:CP-01", "S1", "warn", "m", 1.0)
    assert [x["status"] for x in storage.list_alerts()].count("open") == 1


@pytest.mark.parametrize("asset", ["pipeline", "tank", "dam"])
def test_horizon_uses_worst_part_at_that_horizon(asset):
    for params in ({}, {"soil_humidity_pct": 0, "settlement_mm": 20}):
        r = assets.run(asset, params, [365])
        year1 = r["timeline"][1]["worst_risk"]
        assert r["horizons"][0]["failure_risk_pct"] >= year1 - 0.15   # was lower when another part overtook the one that is worst today


def test_unsaved_preview(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main
    c = TestClient(main.app)
    before = len(storage.list_simulations(100))
    c.post("/api/v1/engine/run", json={"asset": "bridge", "parameters": {}, "horizons_days": [2], "save": False})
    assert len(storage.list_simulations(100)) == before
    c.post("/api/v1/engine/run", json={"asset": "bridge", "parameters": {}, "horizons_days": [2]})
    assert len(storage.list_simulations(100)) == before + 1


@pytest.mark.parametrize("asset", assets.ORDER)
def test_surrogate_every_asset(asset):
    r = surrogate.predict({}, [0, 5, 10, 15], asset)
    assert r["metrics"]["r2"] > 0.8 and r["metrics"]["near_mae"] < 8
    assert all(l <= m <= h for l, m, h in zip(r["ml_low"], r["ml"], r["ml_high"]))
    assert len(r["physics"]) == 4 and r["factors"]


def test_assistant_explains_why_ai_is_unavailable(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main
    for k in ("AI_API_BASE_URL", "AI_API_KEY", "AI_MODEL"):
        monkeypatch.delenv(k, raising=False)
    r = TestClient(main.app).post("/api/v1/ai/ask", json={"prompt": "hi", "parameters": {}, "result": None}).json()
    assert r["mode"] == "local_rules" and "AI_API_KEY" in r["external_ai_error"]
    monkeypatch.setenv("AI_API_BASE_URL", "http://127.0.0.1:9/v1"); monkeypatch.setenv("AI_API_KEY", "SECRET-XYZ"); monkeypatch.setenv("AI_MODEL", "m")
    r = TestClient(main.app).post("/api/v1/ai/ask", json={"prompt": "hi", "parameters": {}, "result": None}).json()
    assert "SECRET-XYZ" not in str(r) and r["external_ai_error"]
