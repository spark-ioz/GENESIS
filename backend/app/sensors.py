"""Simulated live telemetry. Readings are derived from the latest model run for each asset, so changing the
scenario changes what the sensors report. There is no real hardware behind these values."""
import math
import time
from typing import Any

from . import engine as E
from . import storage

STATE: dict[str, Any] = {"results": {}}


def _n(sid: str, t: float, amp: float) -> float:
    h = sum(ord(c) for c in sid)
    return amp * (0.6 * math.sin(t * 0.9 + h) + 0.4 * math.sin(t * 2.3 + h * 1.7) + 0.15 * math.sin(t * 7.1 + h * 3))


def _risk(res, seg):
    s = next((x for x in (res or {}).get("segments", []) if x["id"] == seg), None)
    return s["risk"] if s else 0.0


def _p(res, d):
    return (res or {}).get("parameters") or d


# (id, name, unit, component, mode, warn, alarm, fn(p, risk, t, sid))  mode: high = alarm above, low = alarm below
def pipeline_sensors():
    head = lambda seg: 1.0 - 0.015 * int(seg[1:]) if int(seg[1:]) <= 12 else 0.88  # noqa: E731
    rows = []
    for sid, name, seg in [("P-01", "Pump discharge pressure", "S01"), ("P-02", "Trunk mid pressure", "S06"), ("P-03", "Trunk end pressure", "S12"), ("P-04", "Branch A pressure", "S14"), ("P-05", "Branch D pressure", "S20")]:
        rows.append((sid, name, "psi", seg, "high", lambda p: p["pressure_psi"] * 1.1, lambda p: p["pressure_psi"] * 1.25,
                     lambda p, r, t, s, seg=seg: p["pressure_psi"] * head(seg) * (1 + _n(s, t, 0.012))))
    rows += [("F-01", "Inlet flow", "m/s", "S02", "high", lambda p: 3.5, lambda p: 5.0, lambda p, r, t, s: max(0, p["flow_velocity_m_s"] * (1 + _n(s, t, 0.03)))),
             ("F-02", "Outlet flow", "m/s", "S11", "high", lambda p: 3.5, lambda p: 5.0, lambda p, r, t, s: max(0, p["flow_velocity_m_s"] * (1 + _n(s, t, 0.03)))),
             ("T-01", "Fluid temperature", "°C", "S03", "high", lambda p: 45, lambda p: 60, lambda p, r, t, s: p["temperature_c"] + _n(s, t, 0.6))]
    for sid, seg in [("A-01", "S05"), ("A-02", "S15"), ("A-03", "S22")]:
        rows.append((sid, f"Acoustic leak {seg}", "dB", seg, "high", lambda p: 55, lambda p: 72, lambda p, r, t, s: 34 + 0.38 * r + p["flow_velocity_m_s"] + _n(s, t, 1.6)))
    rows += [("V-01", "Pump vibration", "mm/s", "S01", "high", lambda p: 4.5, lambda p: 7.1, lambda p, r, t, s: 1.8 + 0.25 * p["flow_velocity_m_s"] + 0.1 * p["pressure_psi"] / 100 + _n(s, t, 0.25)),
             ("C-01", "CP potential", "mV", "S09", "cp", lambda p: -850, lambda p: -750, lambda p, r, t, s: -(500 + 4.2 * p["cp_effectiveness_pct"]) + _n(s, t, 6)),
             ("M-01", "Soil moisture S16", "%", "S16", "high", lambda p: 80, lambda p: 92, lambda p, r, t, s: min(100, p["soil_humidity_pct"] + _n(s, t, 1.5)))]
    return rows


def bridge_sensors():
    return [("SG-01", "Crown strain", "µε", "B05", "high", lambda p: 450, lambda p: 650, lambda p, r, t, s: 120 + 4.2 * r + 0.002 * p["traffic_load_kn_m"] * 1000 / 45 * 1.6 + _n(s, t, 14)),
            ("SG-02", "Left springing strain", "µε", "B03", "high", lambda p: 450, lambda p: 650, lambda p, r, t, s: 150 + 4.0 * r + _n(s, t, 14)),
            ("SG-03", "Right springing strain", "µε", "B07", "high", lambda p: 450, lambda p: 650, lambda p, r, t, s: 148 + 4.0 * r + _n(s, t, 14)),
            ("AC-01", "Deck vibration", "mm/s", "B13", "high", lambda p: 8, lambda p: 15, lambda p, r, t, s: 1.2 + p["adt"] / 20000 * 0.8 + p["heavy_pct"] * 0.04 + abs(_n(s, t, 1.4))),
            ("TL-01", "Left abutment tilt", "mdeg", "B01", "high", lambda p: 4, lambda p: 8, lambda p, r, t, s: 0.4 + 0.08 * r + p["scour_depth_m"] * 0.5 + _n(s, t, 0.1)),
            ("TL-02", "Right abutment tilt", "mdeg", "B02", "high", lambda p: 4, lambda p: 8, lambda p, r, t, s: 0.4 + 0.08 * r + p["scour_depth_m"] * 0.45 + _n(s, t, 0.1)),
            ("SC-01", "Scour depth", "m", "B01", "high", lambda p: p["foundation_embed_m"] * 0.4, lambda p: p["foundation_embed_m"] * 0.6, lambda p, r, t, s: p["scour_depth_m"] + _n(s, t, 0.03)),
            ("WS-01", "Wind speed", "m/s", "B09", "high", lambda p: 22, lambda p: 32, lambda p, r, t, s: max(0, p["wind_speed_m_s"] * 0.45 + 3 + _n(s, t, 3))),
            ("TP-01", "Rib temperature", "°C", "B05", "high", lambda p: 40, lambda p: 55, lambda p, r, t, s: 14 + p["temp_range_c"] * 0.4 + _n(s, t, 0.8)),
            ("CK-01", "Crack meter", "mm", "B12", "high", lambda p: 0.3, lambda p: 0.6, lambda p, r, t, s: p["crack_width_mm"] + _n(s, t, 0.01)),
            ("LC-01", "Column load cell", "kN", "B09", "high", lambda p: 3800, lambda p: 5000, lambda p, r, t, s: 1500 * p["deck_width_m"] / 14 + p["traffic_load_kn_m"] * 12 + _n(s, t, 40)),
            ("HM-01", "Deck humidity", "%", "B14", "high", lambda p: 85, lambda p: 95, lambda p, r, t, s: p["humidity_pct"] + _n(s, t, 1.2))]


def engine_sensors():
    return [("OP-01", "Oil pressure", "bar", "E12", "low", lambda p: 3.0, lambda p: 2.0, lambda p, r, t, s: 5.2 - 0.02 * (p["oil_temp_c"] - 90) - 0.02 * r + _n(s, t, 0.08)),
            ("OT-01", "Oil temperature", "°C", "E12", "high", lambda p: 105, lambda p: 120, lambda p, r, t, s: p["oil_temp_c"] + _n(s, t, 0.6)),
            ("CT-01", "Coolant temperature", "°C", "E10", "high", lambda p: 95, lambda p: 105, lambda p, r, t, s: p["coolant_temp_c"] + (100 - p["cooling_eff_pct"]) * 0.2 + _n(s, t, 0.5)),
            ("ET-01", "Exhaust temperature", "°C", "E09", "high", lambda p: 620, lambda p: 680, lambda p, r, t, s: p["exhaust_temp_c"] + _n(s, t, 6)),
            ("BP-01", "Boost pressure", "bar", "E09", "high", lambda p: 3.0, lambda p: 3.6, lambda p, r, t, s: p["boost_bar"] + _n(s, t, 0.04)),
            ("VB-01", "Vibration", "mm/s", "E07", "high", lambda p: 7, lambda p: 11, lambda p, r, t, s: p["vibration_mm_s"] + _n(s, t, 0.3)),
            ("RP-01", "Speed", "rpm", "E07", "high", lambda p: p["rpm"] * 1.05, lambda p: p["rpm"] * 1.1, lambda p, r, t, s: p["rpm"] + _n(s, t, 3)),
            ("KW-01", "Generator load", "kW", "E07", "high", lambda p: p["rated_power_kw"] * 1.0, lambda p: p["rated_power_kw"] * 1.1, lambda p, r, t, s: p["rated_power_kw"] * p["load_pct"] / 100 + _n(s, t, 8)),
            ("BT-01", "Main bearing temperature", "°C", "E08", "high", lambda p: 100, lambda p: 115, lambda p, r, t, s: p["oil_temp_c"] + 8 + 0.2 * r + _n(s, t, 0.7)),
            ("CP-03", "Cylinder 3 peak pressure", "bar", "E03", "high", lambda p: 180, lambda p: 210, lambda p, r, t, s: 120 + 0.75 * p["load_pct"] + _n(s, t, 2)),
            ("FP-01", "Fuel rail pressure", "bar", "E11", "low", lambda p: 1300, lambda p: 1100, lambda p, r, t, s: 1600 - 3 * r + _n(s, t, 12)),
            ("AF-01", "Air filter ΔP", "kPa", "E09", "high", lambda p: 5, lambda p: 7, lambda p, r, t, s: p["filter_dp_kpa"] + _n(s, t, 0.06))]


SETS = {"pipeline": pipeline_sensors, "bridge": bridge_sensors, "engine": engine_sensors}
DEFAULT_PARAMS = {"pipeline": E.DEFAULTS}


def definitions(asset: str):
    return [dict(id=r[0], component=r[3]) for r in SETS[asset]()]


def snapshot(asset: str = "pipeline") -> dict[str, Any]:
    t = time.time(); res = STATE["results"].get(asset)
    from .assets import ASSETS
    defaults = E.DEFAULTS if asset == "pipeline" else ASSETS[asset].defaults
    p = _p(res, defaults)
    out = []
    for sid, name, unit, seg, mode, warn_f, alarm_f, fn in SETS[asset]():
        val = fn(p, _risk(res, seg), t, sid); warn, alarm = warn_f(p), alarm_f(p)
        if mode == "cp":
            status = "ok" if p.get("cp_effectiveness_pct", 0) <= 0 else ("alarm" if val > alarm else "warn" if val > warn else "ok")
        elif mode == "low":
            status = "alarm" if val <= alarm else "warn" if val <= warn else "ok"
        else:
            status = "alarm" if val >= alarm else "warn" if val >= warn else "ok"
        out.append(dict(id=sid, name=name, unit=unit, segment=seg, value=round(val, 2), status=status, warn=round(warn, 2), alarm=round(alarm, 2)))
        key = f"{asset}:{sid}"
        if status == "ok":
            storage.resolve_alert_for_sensor(key)
        else:
            storage.open_alert(key, seg, status, f"{name}: {val:.1f} {unit} ({'alarm' if status == 'alarm' else 'warning'} limit {alarm if status == 'alarm' else warn:g} {unit})", val)
    return dict(timestamp=t, asset=asset, sensors=out, source="simulated")
