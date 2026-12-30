import io
from fastapi.testclient import TestClient
from app.main import app
from app import engine
import numpy as np

client = TestClient(app)


def test_health():
    assert client.get("/health").status_code == 200


def test_models_and_spec():
    assert any(x["id"] == "underground-pipeline-demo" for x in client.get("/api/v1/models").json()["items"])
    spec = client.get("/api/v1/engine/spec").json()
    assert len(spec["parameters"]) >= 19 and "defaults" in spec


def test_simulation_compat_and_shape():
    r = client.post("/api/v1/simulate", json={"model_id": "underground-pipeline-demo", "parameters": {}})
    assert r.status_code == 200
    b = r.json()
    assert [x["day"] for x in b["timeline_forecast"]] == [2, 5, 10, 30]
    assert "failure_risk_pct" in b["active_prediction"]
    assert len(b["segments"]) == 24 and len(b["timeline"]) == 16 and b["sensitivity"]
    assert client.get(f"/api/v1/simulations/{b['simulation_id']}").status_code == 200


def test_parameters_are_clamped_and_validated():
    r = client.post("/api/v1/engine/run", json={"parameters": {"pressure_psi": 99999}})
    assert r.status_code == 200 and r.json()["parameters"]["pressure_psi"] == 3000
    assert client.post("/api/v1/engine/run", json={"parameters": {"pressure_psi": "abc"}}).status_code == 422


def test_physics_monotonic():
    base = engine.normalise({})
    yrs = np.array([10.0])
    r0 = engine.evaluate(base, yrs)["risk"][0]
    assert engine.evaluate(base | {"pressure_psi": 1500}, yrs)["risk"][0] > r0
    assert engine.evaluate(base | {"soil_ph": 3.5, "chloride_ppm": 4000}, yrs)["risk"][0] > r0
    assert engine.evaluate(base | {"cp_effectiveness_pct": 100, "coating": "3lpe"}, yrs)["risk"][0] < r0
    # stainless is weaker but does not corrode: it wins over a long horizon
    long = np.array([45.0])
    assert engine.evaluate(base | {"material": "stainless_steel"}, long)["risk"][0] < engine.evaluate(base, long)["risk"][0]


def test_sensors_alerts_flow():
    client.delete("/api/v1/alerts")
    client.post("/api/v1/engine/run", json={"parameters": {"pressure_psi": 1500}})
    s = client.get("/api/v1/sensors").json()
    assert len(s["sensors"]) >= 12
    alerts = client.get("/api/v1/alerts").json()["items"]
    assert alerts, "an over-pressure scenario should raise alerts"
    assert client.post(f"/api/v1/alerts/{alerts[0]['id']}/ack").status_code == 200


def test_upload_validation(monkeypatch):
    import app.main as m
    monkeypatch.setattr(m, "ADMIN_KEY", "k"); client.headers.update({"X-Admin-Key": "k"})
    bad = client.post("/api/v1/models", files={"file": ("x.glb", io.BytesIO(b"not a model"), "model/gltf-binary")})
    assert bad.status_code == 400
    ok = client.post("/api/v1/models", files={"file": ("pump.glb", io.BytesIO(b"glTF" + b"\0" * 20), "model/gltf-binary")})
    assert ok.status_code == 200
    mid = ok.json()["id"]
    assert client.delete(f"/api/v1/models/{mid}").status_code == 200
    client.headers.pop("X-Admin-Key")


def test_ai_local():
    r = client.post("/api/v1/engine/run", json={}).json()
    a = client.post("/api/v1/ai/ask", json={"prompt": "What matters most?", "result": r}).json()
    assert "answer" in a


def test_surrogate():
    r = client.post("/api/v1/engine/surrogate", json={}).json()
    assert r["metrics"]["r2"] > 0.8 and len(r["ml"]) == len(r["physics"])


def test_assets_bridge_and_engine():
    items = client.get("/api/v1/assets").json()["items"]
    assert [a["id"] for a in items] == ["pipeline", "bridge", "engine", "tank", "turbine", "dam", "vessel"]
    for a, n in (("bridge", 14), ("engine", 12)):
        spec = client.get(f"/api/v1/assets/{a}/spec").json()
        assert len(spec["parameters"]) >= 15
        r = client.post("/api/v1/engine/run", json={"asset": a, "parameters": {}}).json()
        assert len(r["segments"]) == n and len(r["timeline"]) == 16 and r["tiles"] and r["sensitivity"]
        s = client.get(f"/api/v1/sensors?asset={a}").json()
        assert len(s["sensors"]) >= 12 and all(x["segment"] in [c["id"] for c in r["segments"]] for x in s["sensors"])
    assert client.get("/api/v1/sensors?asset=nope").status_code == 400


def test_bridge_engine_physics_direction():
    from app.bridge import BRIDGE
    from app.machine import ENGINE
    import numpy as np
    y = np.array([[10.0]])
    b = BRIDGE.normalise({}); r0 = BRIDGE.risk_of(b, y)["risk"].mean()
    assert BRIDGE.risk_of(BRIDGE.normalise({"chloride_ppm": 3000, "crack_width_mm": 1.0}), y)["risk"].mean() > r0
    assert BRIDGE.risk_of(BRIDGE.normalise({"scour_depth_m": 4.5}), y)["risk"].mean() > r0
    e = ENGINE.normalise({}); e0 = ENGINE.risk_of(e, y)["risk"].mean()
    assert ENGINE.risk_of(ENGINE.normalise({"soot_pct": 5, "oil_hours": 1500, "load_pct": 110}), y)["risk"].mean() > e0
    assert ENGINE.risk_of(ENGINE.normalise({"cooling_eff_pct": 60, "ambient_temp_c": 50}), y)["risk"].mean() > e0


def test_engine_fuel_select_accepted():
    from fastapi.testclient import TestClient
    from app.main import app
    c = TestClient(app)
    d = c.get("/api/v1/assets/engine/spec").json()["defaults"]
    r = c.post("/api/v1/engine/run", json={"asset": "engine", "parameters": d, "horizons_days": [2, 5]})
    assert r.status_code == 200 and r.json()["asset"]["id"] == "engine"


def test_plan_and_structure_factors():
    from app import assets
    r = assets.run("engine", {}, [2])
    assert r["plan"]["items"] and all(x["status"] in ("monitor", "repair", "rebuild") for x in r["plan"]["items"])
    assert any(x["rebuild"] for x in r["plan"]["items"] if x["status"] == "rebuild")
    b1 = assets.run("bridge", {"n_arches": 1}, [2])["kpis"]["network_risk"]
    b3 = assets.run("bridge", {"n_arches": 3}, [2])["kpis"]["network_risk"]
    assert b3 < b1  # shorter spans per arch carry less thrust
    assert assets.run("engine", {"bore_mm": 130}, [2])["kpis"]["network_risk"] > assets.run("engine", {}, [2])["kpis"]["network_risk"]
    assert "plan" in assets.run("pipeline", {}, [2])


def test_uncertainty_and_fix_endpoints():
    for asset in ("pipeline", "bridge", "engine", "tank", "turbine", "dam", "vessel"):
        u = client.post("/api/v1/engine/uncertainty", json={"asset": asset, "parameters": {}}).json()
        assert len(u["years"]) == 16 and len(u["mean"]["p10"]) == 16
        assert all(lo <= hi + 1e-9 for lo, hi in zip(u["mean"]["p10"], u["mean"]["p90"]))
        assert u["at_year"]["low"] <= u["at_year"]["high"] and 0 <= u["prob_any_rebuild"] <= 100
        f = client.post("/api/v1/engine/fix", json={"asset": asset, "parameters": {}, "fixes": []}).json()
        assert f["fixes"], asset
        top = f["fixes"][0]["id"]
        f2 = client.post("/api/v1/engine/fix", json={"asset": asset, "parameters": {}, "fixes": [top, "nonsense"]}).json()
        assert f2["combined"]["ids"] == [top]
        assert f2["combined"]["after"]["mean15"] <= f2["combined"]["before"]["mean15"] + 1e-9
        assert isinstance(f2["combined"]["params"], dict)
    assert client.post("/api/v1/engine/fix", json={"asset": "boat"}).status_code == 400


def test_upload_needs_admin_key(monkeypatch):
    import app.main as m
    monkeypatch.setattr(m, "ADMIN_KEY", "")
    r = client.post("/api/v1/models", files={"file": ("a.glb", b"glTF1234", "model/gltf-binary")})
    assert r.status_code == 403
    monkeypatch.setattr(m, "ADMIN_KEY", "secret")
    r = client.post("/api/v1/models", files={"file": ("a.glb", b"glTF1234", "model/gltf-binary")})
    assert r.status_code == 401
    r = client.post("/api/v1/models", files={"file": ("a.glb", b"glTF1234", "model/gltf-binary")}, headers={"X-Admin-Key": "secret"})
    assert r.status_code == 200
    client.delete(f"/api/v1/models/{r.json()['id']}", headers={"X-Admin-Key": "secret"})


def test_security_headers_and_rate_limit(monkeypatch):
    import app.main as m
    r = client.get("/health")
    assert r.headers["x-content-type-options"] == "nosniff" and r.headers["x-frame-options"] == "DENY"
    monkeypatch.setattr(m, "RATE_API", 3); m._hits.clear()
    codes = [client.get("/api/v1/assets").status_code for _ in range(5)]
    assert 429 in codes


def test_all_assets_run_and_have_plan_cost():
    from app import assets
    for a in assets.ORDER:
        r = client.post("/api/v1/engine/run", json={"asset": a, "parameters": {}, "horizons_days": [2]})
        assert r.status_code == 200, a
        j = r.json()
        assert len(j["segments"]) >= 8 and 0 <= j["kpis"]["health_index"] <= 100
        assert "total_cost" in j["plan"]
        s = client.get(f"/api/v1/sensors?asset={a}")
        assert s.status_code == 200 and s.json()["sensors"], a


def test_public_config_without_firebase(monkeypatch):
    for k in ("FIREBASE_API_KEY", "FIREBASE_AUTH_DOMAIN", "FIREBASE_PROJECT_ID", "FIREBASE_APP_ID"):
        monkeypatch.delenv(k, raising=False)
    assert client.get("/api/v1/config").json() == {"firebase": None}
    monkeypatch.setenv("FIREBASE_API_KEY", "k"); monkeypatch.setenv("FIREBASE_AUTH_DOMAIN", "d"); monkeypatch.setenv("FIREBASE_PROJECT_ID", "p"); monkeypatch.setenv("FIREBASE_APP_ID", "a")
    assert client.get("/api/v1/config").json()["firebase"]["projectId"] == "p"


def test_select_inputs_work_for_every_asset():
    from app import assets
    for a in assets.ORDER:
        sp = client.get(f"/api/v1/assets/{a}/spec").json()
        base = {s["key"]: s["options"][0]["id"] for s in sp["selects"]}
        alt = {s["key"]: s["options"][-1]["id"] for s in sp["selects"]}
        r1 = client.post("/api/v1/engine/run", json={"asset": a, "parameters": base, "horizons_days": [2]})
        r2 = client.post("/api/v1/engine/run", json={"asset": a, "parameters": alt, "horizons_days": [2]})
        assert r1.status_code == 200 and r2.status_code == 200, a


def test_email_alert_flow(monkeypatch):
    from app import mailer
    mailer._sent.clear()
    r = client.post("/api/v1/mail/alert", json={"to": "a@b.co", "asset": "engine", "headline": "x", "lines": []})
    assert r.status_code == 503  # not configured
    for k, v in dict(SMTP_HOST="h", SMTP_USER="u@x.co", SMTP_PASSWORD="p").items():
        monkeypatch.setenv(k, v)
    got = []
    monkeypatch.setattr(mailer, "send", lambda to, s, t, h: got.append((to, s, h)))
    body = {"to": "Me@Example.com", "asset": "engine", "level": "critical", "headline": "Bearing oil film fails", "lines": ["<b>x</b>"], "key": "k1"}
    assert client.post("/api/v1/mail/alert", json=body).json()["sent"] is True
    assert got and got[0][0] == "me@example.com" and "CRITICAL" in got[0][1] and "&lt;b&gt;" in got[0][2]
    assert client.post("/api/v1/mail/alert", json=body).json()["sent"] is False  # same alert, repeated
    assert client.post("/api/v1/mail/alert", json={**body, "to": "not-an-email"}).status_code == 422
    assert client.post("/api/v1/mail/alert", json={**body, "asset": "nope"}).status_code == 404
    assert client.post("/api/v1/mail/alert", json={**body, "level": "test", "key": "t"}).json()["sent"] is True
    mailer._sent.clear()


def test_mail_providers(monkeypatch):
    from app import mailer
    for k in ("BREVO_API_KEY", "RESEND_API_KEY", "SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM", "SMTP_PORT"):
        monkeypatch.delenv(k, raising=False)
    assert mailer.provider() == "" and not mailer.configured()
    monkeypatch.setenv("SMTP_PORT", "")            # blank values must not crash
    monkeypatch.setenv("RESEND_API_KEY", "re_x"); assert mailer.provider() == "resend"
    monkeypatch.setenv("BREVO_API_KEY", "b"); assert mailer.provider() == "resend"   # brevo also needs MAIL_FROM
    monkeypatch.setenv("MAIL_FROM", "GENESIS <me@x.co>"); assert mailer.provider() == "brevo"
    calls = []
    monkeypatch.setattr(mailer, "_post", lambda url, h, b: calls.append((url, h, b)))
    mailer.send("to@x.co", "S", "T", "<p>H</p>")
    assert calls[0][0].startswith("https://api.brevo.com") and calls[0][2]["sender"] == {"name": "GENESIS", "email": "me@x.co"}
    monkeypatch.delenv("BREVO_API_KEY"); mailer.send("to@x.co", "S", "T", "<p>H</p>")
    assert calls[1][0].startswith("https://api.resend.com") and calls[1][1]["Authorization"] == "Bearer re_x"


def test_string_inputs_rejected_everywhere():
    for path, extra in (("run", {}), ("uncertainty", {}), ("fix", {"fixes": []})):
        r = client.post(f"/api/v1/engine/{path}", json={"asset": "tank", "parameters": {"fill_pct": "lots"}, **extra})
        assert r.status_code == 422, path


def test_tank_cp_sensor_reacts():
    from app import assets, sensors
    for corr, want in ((0.03, "ok"), (0.6, "alarm")):
        sensors.STATE["results"]["tank"] = assets.run("tank", {"bottom_corr_mm_yr": corr}, [365])
        cp = [s for s in sensors.snapshot("tank")["sensors"] if s["id"] == "CP-01"][0]
        assert cp["status"] == want, (corr, cp)


def test_assistant_tips_match_the_asset():
    from app.ai import _local
    from app.schemas import AIRequest
    for a, word in (("tank", "floor"), ("turbine", "blade"), ("dam", "seepage"), ("vessel", "relief")):
        res = client.post("/api/v1/engine/run", json={"asset": a, "parameters": {}, "horizons_days": [2]}).json()
        txt = _local(AIRequest(prompt="what should I fix", result=res))
        assert word in txt.lower() and "valve closure" not in txt.lower(), a


def test_mail_link_and_limits(monkeypatch):
    from app import mailer, main as m
    m._hits.clear(); mailer._sent.clear()
    monkeypatch.setattr(mailer, "provider", lambda: "resend")
    sent = []
    monkeypatch.setattr(mailer, "send", lambda to, s, t, h: sent.append(h))
    body = {"to": "a@b.co", "asset": "engine", "level": "critical", "headline": "x", "lines": [], "key": "k1", "link": "https://evil.example/login"}
    assert client.post("/api/v1/mail/alert", json=body).json()["sent"] is True
    assert "evil.example" not in sent[0]
    assert client.post("/api/v1/mail/alert", json=body).json()["sent"] is False   # same alert again: refused
    mailer._sent.clear()
