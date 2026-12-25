"""Industrial diesel/gas generator-set screening model: liner wear, thermal fatigue, cooling margin, bearing film, crank fatigue, turbo."""
import numpy as np

from .core import Asset, rng, tile

NAMES = [("Cylinder 1", "cylinder"), ("Cylinder 2", "cylinder"), ("Cylinder 3", "cylinder"), ("Cylinder 4", "cylinder"), ("Cylinder 5", "cylinder"), ("Cylinder 6", "cylinder"),
         ("Crankshaft", "crank"), ("Main bearings", "bearing"), ("Turbocharger", "turbo"), ("Cooling system", "cooling"), ("Fuel injection", "fuel"), ("Lube oil system", "oil")]
_r = rng("genesis-engine")
COMPS = [dict(id=f"E{i + 1:02d}", name=n, role=r, zone=r.title() if r != "cylinder" else "Cylinder", hot=float(_r.uniform(0.92, 1.12))) for i, (n, r) in enumerate(NAMES)]
N = len(COMPS)
col = lambda xs: np.asarray(xs, dtype=float)[:, None]  # noqa: E731
HOT = col([c["hot"] for c in COMPS])
# which components each limit state applies to (capacity multiplier; 0 = n/a)
A_WEAR = col([1, 1, 1, 1, 1, 1, 0, 0.9, 0, 0, 1.3, 0.8])
A_THERM = col([1, 1, 1, 1, 1, 1, 0, 0, 0.8, 0, 0, 0])
A_COOL = col([0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0, 0, 0, 1.0, 0, 0])
A_BEAR = col([0, 0, 0, 0, 0, 0, 0.8, 1.0, 0.7, 0, 0, 0.9])
A_CRANK = col([0, 0, 0, 0, 0, 0, 1.0, 0.7, 0, 0, 0, 0])
A_TURBO = col([0, 0, 0, 0, 0, 0, 0, 0, 1.0, 0, 0, 0])

SPEC = [
    ("cylinders", "Number of cylinders", "", 6, 12, 6, 2, "Structure"), ("bore_mm", "Cylinder bore", "mm", 100, 300, 170, 5, "Structure"), ("stroke_mm", "Stroke", "mm", 120, 360, 215, 5, "Structure"),
    ("rated_power_kw", "Rated power", "kW", 200, 5000, 1500, 50, "Duty"), ("load_pct", "Average load", "%", 10, 120, 75, 1, "Duty"), ("rpm", "Speed", "rpm", 600, 2000, 1500, 10, "Duty"),
    ("start_stop_per_year", "Start / stop cycles", "/yr", 0, 3000, 300, 10, "Duty"), ("hours_per_year", "Operating hours", "h/yr", 100, 8700, 3500, 100, "Duty"),
    ("coolant_temp_c", "Coolant temperature", "°C", 60, 120, 86, 1, "Temperatures"), ("exhaust_temp_c", "Exhaust temperature", "°C", 350, 750, 500, 5, "Temperatures"),
    ("oil_temp_c", "Oil temperature", "°C", 60, 140, 95, 1, "Temperatures"), ("ambient_temp_c", "Ambient temperature", "°C", -20, 55, 30, 1, "Temperatures"),
    ("boost_bar", "Boost pressure", "bar", 0, 4, 2.2, 0.1, "Temperatures"), ("running_hours", "Total running hours", "h", 0, 120000, 22000, 500, "Condition"),
    ("oil_hours", "Hours since oil change", "h", 0, 2000, 300, 10, "Condition"), ("soot_pct", "Oil soot", "%", 0, 6, 1.4, 0.1, "Condition"),
    ("sulfur_ppm", "Fuel sulfur", "ppm", 10, 5000, 50, 10, "Condition"), ("filter_dp_kpa", "Air filter ΔP", "kPa", 0, 10, 2, 0.2, "Condition"),
    ("cooling_eff_pct", "Cooling efficiency", "%", 50, 100, 92, 1, "Condition"), ("vibration_mm_s", "Vibration", "mm/s", 0.5, 25, 3.5, 0.1, "Condition"),
    ("inspection_age_years", "Years since overhaul", "yr", 0, 15, 2, 1, "Condition"),
]
SELECTS = [dict(key="fuel", label="Fuel", options=[dict(id="diesel", label="Diesel"), dict(id="gas", label="Natural gas"), dict(id="dual", label="Dual fuel")])]
DEFAULTS = {s[0]: s[5] for s in SPEC} | {"fuel": "diesel"}
LS = dict(liner_wear="Liner and ring wear", thermal_fatigue="Thermal fatigue", cooling_margin="Cooling margin", bearing_film="Bearing oil film", crank_fatigue="Crankshaft fatigue", turbo_thermal="Turbo thermal limit")
METRICS = [("wear", "Liner wear", "µm", 0), ("film", "Oil film ratio", "", 2), ("margin", "Coolant margin", "°C", 0), ("hours", "Total hours", "h", 0)]


def evaluate(p, years):
    y = np.asarray(years, dtype=float)
    hrs = p["running_hours"] + p["hours_per_year"] * y                  # [1,T]
    loadf = ((p["rated_power_kw"] / p["cylinders"]) / (p["bore_mm"] ** 2 * p["stroke_mm"])) / ((1500 / 6) / (170 ** 2 * 215))
    load = p["load_pct"] / 100 * loadf ** 0.7
    gas = {"diesel": 1.0, "gas": 0.6, "dual": 0.8}[p["fuel"]]
    # wear (µm) -----------------------------------------------------------------
    oil_age = 1 + 0.1 * (p["oil_hours"] / 500) ** 2
    rate = 1.8 * (1 + 0.15 * p["soot_pct"]) * (1 + 0.08 * p["filter_dp_kpa"]) * (1 + p["sulfur_ppm"] / 5000 * 0.8) * (load / 0.75) ** 1.3 * oil_age * gas * HOT
    wear = rate * hrs / 1000
    sf_wear = np.where(A_WEAR > 0, 150.0 * A_WEAR / np.maximum(wear, 1e-3), 60.0)
    # thermal fatigue (Miner) -----------------------------------------------------
    d_t = np.maximum(p["exhaust_temp_c"] * (0.6 + 0.4 * load) - p["ambient_temp_c"], 50) * HOT
    n_f = 1e5 * (300.0 / d_t) ** 3 * A_THERM
    dmg = np.where(A_THERM > 0, p["start_stop_per_year"] * (hrs / p["hours_per_year"]) / np.maximum(n_f, 1), 0.0)
    sf_therm = np.where(A_THERM > 0, 1 / np.maximum(dmg, 1e-6), 60.0)
    # cooling margin ----------------------------------------------------------------
    cool_eff = p["coolant_temp_c"] + (p["ambient_temp_c"] - 30) * 0.3 + (100 - p["cooling_eff_pct"]) * 0.35 + (load - 0.75) * 12 + 0.0001 * hrs
    margin = 116.0 - cool_eff * HOT
    sf_cool = np.where(A_COOL > 0, np.maximum(margin, 0.5) / 10.0 * A_COOL, 60.0)
    # bearing film ---------------------------------------------------------------------
    visc = np.exp(-0.03 * (p["oil_temp_c"] - 40.0)) * (1 - 0.06 * p["soot_pct"])
    film = visc * p["rpm"] / 1500 / np.maximum(load * 1.2 + 0.1, 0.1) / (1 + wear / 300) * A_BEAR / 0.075
    sf_bear = np.where(A_BEAR > 0, film, 60.0)
    # crank fatigue (Basquin) -------------------------------------------------------------
    n_rev = p["rpm"] * 60 * hrs / 2
    allow = np.maximum(900 * np.maximum(n_rev, 1e6) ** -0.09, 110)
    s_amp = 45 * (load / 0.75) * (1 + p["vibration_mm_s"] / 9) * (1 + 0.02 * p["start_stop_per_year"] / 100)
    sf_crank = np.where(A_CRANK > 0, allow * A_CRANK / s_amp, 60.0)
    # turbo thermal ----------------------------------------------------------------------------
    allow_t = 720 - 0.0008 * hrs - 12 * np.maximum(p["boost_bar"] - 2.5, 0)
    sf_turbo = np.where(A_TURBO > 0, (allow_t - 250) / np.maximum(p["exhaust_temp_c"] * (1 + 0.04 * (p["boost_bar"] - 2)) - 250, 1), 60.0)
    shape = (N, y.shape[-1])
    sf = dict(liner_wear=sf_wear, thermal_fatigue=sf_therm, cooling_margin=sf_cool, bearing_film=sf_bear, crank_fatigue=sf_crank, turbo_thermal=sf_turbo)
    sf = {k: np.broadcast_to(v, shape).copy() for k, v in sf.items()}
    sigma = 0.3 + 0.03 * p["inspection_age_years"] + 0.008 * y
    met = dict(wear=np.broadcast_to(wear, shape), film=np.broadcast_to(film * 0.075, shape), margin=np.broadcast_to(margin, shape), hours=np.broadcast_to(hrs, shape))
    return dict(sf=sf, sigma=np.broadcast_to(sigma, shape), metrics=met)


def tiles(p, now, comps, k, wi):
    wear = float(now["metrics"]["wear"][:6].max()); margin = float(now["metrics"]["margin"][9, 0])
    return [tile("Health index", f"{k['health_index']:.0f}", "/100", k["state"], k["network_risk"]), tile("Mean risk", f"{k['network_risk']:.1f}", "%", "across 12 components", k["network_risk"]),
            tile("Worst component", k["worst_segment"], "", f"{k['worst_risk']:.1f} % risk", k["worst_risk"]), tile("Liner wear", f"{wear:.0f}", "µm", "of 150 µm limit", None if wear < 100 else 50),
            tile("Coolant margin", f"{margin:.0f}", "°C", "below limit", None if margin > 12 else 70), tile("Time to 50 % risk", ">100" if k["rul_capped"] else f"{k['rul_years']:.0f}", "yr", "first component to cross", 80 if k["rul_years"] < 5 else 50 if k["rul_years"] < 12 else 8)]


def diagnostics(p, comps, sf, rul, capped):
    n = []
    if sf["liner_wear"] < 2: n.append("Liner and ring wear is approaching the overhaul limit. Plan a top-end overhaul.")
    if sf["cooling_margin"] < 2: n.append("Coolant margin is thin. Check radiator, thermostat and coolant quality.")
    if sf["bearing_film"] < 2: n.append("Oil film is thin. Check oil grade, temperature and soot loading.")
    if sf["turbo_thermal"] < 1.6: n.append("Exhaust temperature is close to the turbocharger limit. Check air filter, charge cooler and load.")
    if p["soot_pct"] > 3: n.append("High oil soot speeds up wear. Change the oil and check combustion.")
    if p["oil_hours"] > 800: n.append("The oil is overdue for a change.")
    if p["vibration_mm_s"] > 7: n.append("Vibration is above the ISO alert zone. Check alignment, mounts and balance.")
    if p["inspection_age_years"] > 6: n.append("The last overhaul is old, so uncertainty is wide.")
    crit = [c["id"] for c in comps if c["risk"] >= 70]
    if crit: n.append("Critical components: " + ", ".join(crit) + ".")
    if not n: n.append("No screening threshold was triggered. That is not evidence the engine is healthy.")
    return n


ENGINE = Asset("engine", "Engine", "component", "components", "Diesel generator set", "Six-cylinder turbocharged engine, alternator and cooling pack on a skid.",
               SPEC, SELECTS, DEFAULTS, COMPS, evaluate, LS, METRICS, tiles, diagnostics, "1.0")
