"""Vertical steel storage tank screening model: shell hoop strength, wall loss, bottom plate leak, wind/vacuum buckling, foundation settlement, roof corrosion."""
import numpy as np

from .core import Asset, rng, tile

NAMES = [("Shell course 1 (bottom)", "shell", "Shell"), ("Shell course 2", "shell", "Shell"), ("Shell course 3", "shell", "Shell"), ("Shell course 4", "shell", "Shell"), ("Shell course 5 (top)", "shell", "Shell"),
         ("Annular plate", "bottom", "Floor"), ("Bottom plate", "bottom", "Floor"), ("Roof", "roof", "Roof"), ("Foundation ring wall", "found", "Foundation"), ("Nozzles and manway", "nozzle", "Fittings")]
_r = rng("genesis-tank")
COMPS = [dict(id=f"T{i + 1:02d}", name=n, role=r, zone=z, expo=float(_r.uniform(0.85, 1.2))) for i, (n, r, z) in enumerate(NAMES)]
N = len(COMPS)
col = lambda xs: np.asarray(xs, dtype=float)[:, None]  # noqa: E731
EXPO = col([c["expo"] for c in COMPS])
LEVEL = col([0, 1, 2, 3, 4, 0, 0, 0, 0, 0])               # shell course index (0 = bottom)
A_HOOP = col([1, 1, 1, 1, 1, 0, 0, 0, 0, 0.95])
A_WALL = col([1, 1, 1, 1, 1, 0, 0, 0, 0, 0.95])
A_BOT = col([0, 0, 0, 0, 0, 1.15, 1.0, 0, 0, 0])
A_BUCK = col([0, 0, 0.6, 0.85, 1, 0, 0, 0.7, 0, 0])
A_SET = col([0.5, 0, 0, 0, 0, 0.9, 0.7, 0, 1.0, 0.6])
A_ROOF = col([0, 0, 0, 0, 0, 0, 0, 1.0, 0, 0])

PRODUCTS = {"gasoline": dict(sg=0.74, corr=0.6, label="Gasoline"), "crude": dict(sg=0.86, corr=1.0, label="Crude oil"), "diesel": dict(sg=0.84, corr=0.5, label="Diesel"),
            "water": dict(sg=1.0, corr=1.3, label="Water"), "acid": dict(sg=1.2, corr=3.0, label="Mild acid")}
SPEC = [
    ("diameter_m", "Tank diameter", "m", 8, 90, 30, 1, "Structure"), ("height_m", "Shell height", "m", 6, 25, 14, 0.5, "Structure"),
    ("shell_t_bottom_mm", "Bottom course thickness", "mm", 6, 40, 14, 0.5, "Structure"), ("shell_t_top_mm", "Top course thickness", "mm", 5, 20, 7, 0.5, "Structure"),
    ("fill_pct", "Average fill level", "%", 10, 100, 80, 1, "Duty"), ("cycles_per_year", "Fill / empty cycles", "/yr", 0, 400, 40, 5, "Duty"), ("wind_speed_m_s", "Design wind speed", "m/s", 10, 70, 38, 1, "Loads"),
    ("vacuum_kpa", "Vacuum during emptying", "kPa", 0, 2, 0.25, 0.05, "Loads"), ("tank_age_years", "Tank age", "yr", 0, 80, 15, 1, "Condition"),
    ("shell_corr_mm_yr", "Shell corrosion rate", "mm/yr", 0, 0.5, 0.04, 0.01, "Condition"), ("bottom_corr_mm_yr", "Bottom corrosion rate", "mm/yr", 0, 0.8, 0.03, 0.01, "Condition"),
    ("coating_loss_pct", "Coating breakdown", "%", 0, 100, 20, 1, "Condition"), ("water_bottom_mm", "Water at bottom", "mm", 0, 400, 20, 5, "Condition"),
    ("soil_resistivity_ohm_m", "Soil resistivity", "Ω·m", 5, 500, 80, 5, "Environment"), ("settlement_mm", "Settlement so far", "mm", 0, 300, 35, 5, "Foundation"),
    ("settlement_rate_mm_yr", "Settlement rate", "mm/yr", 0, 20, 1.2, 0.1, "Foundation"), ("inspection_age_years", "Years since inspection", "yr", 0, 25, 4, 1, "Condition"),
]
SELECTS = [dict(key="product", label="Stored product", options=[dict(id=k, label=v["label"]) for k, v in PRODUCTS.items()]),
           dict(key="roof", label="Roof type", options=[dict(id="fixed", label="Fixed cone roof"), dict(id="floating", label="Floating roof")])]
DEFAULTS = {s[0]: s[5] for s in SPEC} | {"product": "crude", "roof": "fixed"}
LS = dict(shell_hoop="Shell hoop strength", wall_loss="Shell wall loss", bottom_leak="Bottom plate leak", buckling="Wind and vacuum buckling", settlement="Foundation settlement", roof_corrosion="Roof corrosion")
METRICS = [("thick", "Wall remaining", "mm", 1), ("hoop", "Hoop stress", "MPa", 0), ("bottom", "Bottom plate left", "mm", 1), ("settle", "Settlement", "mm", 0)]
FY, EFF = 250.0, 0.85


def evaluate(p, years):
    y = np.asarray(years, dtype=float); pr = PRODUCTS[p["product"]]; shape = (N, y.shape[-1])
    D, H = p["diameter_m"], p["height_m"]
    cor = pr["corr"] * (1 + p["coating_loss_pct"] / 100) * EXPO
    # shell thickness per course, linear from bottom to top
    t0 = p["shell_t_bottom_mm"] + (p["shell_t_top_mm"] - p["shell_t_bottom_mm"]) * LEVEL / 4.0
    T = p["tank_age_years"] + y
    loss = p["shell_corr_mm_yr"] * cor * T
    t = np.maximum(t0 - loss, 0.3)
    head = np.maximum(H * p["fill_pct"] / 100 - (LEVEL + 0.5) * H / 5, 0.3)         # liquid head above the course mid-height (m)
    sig = pr["sg"] * 9.81 * head * D / 2 / np.maximum(t, 0.3)                      # MPa (kN/m3 · m · m / mm)
    sf_hoop = np.where(A_HOOP > 0, 0.6 * FY * EFF * A_HOOP / np.maximum(sig, 1e-3), 60.0)
    t_floor = np.maximum(0.45 * t0, 2.5)
    sf_wall = np.where(A_WALL > 0, t * A_WALL / t_floor * (1.0 / 1.0), 60.0)
    # bottom plate: soil side + product side corrosion, plus edge fatigue from fill cycles
    soil = 1.0 + 60.0 / max(p["soil_resistivity_ohm_m"], 5.0)
    water = 1 + p["water_bottom_mm"] / 150
    b_loss = p["bottom_corr_mm_yr"] * soil * water * T * EXPO
    tb = np.maximum(8.0 * np.where(A_BOT > 1.1, 1.4, 1.0) - b_loss, 0.2)
    n_cyc = p["cycles_per_year"] * T
    fat = n_cyc / (3000.0 * (14.0 / np.maximum(p["shell_t_bottom_mm"], 6)) ** 1.5 * (20.0 / max(D, 8)) ** -0.3 * np.where(A_BOT > 1.1, 0.5, 1.0) ** -1)
    sf_bot = np.where(A_BOT > 0, np.minimum(tb / 2.5, 1 / np.maximum(fat, 1e-6)), 60.0)
    # buckling
    q = 0.613 * p["wind_speed_m_s"] ** 2 / 1000 + p["vacuum_kpa"]
    tt = np.maximum(p["shell_t_top_mm"] - p["shell_corr_mm_yr"] * cor * T, 0.5)
    cap = 6.5 * (tt / 7.0) ** 2.5 * (30.0 / D) ** 1.5 * (14.0 / H) * (1.4 if p["roof"] == "floating" else 1.0) * A_BUCK
    sf_buck = np.where(A_BUCK > 0, cap / np.maximum(q, 1e-3), 60.0)
    # settlement
    allow = min(D * 1000 / 180.0, 220.0)
    settle = p["settlement_mm"] + p["settlement_rate_mm_yr"] * y
    sf_set = np.where(A_SET > 0, allow * A_SET / np.maximum(settle, 1.0), 60.0)
    # roof
    tr = np.maximum(5.0 - 0.04 * cor * T * (1.2 if p["roof"] == "fixed" else 0.6) - 0.0, 0.1)
    sf_roof = np.where(A_ROOF > 0, tr / 2.5, 60.0)
    sf = dict(shell_hoop=sf_hoop, wall_loss=sf_wall, bottom_leak=sf_bot, buckling=sf_buck, settlement=sf_set, roof_corrosion=sf_roof)
    sf = {k: np.broadcast_to(v, shape).copy() for k, v in sf.items()}
    sigma = 0.27 + 0.02 * p["inspection_age_years"] + 0.008 * y
    met = dict(thick=np.broadcast_to(np.where(A_WALL > 0, t, 0.0), shape), hoop=np.broadcast_to(np.where(A_HOOP > 0, sig, 0.0), shape),
               bottom=np.broadcast_to(np.where(A_BOT > 0, tb, 0.0), shape), settle=np.broadcast_to(settle, shape))
    return dict(sf=sf, sigma=np.broadcast_to(sigma, shape), metrics=met)


def tiles(p, now, comps, k, wi):
    th = float(now["metrics"]["thick"][:5, 0].min()); bt = float(now["metrics"]["bottom"][5:7, 0].min()); st = float(now["metrics"]["settle"][8, 0])
    return [tile("Health index", f"{k['health_index']:.0f}", "/100", k["state"], k["network_risk"]), tile("Mean risk", f"{k['network_risk']:.1f}", "%", "across 10 components", k["network_risk"]),
            tile("Worst component", k["worst_segment"], "", f"{k['worst_risk']:.1f} % risk", k["worst_risk"]), tile("Thinnest shell wall", f"{th:.1f}", "mm", "all courses", None if th > 6 else 50),
            tile("Bottom plate left", f"{bt:.1f}", "mm", "minimum 2.5 mm", None if bt > 4 else 70), tile("Settlement", f"{st:.0f}", "mm", "ring wall", None if st < 100 else 50),
            tile("Time to 50 % risk", ">100" if k["rul_capped"] else f"{k['rul_years']:.0f}", "yr", "first component to cross", 80 if k["rul_years"] < 5 else 50 if k["rul_years"] < 12 else 8)]


def diagnostics(p, comps, sf, rul, capped):
    n = []
    if sf["wall_loss"] < 1.5: n.append("Shell walls are thinning toward the minimum allowed. Take ultrasonic thickness readings on every course.")
    if sf["bottom_leak"] < 2: n.append("The bottom plate is the likely first leak. Plan a floor inspection or a tank-out survey.")
    if sf["buckling"] < 1.5: n.append("The upper shell has a thin margin against wind and vacuum. Check vents and add wind girders if needed.")
    if sf["settlement"] < 1.5: n.append("Settlement is close to the allowed limit. Survey the ring wall levels and check the nozzle connections.")
    if p["coating_loss_pct"] > 40: n.append("Much of the coating has failed. Recoat before corrosion speeds up.")
    if p["water_bottom_mm"] > 150: n.append("Water at the bottom drives pitting. Drain it and check the sump.")
    if p["inspection_age_years"] > 8: n.append("The last inspection is old, so uncertainty is wide.")
    crit = [c["id"] for c in comps if c["risk"] >= 70]
    if crit: n.append("Critical components: " + ", ".join(crit) + ".")
    if not n: n.append("No screening threshold was triggered. That is not evidence the tank is safe.")
    return n


TANK = Asset("tank", "Tank", "component", "components", "Steel storage tank", "Vertical shell courses, floor, roof and ring-wall foundation.", SPEC, SELECTS, DEFAULTS, COMPS, evaluate, LS, METRICS, tiles, diagnostics, "1.0")
