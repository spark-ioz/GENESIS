"""Concrete gravity dam screening model: sliding, overturning, toe compression, seepage and piping, concrete ageing, spillway and gate capacity."""
import numpy as np

from .core import Asset, rng, tile

NAMES = [("Left monolith", "block", "Dam body"), ("Central monolith", "block", "Dam body"), ("Right monolith", "block", "Dam body"), ("Spillway", "spill", "Spillway"), ("Spillway gates", "gate", "Spillway"),
         ("Upstream face", "face", "Dam body"), ("Left abutment", "abut", "Foundation"), ("Right abutment", "abut", "Foundation"), ("Drainage gallery and drains", "drain", "Foundation"), ("Toe and stilling basin", "toe", "Foundation")]
_r = rng("genesis-dam")
COMPS = [dict(id=f"D{i + 1:02d}", name=n, role=r, zone=z, weak=float(_r.uniform(0.9, 1.1))) for i, (n, r, z) in enumerate(NAMES)]
N = len(COMPS)
col = lambda xs: np.asarray(xs, dtype=float)[:, None]  # noqa: E731
WEAK = col([c["weak"] for c in COMPS])
A_SLIDE = col([1.0, 1.1, 1.0, 0.9, 0, 0, 0.9, 0.9, 0, 0.8])
A_OT = col([1.0, 1.1, 1.0, 0.9, 0, 0, 0, 0, 0, 0.9])
A_COMP = col([0, 0, 0, 0, 0, 0, 0, 0, 0, 1.0])
A_SEEP = col([0, 0, 0, 0, 0, 0.7, 1.0, 1.0, 1.0, 0.9])
A_CONC = col([0.9, 0.9, 0.9, 1.0, 0, 1.0, 0, 0, 0, 0.9])
A_FLOOD = col([0, 0, 0, 1.0, 1.0, 0, 0, 0, 0, 0])

ROCK = {"granite": dict(pipe=1.3, label="Granite"), "limestone": dict(pipe=0.8, label="Limestone (karst)"), "sandstone": dict(pipe=0.9, label="Sandstone"), "shale": dict(pipe=0.6, label="Weak shale")}
SPEC = [
    ("dam_height_m", "Dam height", "m", 10, 200, 60, 1, "Structure"), ("base_width_m", "Base width", "m", 8, 180, 48, 1, "Structure"), ("crest_width_m", "Crest width", "m", 3, 20, 8, 0.5, "Structure"),
    ("reservoir_pct", "Reservoir level", "% of height", 30, 105, 88, 1, "Loads"), ("tailwater_m", "Tailwater depth", "m", 0, 30, 5, 0.5, "Loads"), ("flood_surge_m", "Flood surge above level", "m", 0, 12, 2, 0.5, "Loads"),
    ("seismic_pga_g", "Seismic PGA", "g", 0, 0.6, 0.08, 0.01, "Loads"), ("dam_age_years", "Dam age", "yr", 0, 120, 35, 1, "Condition"), ("concrete_mpa", "Concrete strength", "MPa", 12, 50, 28, 1, "Condition"),
    ("friction_angle_deg", "Foundation friction angle", "°", 25, 55, 42, 1, "Foundation"), ("cohesion_kpa", "Foundation cohesion", "kPa", 0, 1200, 250, 10, "Foundation"),
    ("drain_eff_pct", "Drain efficiency", "%", 0, 100, 75, 1, "Foundation"), ("seepage_lps", "Measured seepage", "L/s", 0, 300, 18, 1, "Foundation"),
    ("freeze_thaw_cycles", "Freeze-thaw cycles per year", "/yr", 0, 150, 25, 1, "Environment"), ("asr_index", "Alkali-silica reaction", "0-10", 0, 10, 1, 0.5, "Environment"),
    ("spillway_ratio", "Spillway capacity / design flood", "x", 0.4, 2.0, 1.3, 0.05, "Spillway"), ("gate_condition_pct", "Gate condition", "%", 30, 100, 90, 1, "Spillway"),
    ("silt_depth_m", "Silt depth at dam", "m", 0, 25, 3, 0.5, "Spillway"), ("inspection_age_years", "Years since inspection", "yr", 0, 20, 3, 1, "Condition"),
]
SELECTS = [dict(key="rock", label="Foundation rock", options=[dict(id=k, label=v["label"]) for k, v in ROCK.items()])]
DEFAULTS = {s[0]: s[5] for s in SPEC} | {"rock": "granite"}
LS = dict(sliding="Sliding", overturning="Overturning", toe_compression="Toe compression", seepage_piping="Seepage and piping", concrete_ageing="Concrete ageing", flood_capacity="Spillway and gate capacity")
METRICS = [("uplift", "Uplift force", "MN/m", 1), ("stress", "Toe stress", "MPa", 2), ("strength", "Concrete strength left", "%", 0), ("level", "Water level", "m", 1)]
GW, GC = 9.81, 24.0


def evaluate(p, years):
    y = np.asarray(years, dtype=float); shape = (N, y.shape[-1]); rock = ROCK[p["rock"]]
    H, B, b = p["dam_height_m"], p["base_width_m"], min(p["crest_width_m"], p["base_width_m"] - 1)
    T = p["dam_age_years"] + y
    h = np.minimum(H * p["reservoir_pct"] / 100.0 + p["flood_surge_m"], H * 1.05)             # water level (m), flood adds to it
    area = (b + B) / 2 * H; Wt = GC * area                                                     # kN per metre of dam
    xbar = (b * H * b / 2 + (B - b) * H / 2 * (b + (B - b) / 3)) / area                       # centroid from the heel
    arm_w = B - xbar                                                                           # lever arm about the toe
    # concrete ageing reduces cohesion, strength and drains clog
    ret = np.clip(1 - 0.0016 * T * (1 + p["freeze_thaw_cycles"] / 60) - 0.01 * p["asr_index"] * T / 20.0, 0.3, 1.0)
    drain = np.clip(p["drain_eff_pct"] / 100 - 0.006 * T * WEAK, 0.0, 1.0)
    F = 0.5 * GW * h ** 2                                                                      # hydrostatic kN/m
    U = 0.5 * GW * B * (h + p["tailwater_m"]) * (1 - 0.6 * drain)                              # uplift kN/m
    Eq = p["seismic_pga_g"] * Wt + 0.7 * p["seismic_pga_g"] * GW * h ** 2 / 2
    c = p["cohesion_kpa"] * ret
    sf_slide = np.where(A_SLIDE > 0, (c * B + np.maximum(Wt - U, 1) * np.tan(np.radians(p["friction_angle_deg"]))) / (F + Eq) * (0.8 + 0.2 * A_SLIDE), 60.0)
    mres = Wt * arm_w
    mover = F * h / 3 + U * 2 * B / 3 + Eq * H / 3
    sf_ot = np.where(A_OT > 0, mres / mover * WEAK * (0.8 + 0.2 * A_OT), 60.0)
    V = np.maximum(Wt - U, 1)
    ecc = np.abs(B / 2 - (mres - mover) / V)
    sig_toe = V / B * (1 + 6 * np.minimum(ecc, B / 2) / B) / 1000.0                           # MPa
    sf_comp = np.where(A_COMP > 0, 0.4 * p["concrete_mpa"] * ret / np.maximum(sig_toe, 1e-3), 60.0)
    # seepage and piping
    grad = (h - p["tailwater_m"]) / np.maximum(B * 0.9, 1)
    seep = p["seepage_lps"] * (1 + 0.02 * y) * (1 + (1 - drain))
    sf_seep = np.where(A_SEEP > 0, 1.45 * rock["pipe"] * (1 + drain) / np.maximum(grad * (1 + seep / 120.0), 1e-3) * (0.8 + 0.2 * A_SEEP), 60.0)
    sf_conc = np.where(A_CONC > 0, ret * (0.8 + 0.2 * A_CONC) / 0.45, 60.0)
    # flood capacity falls with gate wear and silt
    cap = p["spillway_ratio"] * (p["gate_condition_pct"] / 100) ** 0.7 * (1 - 0.015 * p["silt_depth_m"]) * (1 - 0.004 * y * (1.2 - p["gate_condition_pct"] / 100)) * np.where(A_FLOOD > 0, 1.0, 1.0)
    free = 0.9 + 4.0 * np.maximum((H * 1.05 - h) / H, 0.0)
    sf_flood = np.where(A_FLOOD > 0, cap * A_FLOOD * free / 0.75, 60.0)
    sf = dict(sliding=sf_slide, overturning=sf_ot, toe_compression=sf_comp, seepage_piping=sf_seep, concrete_ageing=sf_conc, flood_capacity=sf_flood)
    sf = {k: np.broadcast_to(v, shape).copy() for k, v in sf.items()}
    sigma = 0.27 + 0.02 * p["inspection_age_years"] + 0.008 * y
    met = dict(uplift=np.broadcast_to(U / 1000, shape), stress=np.broadcast_to(sig_toe, shape), strength=np.broadcast_to(ret * 100, shape), level=np.broadcast_to(h + 0 * y, shape))
    return dict(sf=sf, sigma=np.broadcast_to(sigma, shape), metrics=met)


def tiles(p, now, comps, k, wi):
    st = float(now["metrics"]["stress"][9, 0]); ret = float(now["metrics"]["strength"][0, 0]); u = float(now["metrics"]["uplift"][0, 0])
    return [tile("Health index", f"{k['health_index']:.0f}", "/100", k["state"], k["network_risk"]), tile("Mean risk", f"{k['network_risk']:.1f}", "%", "across 10 components", k["network_risk"]),
            tile("Worst component", k["worst_segment"], "", f"{k['worst_risk']:.1f} % risk", k["worst_risk"]), tile("Toe stress", f"{st:.2f}", "MPa", "compression", None if st < 4 else 50),
            tile("Concrete strength left", f"{ret:.0f}", "%", "of original", None if ret > 80 else 50), tile("Uplift", f"{u:.1f}", "MN/m", "under the dam", None),
            tile("Time to 50 % risk", ">100" if k["rul_capped"] else f"{k['rul_years']:.0f}", "yr", "first component to cross", 80 if k["rul_years"] < 5 else 50 if k["rul_years"] < 12 else 8)]


def diagnostics(p, comps, sf, rul, capped):
    n = []
    if sf["sliding"] < 1.5: n.append("Sliding margin is below the usual 1.5 target. Check drains, uplift pressure and foundation shear strength.")
    if sf["overturning"] < 1.5: n.append("Overturning margin is thin. Lower the reservoir or add weight or anchors.")
    if sf["seepage_piping"] < 1.5: n.append("Seepage gradients are high. Check drain flows and look for new wet spots downstream.")
    if sf["concrete_ageing"] < 1.5: n.append("Concrete strength has fallen. Core samples and a survey for cracks would show how far it has gone.")
    if sf["flood_capacity"] < 1.2: n.append("Spillway and gate capacity is low for the design flood. Service the gates and remove silt.")
    if p["drain_eff_pct"] < 50: n.append("Drains are working poorly, which raises uplift under the dam. Clean or re-drill them.")
    if p["gate_condition_pct"] < 70: n.append("Gate condition is poor. A gate that sticks during a flood is a major hazard.")
    if p["inspection_age_years"] > 5: n.append("The last inspection is old, so uncertainty is wide.")
    crit = [c["id"] for c in comps if c["risk"] >= 70]
    if crit: n.append("Critical components: " + ", ".join(crit) + ".")
    if not n: n.append("No screening threshold was triggered. That is not evidence the dam is safe.")
    return n


DAM = Asset("dam", "Dam", "component", "components", "Concrete gravity dam", "Dam monoliths, spillway with gates, abutments and drainage.", SPEC, SELECTS, DEFAULTS, COMPS, evaluate, LS, METRICS, tiles, diagnostics, "1.0")
