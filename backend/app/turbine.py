"""Horizontal-axis wind turbine screening model: blade fatigue and erosion, gearbox life, main bearing life, generator insulation, tower fatigue, foundation."""
import numpy as np

from .core import Asset, rng, tile

NAMES = [("Blade 1", "blade", "Rotor"), ("Blade 2", "blade", "Rotor"), ("Blade 3", "blade", "Rotor"), ("Hub and pitch system", "hub", "Rotor"), ("Main shaft bearing", "bearing", "Drivetrain"),
         ("Gearbox", "gear", "Drivetrain"), ("Generator", "gen", "Drivetrain"), ("Tower lower section", "tower", "Tower"), ("Tower upper section", "tower", "Tower"), ("Foundation", "found", "Foundation"), ("Yaw drive", "yaw", "Nacelle")]
_r = rng("genesis-turbine")
COMPS = [dict(id=f"W{i + 1:02d}", name=n, role=r, zone=z, load=float(_r.uniform(0.94, 1.08))) for i, (n, r, z) in enumerate(NAMES)]
N = len(COMPS)
col = lambda xs: np.asarray(xs, dtype=float)[:, None]  # noqa: E731
LOAD = col([c["load"] for c in COMPS])
A_BLADE = col([1, 1, 1, 0.9, 0, 0, 0, 0, 0, 0, 0])
A_ERO = col([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0])
A_GEAR = col([0, 0, 0, 0, 0.9, 1.0, 0, 0, 0, 0, 0.8])
A_GEN = col([0, 0, 0, 0, 0, 0, 1.0, 0, 0, 0, 0])
A_TOWER = col([0, 0, 0, 0, 0, 0, 0, 1.0, 0.85, 0, 0])
A_FOUND = col([0, 0, 0, 0, 0, 0, 0, 0, 0, 1.0, 0])

SPEC = [
    ("rotor_diameter_m", "Rotor diameter", "m", 40, 220, 120, 2, "Structure"), ("hub_height_m", "Hub height", "m", 40, 160, 90, 1, "Structure"),
    ("tower_diameter_m", "Tower base diameter", "m", 3, 8, 4.6, 0.1, "Structure"), ("tower_wall_mm", "Tower wall thickness", "mm", 15, 60, 30, 1, "Structure"),
    ("rated_power_kw", "Rated power", "kW", 500, 12000, 3000, 100, "Duty"), ("mean_wind_m_s", "Mean wind speed", "m/s", 4, 12, 7.5, 0.1, "Loads"),
    ("turbulence_pct", "Turbulence intensity", "%", 8, 30, 16, 1, "Loads"), ("extreme_gust_m_s", "Extreme gust", "m/s", 30, 75, 50, 1, "Loads"),
    ("ice_events_per_year", "Icing events", "/yr", 0, 30, 2, 1, "Loads"), ("turbine_age_years", "Turbine age", "yr", 0, 30, 8, 1, "Condition"),
    ("blade_erosion_pct", "Blade edge erosion", "%", 0, 90, 12, 1, "Condition"), ("gearbox_oil_temp_c", "Gearbox oil temperature", "°C", 40, 100, 62, 1, "Condition"),
    ("oil_iso_code", "Oil cleanliness (ISO code)", "", 13, 25, 16, 1, "Condition"), ("generator_winding_c", "Generator winding temperature", "°C", 60, 170, 100, 1, "Condition"),
    ("vibration_mm_s", "Drivetrain vibration", "mm/s", 0.5, 12, 2.2, 0.1, "Condition"), ("tower_coating_loss_pct", "Tower coating loss", "%", 0, 100, 10, 1, "Condition"),
    ("inspection_age_years", "Years since inspection", "yr", 0, 15, 2, 1, "Condition"),
]
SELECTS = [dict(key="site", label="Site", options=[dict(id="onshore", label="Onshore"), dict(id="offshore", label="Offshore")])]
DEFAULTS = {s[0]: s[5] for s in SPEC} | {"site": "onshore"}
LS = dict(blade_fatigue="Blade fatigue", blade_erosion="Blade edge erosion", drivetrain_life="Drivetrain bearing and gear life", generator_insulation="Generator insulation", tower_fatigue="Tower fatigue", foundation="Foundation overturning")
METRICS = [("hours", "Running hours", "h", 0), ("gear", "Gear life used", "%", 0), ("winding", "Insulation life used", "%", 0), ("moment", "Base moment", "MNm", 1)]


def evaluate(p, years):
    y = np.asarray(years, dtype=float); shape = (N, y.shape[-1]); off = p["site"] == "offshore"
    R = p["rotor_diameter_m"] / 2; area = np.pi * R ** 2
    T = p["turbine_age_years"] + y
    hours = T * 8760 * 0.85
    v = p["mean_wind_m_s"]; ti = p["turbulence_pct"] / 100
    thrust = 0.5 * 1.225 * area * 0.5 * (min(v * 1.4, 12.0)) ** 2 / 1000            # kN, typical operating thrust
    ext = 0.5 * 1.225 * area * 0.05 * p["extreme_gust_m_s"] ** 2 / 1000 * (1.15 if off else 1.0)
    M_op = thrust * p["hub_height_m"] / 1000                                         # MNm
    M_ext = ext * p["hub_height_m"] / 1000
    # blade fatigue (Miner): equivalent flap stress range grows with radius and turbulence
    d_blade = 18.0 * (R / 60.0) ** 1.2 * (ti / 0.16) * (1 + 0.05 * p["ice_events_per_year"]) * (1 + p["blade_erosion_pct"] / 400)
    n_cyc = 1.0e8 * (T / 20.0)
    dmg_b = n_cyc / (3e7 * (30.0 / np.maximum(d_blade * LOAD, 1)) ** 4)
    sf_blade = np.where(A_BLADE > 0, 1 / np.maximum(dmg_b / np.maximum(A_BLADE, 1e-3), 1e-6), 60.0)
    ero = np.clip(p["blade_erosion_pct"] / 100 + 0.012 * y * (1 + v / 10) * (1.5 if off else 1.0), 0, 1.2)
    sf_ero = np.where(A_ERO > 0, (1.0 - ero) / 0.35, 60.0)
    # drivetrain (L10 style)
    torque = p["rated_power_kw"] / 3000.0
    oil = (np.exp(-0.045 * (p["gearbox_oil_temp_c"] - 55.0))) * (0.82 ** np.maximum(p["oil_iso_code"] - 15, 0))
    l10 = 5e5 * torque ** -1.2 * oil * (1 / (1 + p["vibration_mm_s"] / 5)) * (1 / np.maximum(ti / 0.16, 0.3)) ** 0.6 / np.maximum(LOAD, .5)
    used = hours / np.maximum(l10, 1)
    sf_gear = np.where(A_GEAR > 0, A_GEAR / np.maximum(used, 1e-3), 60.0)
    # generator insulation (halving of life per 10 degC above class)
    life_h = 1.8e5 * 2.0 ** (-(p["generator_winding_c"] - 100.0) / 10.0)
    used_g = hours / life_h
    sf_gen = np.where(A_GEN > 0, 1.0 / np.maximum(used_g, 1e-3), 60.0)
    # tower fatigue and buckling
    Dt, tw = p["tower_diameter_m"], p["tower_wall_mm"] / 1000
    Z = np.pi / 4 * Dt ** 2 * tw
    coat = 1 + p["tower_coating_loss_pct"] / 100 * (1.4 if off else 0.6)
    t_rem = np.maximum(tw - 0.00006 * coat * T, 0.004)
    Z_rem = np.pi / 4 * Dt ** 2 * t_rem
    s_amp = 0.25 * M_op / np.maximum(Z_rem, 1e-4) * (ti / 0.16) ** 0.5 * (1.2 if off else 1.0)                # MPa
    dmg_t = (1.2e8 * (T / 20.0)) / (5e7 * (45.0 / np.maximum(s_amp, 1)) ** 3)
    sf_tower = np.where(A_TOWER > 0, np.minimum(1 / np.maximum(dmg_t / np.maximum(A_TOWER, 1e-3), 1e-6), 1.1 * 235 * A_TOWER / np.maximum(M_ext / np.maximum(Z_rem, 1e-4), 1)), 60.0)
    # foundation overturning
    cap_m = 170.0 * (p["rotor_diameter_m"] / 120.0) ** 2 * (Dt / 4.6) ** 0.5 * (1.0 if not off else 0.9)
    sf_f = np.where(A_FOUND > 0, cap_m * A_FOUND / np.maximum(M_ext, 1e-3) / (1 + 0.004 * T), 60.0)
    sf = dict(blade_fatigue=sf_blade, blade_erosion=sf_ero, drivetrain_life=sf_gear, generator_insulation=sf_gen, tower_fatigue=sf_tower, foundation=sf_f)
    sf = {k: np.broadcast_to(v, shape).copy() for k, v in sf.items()}
    sigma = 0.3 + 0.025 * p["inspection_age_years"] + 0.008 * y
    met = dict(hours=np.broadcast_to(hours, shape), gear=np.broadcast_to(np.where(A_GEAR > 0, 100 * used, 0.0), shape),
               winding=np.broadcast_to(np.where(A_GEN > 0, 100 * used_g, 0.0), shape), moment=np.broadcast_to(M_op, shape))
    return dict(sf=sf, sigma=np.broadcast_to(sigma, shape), metrics=met)


def tiles(p, now, comps, k, wi):
    gear = float(now["metrics"]["gear"][5, 0]); gen = float(now["metrics"]["winding"][6, 0]); mo = float(now["metrics"]["moment"][0, 0])
    return [tile("Health index", f"{k['health_index']:.0f}", "/100", k["state"], k["network_risk"]), tile("Mean risk", f"{k['network_risk']:.1f}", "%", "across 11 components", k["network_risk"]),
            tile("Worst component", k["worst_segment"], "", f"{k['worst_risk']:.1f} % risk", k["worst_risk"]), tile("Gearbox life used", f"{gear:.0f}", "%", "L10 estimate", None if gear < 70 else 50),
            tile("Generator insulation used", f"{gen:.0f}", "%", "thermal ageing", None if gen < 70 else 50), tile("Tower base moment", f"{mo:.0f}", "MNm", "normal operation", None),
            tile("Time to 50 % risk", ">100" if k["rul_capped"] else f"{k['rul_years']:.0f}", "yr", "first component to cross", 80 if k["rul_years"] < 5 else 50 if k["rul_years"] < 12 else 8)]


def diagnostics(p, comps, sf, rul, capped):
    n = []
    if sf["blade_fatigue"] < 2: n.append("Blade fatigue life is being used up fast. Check turbulence at the site and inspect the roots and bonds.")
    if sf["blade_erosion"] < 1.8 or p["blade_erosion_pct"] > 40: n.append("Leading-edge erosion is advanced. Repair or coat the edges to avoid lost output and structural damage.")
    if sf["drivetrain_life"] < 2: n.append("Gearbox and bearing life is short. Check oil cleanliness, filter and vibration.")
    if sf["generator_insulation"] < 2: n.append("Generator windings run hot, which shortens insulation life. Check cooling and load.")
    if sf["tower_fatigue"] < 2: n.append("Tower fatigue margin is thin. Inspect flange bolts and welds.")
    if p["oil_iso_code"] > 19: n.append("Gearbox oil is dirty. Replace filters and flush the oil.")
    if p["vibration_mm_s"] > 6: n.append("Drivetrain vibration is high. Check alignment and bearings.")
    if p["inspection_age_years"] > 5: n.append("The last inspection is old, so uncertainty is wide.")
    crit = [c["id"] for c in comps if c["risk"] >= 70]
    if crit: n.append("Critical components: " + ", ".join(crit) + ".")
    if not n: n.append("No screening threshold was triggered. That is not evidence the turbine is healthy.")
    return n


TURBINE = Asset("turbine", "Wind turbine", "component", "components", "Wind turbine", "Rotor blades, drivetrain, tower and foundation.", SPEC, SELECTS, DEFAULTS, COMPS, evaluate, LS, METRICS, tiles, diagnostics, "1.0")
