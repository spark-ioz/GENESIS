"""GENESIS model engine.

A vectorised, physics-informed screening model for buried pressure pipelines.
It combines textbook relations (Barlow hoop stress, Joukowsky surge, Spangler ring
deflection, modified-B31G burst pressure with a corrosion defect, Miner fatigue,
soil-corrosivity points) into limit-state safety factors and converts them to
failure scores with a lognormal reliability formulation.

It is a SCREENING tool. It is not a design code check and must not be used to make
safety decisions without validation by qualified engineers and real field data.
"""
from __future__ import annotations

import hashlib
from typing import Any

import numpy as np
from scipy.special import ndtr

N_SEGMENTS = 24
SOIL_ZONES = ["Clay", "Silty clay", "Sand", "Gravel", "Marsh", "Rock fill"]

# ---------------------------------------------------------------- materials
# smys: yield / design strength (MPa); E: modulus (MPa); corr: relative corrosion susceptibility
# alpha: thermal expansion (1/K); cov: base uncertainty (lognormal sigma); metal: bool
MATERIALS: dict[str, dict[str, Any]] = {
    "carbon_steel":    dict(label="Carbon steel (X52)", smys=358, E=200e3, corr=1.00, alpha=12e-6, cov=0.30, metal=True,  nu=0.30, defl_limit=5.0),
    "ductile_iron":    dict(label="Ductile iron",       smys=300, E=170e3, corr=0.65, alpha=11e-6, cov=0.34, metal=True,  nu=0.28, defl_limit=3.0),
    "cast_iron":       dict(label="Cast iron (legacy)", smys=140, E=100e3, corr=0.85, alpha=10e-6, cov=0.50, metal=True,  nu=0.26, defl_limit=1.5),
    "stainless_steel": dict(label="Stainless steel 316", smys=240, E=193e3, corr=0.04, alpha=16e-6, cov=0.28, metal=True,  nu=0.30, defl_limit=5.0),
    "hdpe":            dict(label="HDPE PE100",         smys=20,  E=900,   corr=0.0,  alpha=140e-6, cov=0.38, metal=False, nu=0.45, defl_limit=7.5),
    "grp":             dict(label="GRP / FRP",          smys=110, E=15e3,  corr=0.02, alpha=25e-6, cov=0.36, metal=False, nu=0.25, defl_limit=5.0),
}
# protection efficiency when new, and characteristic life (years)
COATINGS: dict[str, tuple[float, float, str]] = {
    "none":          (0.00, 1.0,  "Bare"),
    "coal_tar":      (0.70, 35.0, "Coal-tar enamel"),
    "fbe":           (0.85, 45.0, "Fusion-bonded epoxy"),
    "3lpe":          (0.93, 70.0, "3-layer polyethylene"),
    "cement_mortar": (0.60, 40.0, "Cement-mortar"),
}

# name, label, unit, min, max, default, step, group
SPEC: list[tuple[str, str, str, float, float, float, float, str]] = [
    ("outer_diameter_mm", "Outer diameter", "mm", 100, 3000, 900, 10, "Pipe geometry"),
    ("wall_thickness_mm", "Wall thickness", "mm", 3, 80, 11, 0.5, "Pipe geometry"),
    ("burial_depth_m", "Burial depth", "m", 0.3, 6, 1.8, 0.1, "Pipe geometry"),
    ("pipe_age_years", "Pipe age", "yr", 0, 150, 34, 1, "Pipe geometry"),
    ("pressure_psi", "Operating pressure", "psi", 0, 3000, 380, 10, "Operating"),
    ("temperature_c", "Fluid temperature", "°C", -20, 120, 25, 1, "Operating"),
    ("flow_velocity_m_s", "Flow velocity", "m/s", 0, 15, 2, 0.1, "Operating"),
    ("closure_time_s", "Valve closure time", "s", 0.1, 120, 8, 0.1, "Operating"),
    ("cycles_per_day", "Pressure cycles", "/day", 0, 500, 24, 1, "Operating"),
    ("soil_humidity_pct", "Soil moisture", "%", 0, 100, 55, 1, "Soil chemistry"),
    ("soil_ph", "Soil pH", "pH", 2, 12, 7, 0.1, "Soil chemistry"),
    ("resistivity_ohm_cm", "Soil resistivity", "Ω·cm", 100, 50000, 2400, 100, "Soil chemistry"),
    ("chloride_ppm", "Chloride", "ppm", 0, 10000, 80, 10, "Soil chemistry"),
    ("sulfate_ppm", "Sulfate", "ppm", 0, 10000, 150, 10, "Soil chemistry"),
    ("cp_effectiveness_pct", "Cathodic protection", "%", 0, 100, 0, 1, "Soil chemistry"),
    ("traffic_load_kn", "Wheel load", "kN", 0, 600, 100, 5, "External loads"),
    ("seismic_pga_g", "Seismic PGA", "g", 0, 1.2, 0.05, 0.01, "External loads"),
    ("pit_depth_mm", "Largest pit depth", "mm", 0, 40, 1.6, 0.1, "Defects & inspection"),
    ("defect_length_mm", "Defect length", "mm", 0, 1000, 50, 5, "Defects & inspection"),
    ("inspection_age_years", "Years since inspection", "yr", 0, 30, 6, 1, "Defects & inspection"),
]
NUM = {s[0]: s for s in SPEC}
DEFAULTS: dict[str, Any] = {s[0]: s[5] for s in SPEC} | {"material": "carbon_steel", "coating": "fbe"}

G = 9.80665


def spec_payload() -> dict[str, Any]:
    return {
        "parameters": [dict(key=s[0], label=s[1], unit=s[2], min=s[3], max=s[4], default=s[5], step=s[6], group=s[7]) for s in SPEC],
        "materials": [dict(id=k, label=v["label"]) for k, v in MATERIALS.items()],
        "coatings": [dict(id=k, label=v[2]) for k, v in COATINGS.items()],
        "defaults": DEFAULTS,
    }


# ----------------------------------------------------------------- physics
def soil_points(res, ph, hum, cl, so4):
    """Soil corrosivity score adapted from the AWWA C105 point system (continuous version)."""
    p_res = np.interp(res, [500, 1500, 1800, 2100, 2500, 3000, 5000], [12, 10, 8, 5, 2, 1, 0])
    p_ph = np.interp(ph, [0, 2, 4, 6.5, 8.5, 10, 12], [5, 5, 3, 0, 0, 1.5, 3])
    p_hum = 3.0 * (np.asarray(hum) / 100.0) ** 1.5
    p_cl = np.interp(cl, [0, 100, 500, 2000, 10000], [0, 1, 2.5, 4, 6])
    p_so4 = np.interp(so4, [0, 200, 1000, 5000, 10000], [0, 0.5, 1.5, 3, 4])
    return p_res + p_ph + p_hum + p_cl + p_so4


def evaluate(p: dict[str, Any], years) -> dict[str, np.ndarray]:
    """Evaluate the model for parameters ``p`` (scalars or broadcastable arrays) at ``years`` from now."""
    mat = MATERIALS[p["material"]]
    eff0, life, _ = COATINGS[p["coating"]]
    dy = np.asarray(years, dtype=float)
    f = lambda k: np.asarray(p[k], dtype=float)  # noqa: E731

    D, t0, H = f("outer_diameter_mm"), f("wall_thickness_mm"), f("burial_depth_m")
    T_age = f("pipe_age_years") + dy
    P = f("pressure_psi") * 0.00689476  # MPa
    temp = f("temperature_c")
    v = f("flow_velocity_m_s")

    # ---- corrosion ----------------------------------------------------
    score = soil_points(f("resistivity_ohm_cm"), f("soil_ph"), f("soil_humidity_pct"), f("chloride_ppm"), f("sulfate_ppm"))
    tfac = np.clip(1.04 ** (temp - 20.0), 0.5, 4.0)
    ext_rate = (0.010 + 0.0062 * score) * mat["corr"] * tfac  # mm/yr, bare metal
    int_rate = 0.005 * (1 + 0.15 * v ** 1.5) * tfac * (mat["corr"] > 0.5) + 0.002 * mat["corr"]
    cp = 0.85 * f("cp_effectiveness_pct") / 100.0

    def ext_loss(T):  # integral of ext_rate * (1 - coating efficiency(t))
        return ext_rate * (1 - cp) * (T - eff0 * life * (1 - np.exp(-T / life)))

    gen_loss = np.minimum(ext_loss(T_age) + int_rate * T_age, 0.9 * t0)
    t_eff = np.maximum(t0 - gen_loss, 0.05 * t0)
    pitting_factor = 1.8
    pit = f("pit_depth_mm") + pitting_factor * np.maximum(ext_loss(T_age) - ext_loss(f("pipe_age_years")), 0)
    pit = np.minimum(pit, t_eff)
    L_def = f("defect_length_mm") * (1 + 0.02 * dy)

    # ---- material strength --------------------------------------------
    derate = 1 - 0.007 * np.maximum(temp - 20, 0) if not mat["metal"] else 1 - 0.0004 * np.maximum(temp - 80, 0)
    Sy = mat["smys"] * np.clip(derate, 0.3, 1.0)
    S_flow = Sy + (69 if mat["metal"] else 0)
    E = mat["E"]

    # ---- surge (Joukowsky) --------------------------------------------
    K = 2.2e9
    a = np.sqrt(K / 1000.0) / np.sqrt(1 + (K * D) / (E * 1e6 * t_eff))
    dP_full = 1000.0 * a * v / 1e6
    surge = dP_full * np.minimum(1.0, 2 * 800.0 / (a * np.maximum(f("closure_time_s"), 0.05)))
    P_peak = P + surge

    # ---- stresses -----------------------------------------------------
    sig_h = P_peak * D / (2 * t_eff)
    eps_seis = 0.3 * f("seismic_pga_g") * 1.0 / 200.0
    sig_a = mat["nu"] * sig_h + E * eps_seis + E * mat["alpha"] * (temp - 15.0) * (1 if mat["metal"] else 0.3)
    sig_eq = np.sqrt(np.maximum(sig_h ** 2 - sig_h * sig_a + sig_a ** 2, 1e-9))

    # ---- ring deflection (Spangler / Iowa) -----------------------------
    gamma = 19e-6  # N/mm3
    Wc = gamma * (H * 1000.0) * D
    W_wheel = f("traffic_load_kn") * 1.3
    Wl = 3 * W_wheel / (2 * np.pi * np.maximum(H, 0.3) ** 2) * 1e-3 * D  # N/mm
    r = D / 2.0
    EI = E * t_eff ** 3 / 12.0
    defl_mm = (1.5 * Wc + Wl) * 0.1 * r ** 3 / (EI + 0.061 * 7.0 * r ** 3)
    defl_pct = 100 * defl_mm / D

    # ---- burial/burst with defect (modified B31G) ----------------------
    dt = np.minimum(pit / t_eff, 0.95)
    z = L_def ** 2 / (D * t_eff)
    M = np.where(z <= 50, np.sqrt(np.maximum(1 + 0.6275 * z - 0.003375 * z ** 2, 1e-6)), 3.3 + 0.032 * z)
    Pb = (2 * t_eff * S_flow / D) * (1 - 0.85 * dt) / (1 - 0.85 * dt / M)

    # ---- fatigue (Miner) ----------------------------------------------
    d_sig = (surge + 0.1 * P) * D / (2 * t_eff)
    N = f("cycles_per_day") * 365.0 * T_age
    Nf = 2e12 / np.maximum(d_sig, 1.0) ** 3 * (1.0 if mat["metal"] else 0.6)
    damage = N / Nf

    # ---- safety factors -------------------------------------------------
    brittle = 0.8 if p["material"] == "cast_iron" else 1.0
    sf = {
        "burst": brittle * Pb / np.maximum(P_peak, 1e-6),
        "yield": brittle * Sy / np.maximum(sig_eq, 1e-6),
        "ring_deflection": mat["defl_limit"] / np.maximum(defl_pct, 1e-6),
        "through_wall_leak": np.maximum(1 - pit / t_eff, 0.01) / 0.2,
        "fatigue": 1.0 / np.maximum(damage, 1e-6),
    }
    sigma = mat["cov"] + 0.015 * f("inspection_age_years") + 0.008 * dy
    pf = {k: ndtr(-np.log(np.clip(s, 1e-3, 1e6)) / sigma) for k, s in sf.items()}
    survive = np.ones_like(sf["burst"])
    for v_ in pf.values():
        survive = survive * (1 - v_)
    risk = 100 * (1 - survive)

    return dict(
        risk=risk, wall_loss=gen_loss, remaining_wall=t_eff, pit_depth=pit, hoop_stress=sig_h,
        equiv_stress=sig_eq, surge_mpa=surge, peak_pressure_mpa=P_peak, burst_pressure_mpa=Pb,
        ring_deflection_pct=defl_pct, fatigue_damage=damage, corrosion_rate=ext_rate * (1 - cp) + int_rate,
        soil_score=np.broadcast_to(score, risk.shape), wave_speed=a, sf=sf, pf=pf,
    )


# ----------------------------------------------------------------- segments
def _rng(seed: str) -> np.random.Generator:
    return np.random.default_rng(int(hashlib.sha256(seed.encode()).hexdigest()[:12], 16))


def segment_layout() -> list[dict[str, Any]]:
    """Name/role/zone for the 24 network sections. Matches the 3D scene's section order."""
    rng = _rng("genesis-network")
    segs = []
    for i in range(N_SEGMENTS):
        trunk = i < 12
        segs.append(dict(
            id=f"S{i + 1:02d}", index=i, role="trunk" if trunk else "branch",
            name=f"Trunk main {i + 1}" if trunk else f"Branch {chr(65 + (i - 12) // 2)}-{(i - 12) % 2 + 1}",
            zone=SOIL_ZONES[int(rng.integers(0, len(SOIL_ZONES)))],
            res_mult=float(rng.uniform(0.35, 1.5)), hum_add=float(rng.uniform(-12, 22)),
            ph_add=float(rng.uniform(-1.0, 0.6)), depth_add=float(rng.uniform(-0.5, 0.9)),
            age_add=float(rng.uniform(-3, 10)), pit_mult=float(rng.choice([0.2, 0.5, 1.0, 1.5, 2.2], p=[.2, .3, .28, .14, .08])),
            cl_mult=float(rng.uniform(0.5, 3.0)),
        ))
    return segs


SEGMENTS = segment_layout()
SEGMENT_ARRAYS: dict[str, np.ndarray] = {
    k: np.array([s[k] for s in SEGMENTS]) for k in ("res_mult", "hum_add", "ph_add", "depth_add", "age_add", "pit_mult", "cl_mult")
}


def segment_params(base: dict[str, Any]) -> dict[str, Any]:
    """Expand base parameters into per-segment arrays (shape [N,1]) so time can broadcast on axis 1."""
    a = SEGMENT_ARRAYS
    col = lambda x: np.asarray(x, dtype=float)[:, None]  # noqa: E731
    trunk = np.array([s["role"] == "trunk" for s in SEGMENTS])
    idx = np.arange(N_SEGMENTS)
    head = np.where(trunk, 1.0 - 0.015 * idx, 0.88 - 0.01 * (idx - 12))  # pressure falls away from the pump
    out = dict(base)
    out["pressure_psi"] = col(base["pressure_psi"] * head)
    out["resistivity_ohm_cm"] = col(np.clip(base["resistivity_ohm_cm"] * a["res_mult"], 100, 50000))
    out["soil_humidity_pct"] = col(np.clip(base["soil_humidity_pct"] + a["hum_add"], 0, 100))
    out["soil_ph"] = col(np.clip(base["soil_ph"] + a["ph_add"], 2, 12))
    out["chloride_ppm"] = col(np.clip(base["chloride_ppm"] * a["cl_mult"], 0, 10000))
    out["burial_depth_m"] = col(np.clip(base["burial_depth_m"] + a["depth_add"], 0.3, 6))
    out["pipe_age_years"] = col(np.clip(base["pipe_age_years"] + a["age_add"], 0, 150))
    scale = np.where(trunk, 1.0, 0.6)
    out["pit_depth_mm"] = col(base["pit_depth_mm"] * a["pit_mult"] * np.where(trunk, 1.0, 0.75))
    out["outer_diameter_mm"] = col(base["outer_diameter_mm"] * scale)
    out["wall_thickness_mm"] = col(np.maximum(base["wall_thickness_mm"] * np.where(trunk, 1.0, 0.75), 2.0))
    return out


def normalise(raw: dict[str, Any] | None) -> dict[str, Any]:
    p = dict(DEFAULTS)
    for k, v in (raw or {}).items():
        if k in NUM:
            lo, hi = NUM[k][3], NUM[k][4]
            p[k] = float(min(max(float(v), lo), hi))
        elif k == "material" and v in MATERIALS:
            p[k] = v
        elif k == "coating" and v in COATINGS:
            p[k] = v
    return p


def classify(risk: float) -> tuple[str, str]:
    if risk < 20:
        return "OPTIMAL", "#3ecf8e"
    if risk < 45:
        return "WATCH", "#ffb020"
    if risk < 70:
        return "STRESS_WARNING", "#ff7a1a"
    return "CRITICAL", "#ff3b30"


def _point(day_years: float, res: dict, idx=None) -> dict[str, Any]:
    pick = (lambda a: float(a)) if idx is None else (lambda a: float(a[idx]))
    risk = pick(res["risk"])
    state, tint = classify(risk)
    rem = pick(res["remaining_wall"])
    return dict(
        day=round(day_years * 365), year=round(day_years, 3), failure_risk_pct=round(risk, 2),
        wall_loss_mm=round(pick(res["wall_loss"]), 4), remaining_wall_mm=round(rem, 4),
        pit_depth_mm=round(pick(res["pit_depth"]), 3), hoop_stress_mpa=round(pick(res["hoop_stress"]), 2),
        equiv_stress_mpa=round(pick(res["equiv_stress"]), 2), surge_mpa=round(pick(res["surge_mpa"]), 3),
        peak_pressure_mpa=round(pick(res["peak_pressure_mpa"]), 3), burst_pressure_mpa=round(pick(res["burst_pressure_mpa"]), 3),
        ring_deflection_pct=round(pick(res["ring_deflection_pct"]), 3), fatigue_damage=float(f"{pick(res['fatigue_damage']):.3e}"),
        corrosion_rate_mm_yr=round(pick(res["corrosion_rate"]), 4), leak_probability_pct=round(100 * pick(res["pf"]["through_wall_leak"]), 2),
        safety_factors={k: round(pick(v), 3) for k, v in res["sf"].items()},
        state=state, corrosion_tint_hex=tint, leak_alert_active=bool(risk >= 70),
        mesh_scale_radial=round(1 + min(0.12, pick(res["ring_deflection_pct"]) / 100), 5),
        flow_particle_speed=round(0.6 + 0.25 * 0, 3), confidence=None,
    )


def rul_years(years: np.ndarray, risk: np.ndarray, threshold: float = 50.0) -> tuple[float, bool]:
    above = np.where(risk >= threshold)[0]
    if not len(above):
        return float(years[-1]), True
    i = above[0]
    if i == 0:
        return 0.0, False
    y0, y1, r0, r1 = years[i - 1], years[i], risk[i - 1], risk[i]
    return float(y0 + (threshold - r0) / max(r1 - r0, 1e-9) * (y1 - y0)), False


ASSET_META = dict(id="pipeline", label="Pipeline", noun="section", nouns="sections", title="Buried water main",
                  blurb="24-section buried main network with valves, hydrants and chambers.",
                  limit_states=dict(burst="Burst (defect)", **{"yield": "Combined yield"}, ring_deflection="Ring deflection", through_wall_leak="Through-wall leak", fatigue="Fatigue"))
SENS_KEYS = [k for k in NUM if k not in ("outer_diameter_mm",)]


def sensitivity(base: dict[str, Any], at_year: float = 10.0) -> list[dict[str, Any]]:
    """One-at-a-time ±20 % perturbation of every numeric input on the network-mean risk."""
    def net(p):
        return float(np.mean(evaluate(segment_params(p), np.array([[at_year]]))["risk"]))
    base_risk = net(base)
    rows = []
    for k in SENS_KEYS:
        lo, hi, val = NUM[k][3], NUM[k][4], base[k]
        step = max(abs(val) * 0.2, (hi - lo) * 0.05)
        up, dn = dict(base), dict(base)
        up[k], dn[k] = min(val + step, hi), max(val - step, lo)
        r_up, r_dn = net(up), net(dn)
        rows.append(dict(key=k, label=NUM[k][1], low=round(r_dn - base_risk, 3), high=round(r_up - base_risk, 3),
                         swing=round(abs(r_up - r_dn), 3), direction=1 if r_up >= r_dn else -1, group=NUM[k][7]))
    tot = sum(r["swing"] for r in rows) or 1.0
    for r in rows:
        r["share"] = round(r["swing"] / tot, 4)
    return sorted(rows, key=lambda r: -r["swing"])


def run(raw: dict[str, Any] | None, horizons_days: list[int] | None = None, years_max: int = 15) -> dict[str, Any]:
    base = normalise(raw)
    horizons_days = horizons_days or [2, 5, 10, 30]
    seg = segment_params(base)

    grid = np.arange(0, 101, dtype=float)[None, :]
    res = evaluate(seg, grid)  # [segments, 101]
    net_risk = np.mean(res["risk"], axis=0)  # mean network risk per year
    worst = np.max(res["risk"], axis=0)
    rul, capped = rul_years(grid[0], worst)

    timeline = []
    for y in range(0, years_max + 1):
        timeline.append(dict(year=y, network_risk=round(float(net_risk[y]), 2), worst_risk=round(float(worst[y]), 2),
                             best_risk=round(float(np.min(res["risk"][:, y])), 2),
                             min_wall_mm=round(float(np.min(res["remaining_wall"][:, y])), 3)))

    # per-segment now (year 0) and heatmap over time
    now = evaluate(seg, np.array([[0.0]]))
    segments = []
    for i, s in enumerate(SEGMENTS):
        r_now = float(now["risk"][i, 0])
        state, tint = classify(r_now)
        segments.append(dict(
            id=s["id"], index=i, name=s["name"], role=s["role"], zone=s["zone"], risk=round(r_now, 2), state=state, tint=tint,
            remaining_wall_mm=round(float(now["remaining_wall"][i, 0]), 3), pit_depth_mm=round(float(now["pit_depth"][i, 0]), 3),
            corrosion_rate_mm_yr=round(float(now["corrosion_rate"][i, 0]), 4), soil_score=round(float(now["soil_score"][i, 0]), 2),
            hoop_stress_mpa=round(float(now["hoop_stress"][i, 0]), 1),
            governing=min(now["sf"], key=lambda k: float(now["sf"][k][i, 0])),
            risk_series=[round(float(x), 1) for x in res["risk"][i, 0:years_max + 1:1]],
            rul_years=round(rul_years(grid[0], res["risk"][i])[0], 1),
            metrics=[dict(label="Soil zone", value=s["zone"], unit=""), dict(label="Remaining wall", value=round(float(now["remaining_wall"][i, 0]), 2), unit="mm"),
                     dict(label="Deepest pit", value=round(float(now["pit_depth"][i, 0]), 2), unit="mm"), dict(label="Corrosion rate", value=round(float(now["corrosion_rate"][i, 0]), 3), unit="mm/yr"),
                     dict(label="Hoop stress", value=round(float(now["hoop_stress"][i, 0]), 0), unit="MPa"), dict(label="Soil score", value=round(float(now["soil_score"][i, 0]), 1), unit="pts")],
        ))

    # day horizons evaluated on the network's worst-case section (matches the "active prediction" semantics)
    worst_i = int(np.argmax(now["risk"][:, 0]))
    horizon_pts = []
    for d in horizons_days:
        # the section that is worst AT THIS horizon (it can differ from the one that is worst today)
        wd = int(np.argmax(evaluate(seg, np.array([[d / 365.0]]))["risk"][:, 0]))
        r = evaluate({k: (v[wd:wd + 1] if isinstance(v, np.ndarray) and v.ndim == 2 else v) for k, v in seg.items()},
                     np.array([[d / 365.0]]))
        pt = _point_2d(d / 365.0, r)
        pt["cols"] = [dict(label="Wall left", value=f"{pt['remaining_wall_mm']:.2f} mm"), dict(label="Pit", value=f"{pt['pit_depth_mm']:.2f} mm"), dict(label="Hoop", value=f"{pt['hoop_stress_mpa']:.0f} MPa")]
        horizon_pts.append(pt)

    sf_now = {k: round(float(np.min(v[:, 0])), 3) for k, v in now["sf"].items()}
    governing = min(sf_now, key=sf_now.get)
    state, tint = classify(float(worst[0]))
    sens = sensitivity(base)
    notes = diagnostics(base, segments, sf_now, rul, capped)

    kp = dict(
            network_risk=round(float(net_risk[0]), 2), worst_risk=round(float(worst[0]), 2))
    tiles = [
        dict(k="Health index", v=f"{100 - kp['network_risk']:.0f}", unit="/100", d=state, risk=kp["network_risk"]),
        dict(k="Mean risk", v=f"{kp['network_risk']:.1f}", unit="%", d="across 24 sections", risk=kp["network_risk"]),
        dict(k="Worst section", v=SEGMENTS[worst_i]["id"], unit="", d=f"{kp['worst_risk']:.1f} % risk", risk=kp["worst_risk"]),
        dict(k="Wall remaining", v=f"{float(np.min(now['remaining_wall'])):.1f}", unit="mm", d=f"of {base['wall_thickness_mm']:g} mm nominal", risk=None),
        dict(k="Time to 50 % risk", v=(">100" if capped else f"{rul:.0f}"), unit="yr", d="first section to cross", risk=(80 if rul < 5 else 50 if rul < 12 else 8)),
        dict(k="Leak probability", v=f"{float(np.max(now['pf']['through_wall_leak'])) * 100:.1f}", unit="%", d="worst section", risk=float(np.max(now['pf']['through_wall_leak'])) * 100),
    ]
    return dict(
        asset=ASSET_META, tiles=tiles,
        model_version="genesis-engine-1.0", engine="physics_limit_state_v1",
        parameters=base, timeline=timeline, segments=segments,
        plan=__import__('app.plan', fromlist=['build']).build('pipeline', segments, res, ASSET_META['limit_states'], years_max),
        horizons=horizon_pts, kpis=dict(
            network_risk=round(float(net_risk[0]), 2), worst_risk=round(float(worst[0]), 2), worst_segment=SEGMENTS[worst_i]["id"],
            min_remaining_wall_mm=round(float(np.min(now["remaining_wall"])), 3),
            rul_years=round(rul, 1), rul_capped=capped, governing_limit_state=governing, safety_factors=sf_now,
            leak_probability_pct=round(float(np.max(now["pf"]["through_wall_leak"])) * 100, 2),
            surge_mpa=round(float(np.max(now["surge_mpa"])), 3), peak_pressure_mpa=round(float(np.max(now["peak_pressure_mpa"])), 3),
            mean_corrosion_rate=round(float(np.mean(now["corrosion_rate"])), 4), state=state, tint=tint,
            segments_critical=sum(1 for s in segments if s["risk"] >= 70), segments_warning=sum(1 for s in segments if 45 <= s["risk"] < 70),
            health_index=round(100 - float(net_risk[0]), 1),
        ),
        sensitivity=sens, diagnostics=notes,
        disclaimer="Screening-level model. Not a design-code check or a validated probability of failure.",
    )


def _point_2d(year: float, res: dict) -> dict[str, Any]:
    flat = {k: (v if not isinstance(v, np.ndarray) else v.reshape(-1)) for k, v in res.items() if k not in ("sf", "pf")}
    flat["sf"] = {k: v.reshape(-1) for k, v in res["sf"].items()}
    flat["pf"] = {k: v.reshape(-1) for k, v in res["pf"].items()}
    return _point(year, flat, 0)


def diagnostics(p: dict[str, Any], segs, sf, rul, capped) -> list[str]:
    n = []
    if sf["burst"] < 2: n.append(f"Burst safety factor is {sf['burst']:.2f} on the weakest section — pressure or remaining wall governs.")
    if sf["ring_deflection"] < 2: n.append("Ring deflection is approaching the allowable limit; check burial depth, bedding and traffic loading.")
    if sf["through_wall_leak"] < 2.5: n.append("Deepest pit is eating into the wall ligament; schedule an inline inspection or repair.")
    if p["pressure_psi"] > 600: n.append("Operating pressure is high for this wall thickness; review surge control and design pressure.")
    if p["soil_ph"] < 5.0: n.append("Acidic soil raises corrosion rates; coating integrity and cathodic protection matter.")
    if p["chloride_ppm"] > 500: n.append("Chloride is elevated. Pitting is likely to accelerate at coating holidays.")
    if p["material"] == "carbon_steel" and p["cp_effectiveness_pct"] < 40 and p["resistivity_ohm_cm"] < 2000:
        n.append("Low-resistivity soil with weak cathodic protection is the typical recipe for external corrosion.")
    if p["inspection_age_years"] > 10: n.append("The last inspection is old, so uncertainty is inflated. A new inspection would narrow the estimate.")
    crit = [s["id"] for s in segs if s["risk"] >= 70]
    if crit: n.append("Critical sections: " + ", ".join(crit) + ".")
    if capped: n.append("No section reaches 50 % risk within 100 years under these inputs.")
    elif rul < 15: n.append(f"The first section crosses 50 % risk in about {rul:.0f} years.")
    if not n: n.append("No screening threshold was triggered. That is not evidence of structural safety.")
    return n
