"""Deck-arch bridge screening model: arch thrust, thermal/wind/seismic bending, steel fatigue, chloride durability, scour."""
import numpy as np
from scipy.special import erfinv

from .core import Asset, rng, tile

COMPS = []
_r = rng("genesis-bridge")
for i, (name, role, zone) in enumerate([
    ("Left abutment", "foundation", "Foundation"), ("Right abutment", "foundation", "Foundation"),
    ("Arch rib · left springing", "rib", "Arch rib"), ("Arch rib · left quarter", "rib", "Arch rib"), ("Arch rib · crown", "rib", "Arch rib"),
    ("Arch rib · right quarter", "rib", "Arch rib"), ("Arch rib · right springing", "rib", "Arch rib"),
    ("Spandrel column 1", "column", "Spandrel"), ("Spandrel column 2", "column", "Spandrel"), ("Spandrel column 3", "column", "Spandrel"), ("Spandrel column 4", "column", "Spandrel"),
    ("Deck span 1", "deck", "Deck"), ("Deck span 2", "deck", "Deck"), ("Deck span 3", "deck", "Deck")]):
    COMPS.append(dict(id=f"B{i + 1:02d}", name=name, role=role, zone=zone, age_add=float(_r.uniform(-2, 6)), cover=float(_r.uniform(0.7, 1.15)), exposure=float(_r.uniform(0.7, 1.5))))
N = len(COMPS)
col = lambda xs: np.asarray(xs, dtype=float)[:, None]  # noqa: E731
ROLE = np.array([c["role"] for c in COMPS])
AGE_ADD, COVER, EXPO = col([c["age_add"] for c in COMPS]), col([c["cover"] for c in COMPS]), col([c["exposure"] for c in COMPS])
# demand multipliers per limit state (0 = not applicable)
M_COMP = col([0.6, 0.6, 1.1, 1.0, 0.9, 1.0, 1.1, 0.7, 0.7, 0.7, 0.7, 0.5, 0.5, 0.5])
M_BEND = col([0.3, 0.3, 0.8, 1.1, 1.2, 1.1, 0.8, 0.9, 0.9, 0.9, 0.9, 1.2, 1.2, 1.2])
M_FAT = col([0, 0, 0.2, 0.2, 0.2, 0.2, 0.2, 0.4, 0.4, 0.4, 0.4, 1.0, 1.0, 1.0])
M_SCOUR = col([1.0, 1.0, 0.6, 0, 0, 0, 0.6, 0, 0, 0, 0, 0, 0, 0])
M_DUR = col([0.7, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 1.0, 1.0, 1.0, 1.0, 1.2, 1.2, 1.2])

MAT = {"reinforced_concrete": dict(cap=28.0, area=1.0, E=33e3, alpha=10e-6, fat=0.3),
       "steel": dict(cap=230.0, area=0.12, E=205e3, alpha=12e-6, fat=1.0),
       "composite": dict(cap=90.0, area=0.4, E=60e3, alpha=11e-6, fat=0.6)}

SPEC = [
    ("span_m", "Arch span", "m", 50, 500, 180, 5, "Structure"), ("rise_ratio", "Rise / span", "", 0.08, 0.35, 0.15, 0.01, "Structure"),
    ("deck_width_m", "Deck width", "m", 6, 40, 14, 0.5, "Structure"), ("rib_area_m2", "Rib section area", "m²", 1, 20, 6, 0.2, "Structure"), ("n_arches", "Number of arches", "", 1, 5, 1, 1, "Structure"),
    ("bridge_age_years", "Bridge age", "yr", 0, 150, 32, 1, "Structure"), ("cover_mm", "Concrete cover", "mm", 15, 100, 45, 1, "Structure"),
    ("traffic_load_kn_m", "Live load", "kN/m", 5, 150, 45, 1, "Loads"), ("adt", "Daily traffic", "veh/day", 500, 100000, 20000, 500, "Loads"),
    ("heavy_pct", "Heavy vehicles", "%", 0, 40, 12, 1, "Loads"), ("wind_speed_m_s", "Design wind speed", "m/s", 0, 70, 28, 1, "Loads"),
    ("seismic_pga_g", "Seismic PGA", "g", 0, 1.0, 0.08, 0.01, "Loads"), ("temp_range_c", "Temperature swing", "°C", 10, 80, 45, 1, "Loads"),
    ("chloride_ppm", "Chloride exposure", "ppm", 0, 5000, 200, 10, "Environment"), ("humidity_pct", "Relative humidity", "%", 10, 100, 65, 1, "Environment"),
    ("river_velocity_m_s", "River velocity", "m/s", 0, 6, 2, 0.1, "Foundation"), ("scour_depth_m", "Current scour depth", "m", 0, 10, 1.2, 0.1, "Foundation"),
    ("foundation_embed_m", "Foundation embedment", "m", 2, 15, 6, 0.5, "Foundation"),
    ("crack_width_mm", "Max crack width", "mm", 0, 2, 0.2, 0.05, "Condition"), ("inspection_age_years", "Years since inspection", "yr", 0, 30, 3, 1, "Condition"),
]
SELECTS = [dict(key="material", label="Arch material", options=[dict(id="reinforced_concrete", label="Reinforced concrete"), dict(id="steel", label="Structural steel"), dict(id="composite", label="Steel-concrete composite")])]
DEFAULTS = {s[0]: s[5] for s in SPEC} | {"material": "reinforced_concrete"}
LS = dict(arch_compression="Arch compression", combined_bending="Bending (wind, heat, quake)", fatigue="Traffic fatigue", foundation_scour="Foundation scour", durability="Corrosion durability")
METRICS = [("util", "Compression use", "%", 0), ("stress", "Arch stress", "MPa", 1), ("retention", "Capacity retained", "%", 0), ("damage", "Fatigue damage", "", 2)]


def evaluate(p, years):
    m = MAT[p["material"]]; y = np.asarray(years, dtype=float)
    L = p["span_m"] / p["n_arches"]; f = L * p["rise_ratio"]
    T = p["bridge_age_years"] + AGE_ADD + y                       # [N,T]
    dead = 30.0 * p["deck_width_m"]                               # kN/m
    live = p["traffic_load_kn_m"] * 1.25
    H = (dead + live) * L ** 2 / (8 * f)                          # kN horizontal thrust
    A = p["rib_area_m2"] * m["area"]
    sig_ax = H * 1.05 / 1000 / A                                  # MPa
    # durability --------------------------------------------------------------
    cs = 0.3 + 0.001 * p["chloride_ppm"] * EXPO
    ratio = np.clip(0.4 / cs, 1e-3, 0.999)
    D = 1.5e-12 * 3.156e7 * (1 + 2 * p["crack_width_mm"]) * (0.6 + p["humidity_pct"] / 100)
    x = (p["cover_mm"] / 1000) * COVER
    t_init = (x ** 2 / (4 * D)) / np.maximum(erfinv(1 - ratio), 1e-3) ** 2
    if p["material"] == "steel":
        rate = (0.03 + 0.00002 * p["chloride_ppm"] + 0.0004 * p["humidity_pct"]) * EXPO
        loss = np.clip(rate * np.maximum(T - 15, 0) / 25, 0, 0.7)
    else:
        loss = np.clip(0.02 * np.maximum(T - t_init, 0) * (0.5 + p["humidity_pct"] / 100) * (0.4 if p["material"] == "composite" else 1), 0, 0.7)
    retention = 1 - loss * M_DUR
    cap = m["cap"] * retention
    # bending ---------------------------------------------------------------
    q = 0.613 * p["wind_speed_m_s"] ** 2 / 1000
    Z = 0.25 * A ** 1.5
    sig_w = (q * 5.0 * L ** 2 / 12) / Z / 1000
    sig_t = 0.15 * m["E"] * m["alpha"] * p["temp_range_c"] / 2
    sig_asym = 1.2 * (live / (dead + live)) * sig_ax
    sig_s = 1.2 * p["seismic_pga_g"] * sig_ax
    sig_b = (sig_w + sig_t + sig_asym + sig_s) * M_BEND
    # fatigue ---------------------------------------------------------------
    d_sig = 0.5 * p["traffic_load_kn_m"] * (1 + p["heavy_pct"] / 50) * m["fat"] * M_FAT
    n_cyc = p["adt"] * p["heavy_pct"] / 100 * 365 * T
    n_f = 2e6 * (71.0 / np.maximum(d_sig, 1e-3)) ** 3
    damage = np.where(M_FAT > 0, n_cyc / n_f, 0.0)
    # scour -----------------------------------------------------------------
    scour = p["scour_depth_m"] * (1 + 0.1 * (p["n_arches"] - 1)) + 0.015 * p["river_velocity_m_s"] ** 2 * y
    sf_scour = np.where(M_SCOUR > 0, (p["foundation_embed_m"] - scour * M_SCOUR) / (0.4 * p["foundation_embed_m"]), 60.0)
    big = lambda a, mult: np.where(mult > 0, a, 60.0)  # noqa: E731
    sf = dict(
        arch_compression=big(cap / np.maximum(sig_ax * M_COMP, 1e-6), M_COMP),
        combined_bending=big(1.3 * cap / np.maximum(sig_ax * M_COMP + sig_b, 1e-6), M_BEND),
        fatigue=np.where(M_FAT > 0, 1 / np.maximum(damage, 1e-6), 60.0),
        foundation_scour=sf_scour,
        durability=retention / 0.5)
    sf = {k: np.broadcast_to(v, np.broadcast_shapes(v.shape, (N, y.shape[-1]))).copy() for k, v in sf.items()}
    sigma = 0.26 + 0.015 * p["inspection_age_years"] + 0.008 * y
    shape = (N, y.shape[-1])
    met = dict(util=np.broadcast_to(100 * sig_ax * M_COMP / np.maximum(cap, 1e-6), shape), stress=np.broadcast_to(sig_ax * M_COMP, shape),
               retention=np.broadcast_to(100 * retention, shape), damage=np.broadcast_to(damage, shape))
    return dict(sf=sf, sigma=np.broadcast_to(sigma, shape), metrics=met)


def tiles(p, now, comps, k, wi):
    util = float(now["metrics"]["util"][2, 0]); ret = float(now["metrics"]["retention"].min())
    sc = float(p["foundation_embed_m"] - p["scour_depth_m"])
    return [tile("Health index", f"{k['health_index']:.0f}", "/100", k["state"], k["network_risk"]), tile("Mean risk", f"{k['network_risk']:.1f}", "%", "across 14 components", k["network_risk"]),
            tile("Worst component", k["worst_segment"], "", f"{k['worst_risk']:.1f} % risk", k["worst_risk"]), tile("Arch stress use", f"{util:.0f}", "%", "at crown", None),
            tile("Capacity retained", f"{ret:.0f}", "%", "weakest member", None if ret > 85 else 50), tile("Time to 50 % risk", ">100" if k["rul_capped"] else f"{k['rul_years']:.0f}", "yr", "first component to cross", 80 if k["rul_years"] < 5 else 50 if k["rul_years"] < 12 else 8)]


def diagnostics(p, comps, sf, rul, capped):
    n = []
    if sf["arch_compression"] < 2: n.append("Arch compression margin is thin. Check dead load, section area and concrete condition.")
    if sf["fatigue"] < 3: n.append("Traffic fatigue is consuming life in the deck details. Review heavy-vehicle share and inspect welds or connections.")
    if sf["foundation_scour"] < 2: n.append("Scour is reducing foundation embedment. Monitor bed levels and consider riprap protection.")
    if sf["durability"] < 1.8: n.append("Corrosion has started to remove capacity. Seal cracks and renew protection where chloride is high.")
    if p["chloride_ppm"] > 1000: n.append("Chloride exposure is high. Expect early rebar or steel corrosion at the deck and columns.")
    if p["crack_width_mm"] > 0.4: n.append("Crack widths above 0.4 mm let chlorides in quickly. Seal or repair them.")
    if p["inspection_age_years"] > 6: n.append("The last inspection is old, so uncertainty is wide. A fresh inspection would narrow the estimate.")
    crit = [c["id"] for c in comps if c["risk"] >= 70]
    if crit: n.append("Critical components: " + ", ".join(crit) + ".")
    if not n: n.append("No screening threshold was triggered. That is not evidence of structural safety.")
    return n


BRIDGE = Asset("bridge", "Bridge", "component", "components", "Deck-arch bridge", "Arch rib, spandrel columns, deck and abutments over a river.",
               SPEC, SELECTS, DEFAULTS, COMPS, evaluate, LS, METRICS, tiles, diagnostics, "1.0")
