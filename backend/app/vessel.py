"""Pressure vessel screening model (ASME-style): hoop strength, wall loss, pressure-cycle fatigue, creep, support stress, relief valve readiness."""
import numpy as np

from .core import Asset, rng, tile

NAMES = [("Shell course 1", "shell", "Shell"), ("Shell course 2", "shell", "Shell"), ("Top head", "head", "Heads"), ("Bottom head", "head", "Heads"), ("Inlet nozzle N1", "nozzle", "Nozzles"),
         ("Outlet nozzle N2", "nozzle", "Nozzles"), ("Manway", "nozzle", "Nozzles"), ("Support skirt", "support", "Support"), ("Relief valve", "psv", "Safety"), ("Girth weld", "weld", "Shell")]
_r = rng("genesis-vessel")
COMPS = [dict(id=f"V{i + 1:02d}", name=n, role=r, zone=z, sev=float(_r.uniform(0.92, 1.1))) for i, (n, r, z) in enumerate(NAMES)]
N = len(COMPS)
col = lambda xs: np.asarray(xs, dtype=float)[:, None]  # noqa: E731
SEV = col([c["sev"] for c in COMPS])
A_HOOP = col([1.0, 1.0, 0.9, 0.9, 0.85, 0.85, 0.8, 0, 0, 0.9])
A_WALL = col([1.0, 1.0, 1.0, 1.0, 0.9, 0.9, 0.9, 0, 0, 0.95])
A_FAT = col([0.5, 0.5, 0.6, 0.6, 1.0, 1.0, 0.9, 0, 0, 0.8])
A_CREEP = col([1.0, 1.0, 0.9, 0.9, 0.8, 0.8, 0.8, 0, 0, 1.0])
A_SUP = col([0, 0, 0, 0, 0, 0, 0, 1.0, 0, 0])
A_PSV = col([0, 0, 0, 0, 0, 0, 0, 0, 1.0, 0])

MAT = {"carbon": dict(label="Carbon steel SA-516-70", S=138.0, uts=485.0, Tc=370.0, corr=1.0), "stainless": dict(label="Stainless steel 304", S=115.0, uts=515.0, Tc=500.0, corr=0.1),
       "crmo": dict(label="1.25Cr-0.5Mo", S=138.0, uts=485.0, Tc=480.0, corr=0.7)}
FLUID = {"steam": dict(label="Steam", k=0.7), "hydrocarbon": dict(label="Hydrocarbon", k=1.0), "sour": dict(label="Sour gas (H2S)", k=2.5), "amine": dict(label="Amine", k=1.8), "air": dict(label="Compressed air", k=0.5)}
SPEC = [
    ("diameter_mm", "Inside diameter", "mm", 500, 4500, 1800, 50, "Structure"), ("length_m", "Tangent length", "m", 2, 35, 8, 0.5, "Structure"), ("wall_mm", "Shell wall thickness", "mm", 6, 100, 28, 1, "Structure"),
    ("skirt_t_mm", "Support skirt thickness", "mm", 6, 40, 16, 1, "Structure"), ("design_pressure_bar", "Design pressure", "bar", 2, 120, 25, 1, "Duty"), ("operating_pressure_bar", "Operating pressure", "bar", 1, 120, 19, 1, "Duty"),
    ("design_temp_c", "Design temperature", "°C", 20, 600, 380, 5, "Duty"), ("operating_temp_c", "Operating temperature", "°C", 20, 600, 350, 5, "Duty"), ("cycles_per_day", "Pressure cycles per day", "/day", 0, 100, 30, 1, "Duty"),
    ("pressure_swing_pct", "Pressure swing per cycle", "%", 0, 100, 40, 1, "Duty"), ("vessel_age_years", "Vessel age", "yr", 0, 60, 12, 1, "Condition"), ("corr_rate_mm_yr", "Corrosion rate", "mm/yr", 0, 1.0, 0.08, 0.01, "Condition"),
    ("weld_flaw_mm", "Largest weld flaw", "mm", 0, 25, 2, 0.5, "Condition"), ("psv_test_age_years", "Years since relief valve test", "yr", 0, 12, 2, 1, "Condition"), ("inspection_age_years", "Years since inspection", "yr", 0, 20, 3, 1, "Condition"),
]
SELECTS = [dict(key="material", label="Material", options=[dict(id=k, label=v["label"]) for k, v in MAT.items()]), dict(key="fluid", label="Process fluid", options=[dict(id=k, label=v["label"]) for k, v in FLUID.items()])]
DEFAULTS = {s[0]: s[5] for s in SPEC} | {"material": "carbon", "fluid": "hydrocarbon"}
LS = dict(hoop_strength="Hoop strength", wall_loss="Wall loss", pressure_fatigue="Pressure-cycle fatigue", creep="High-temperature creep", support="Support stress", relief="Relief valve readiness")
METRICS = [("wall", "Wall remaining", "mm", 1), ("hoop", "Hoop stress", "MPa", 0), ("fatigue", "Fatigue life used", "%", 0), ("creep", "Creep life used", "%", 0)]


def evaluate(p, years):
    y = np.asarray(years, dtype=float); shape = (N, y.shape[-1]); m = MAT[p["material"]]; fl = FLUID[p["fluid"]]
    R = p["diameter_mm"] / 2.0; T = p["vessel_age_years"] + y
    ca = p["corr_rate_mm_yr"] * m["corr"] * fl["k"] * SEV * T
    t = np.maximum(p["wall_mm"] - ca, 0.5)
    Pd, Po = p["design_pressure_bar"] / 10.0, p["operating_pressure_bar"] / 10.0                 # MPa
    derate = np.where(p["design_temp_c"] > m["Tc"], np.exp(-(p["design_temp_c"] - m["Tc"]) / 120.0), 1.0)
    S = m["S"] * derate
    t_req = Pd * R / (S * 0.85 - 0.6 * Pd)
    sig = Po * (R + 0.6 * t) / t                                                                 # MPa hoop at operating pressure
    sf_hoop = np.where(A_HOOP > 0, 0.85 * m["uts"] / 3.5 * 1.35 * (0.8 + 0.2 * A_HOOP) / np.maximum(sig, 1e-3) * (1 - 0.02 * p["weld_flaw_mm"]), 60.0)
    sf_wall = np.where(A_WALL > 0, t / np.maximum(0.9 * t_req, 0.5) * (0.8 + 0.2 * A_WALL) * (1 - 0.0), 60.0)
    # fatigue: stress range with local concentration, S-N curve slope 3
    scf = np.where(A_FAT >= 0.9, 3.0, 2.0) * (1 + 0.03 * p["weld_flaw_mm"])
    s_rng = p["pressure_swing_pct"] / 100 * sig * scf
    N_life = 2.0e5 * (100.0 / np.maximum(s_rng, 1.0)) ** 3
    used_f = p["cycles_per_day"] * 365 * T / np.maximum(N_life, 1)
    sf_fat = np.where(A_FAT > 0, 1 / np.maximum(used_f / np.maximum(A_FAT, 1e-3), 1e-6), 60.0)
    # creep: Larson-Miller style, life halves roughly every 25 C above the limit
    hours = T * 8000
    life = 1.5e6 * np.exp(-(p["operating_temp_c"] - (m["Tc"] - 80)) / 28.0) * (S / np.maximum(sig / 0.85, 1)) ** 2 / np.maximum(SEV, 0.5)
    used_c = hours / np.maximum(life, 1)
    sf_creep = np.where(A_CREEP > 0, 1 / np.maximum(used_c, 1e-4), 60.0)
    # skirt: weight, wind and quake as an equivalent compressive stress
    mass = np.pi * (R / 1000) ** 2 * p["length_m"] * 1000 * 0.9 + np.pi * (R / 1000) * 2 * (p["wall_mm"] / 1000) * p["length_m"] * 7850
    sk = mass * 9.81 / (np.pi * p["diameter_mm"] * np.maximum(p["skirt_t_mm"] - 0.3 * ca, 1)) * 1.8 * 8
    sf_sup = np.where(A_SUP > 0, 100.0 / np.maximum(sk, 1e-3) + 0 * y, 60.0)
    # relief valve: test interval 6 yr, longer when fluid fouls it
    sf_psv = np.where(A_PSV > 0, 25.0 / (np.maximum(p["psv_test_age_years"] + y, 0.2) * (0.5 + 0.5 * fl["k"])) * (1.0 + 0.5 * np.maximum(p["design_pressure_bar"] / np.maximum(p["operating_pressure_bar"], 1) - 1, 0)), 60.0)
    sf = dict(hoop_strength=sf_hoop, wall_loss=sf_wall, pressure_fatigue=sf_fat, creep=sf_creep, support=sf_sup, relief=sf_psv)
    sf = {k: np.broadcast_to(v, shape).copy() for k, v in sf.items()}
    sigma = 0.27 + 0.02 * p["inspection_age_years"] + 0.008 * y
    met = dict(wall=np.broadcast_to(np.where(A_WALL > 0, t, 0.0), shape), hoop=np.broadcast_to(np.where(A_HOOP > 0, sig, 0.0), shape),
               fatigue=np.broadcast_to(np.where(A_FAT > 0, 100 * used_f, 0.0), shape), creep=np.broadcast_to(np.where(A_CREEP > 0, 100 * used_c, 0.0), shape))
    return dict(sf=sf, sigma=np.broadcast_to(sigma, shape), metrics=met)


def tiles(p, now, comps, k, wi):
    w = float(now["metrics"]["wall"][:2, 0].min()); fa = float(now["metrics"]["fatigue"][4, 0]); cr = float(now["metrics"]["creep"][0, 0])
    return [tile("Health index", f"{k['health_index']:.0f}", "/100", k["state"], k["network_risk"]), tile("Mean risk", f"{k['network_risk']:.1f}", "%", "across 10 components", k["network_risk"]),
            tile("Worst component", k["worst_segment"], "", f"{k['worst_risk']:.1f} % risk", k["worst_risk"]), tile("Shell wall left", f"{w:.1f}", "mm", "thinnest course", None if w > 10 else 50),
            tile("Nozzle fatigue used", f"{fa:.0f}", "%", "pressure cycling", None if fa < 60 else 50), tile("Creep life used", f"{cr:.0f}", "%", "shell", None if cr < 60 else 50),
            tile("Time to 50 % risk", ">100" if k["rul_capped"] else f"{k['rul_years']:.0f}", "yr", "first component to cross", 80 if k["rul_years"] < 5 else 50 if k["rul_years"] < 12 else 8)]


def diagnostics(p, comps, sf, rul, capped):
    n = []
    if sf["wall_loss"] < 1.4: n.append("Wall thickness is close to the required minimum. Take ultrasonic readings and plan a repair or re-rate.")
    if sf["pressure_fatigue"] < 2: n.append("Pressure cycling is using fatigue life at nozzles and welds. Soften pressure swings and inspect those welds.")
    if sf["creep"] < 2: n.append("Operating temperature is high enough for creep damage. Check hot spots and consider a lower temperature.")
    if sf["relief"] < 1.5: n.append("The relief valve is due for testing. An untested valve may not open when needed.")
    if p["operating_pressure_bar"] > 0.9 * p["design_pressure_bar"]: n.append("Operating pressure is within 10 % of design pressure. Check the relief set point.")
    if p["fluid"] == "sour": n.append("Sour service adds cracking risk beyond this screening model. Check hardness and weld procedures.")
    if p["weld_flaw_mm"] > 8: n.append("A large weld flaw is recorded. Run a fitness-for-service assessment.")
    if p["inspection_age_years"] > 6: n.append("The last inspection is old, so uncertainty is wide.")
    crit = [c["id"] for c in comps if c["risk"] >= 70]
    if crit: n.append("Critical components: " + ", ".join(crit) + ".")
    if not n: n.append("No screening threshold was triggered. That is not evidence the vessel is safe.")
    return n


VESSEL = Asset("vessel", "Pressure vessel", "component", "components", "Pressure vessel", "Shell, heads, nozzles, skirt and relief valve.", SPEC, SELECTS, DEFAULTS, COMPS, evaluate, LS, METRICS, tiles, diagnostics, "1.0")
