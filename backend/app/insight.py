"""Uncertainty ranges and what-if fixes. Both reuse the same physics, so they stay consistent with a normal run."""
from __future__ import annotations

import numpy as np

from . import assets, engine as pipe

YEARS = 15
GRID = np.arange(0, YEARS + 1, dtype=float)[None, :]


def _risk(asset: str, raw) -> np.ndarray:
    """Per-component risk matrix [N, YEARS+1] in percent."""
    if asset == "pipeline":
        return pipe.evaluate(pipe.segment_params(pipe.normalise(raw)), GRID)["risk"]
    a = assets.ASSETS[asset]
    return a.risk_of(a.normalise(raw), GRID)["risk"]


def _norm(asset: str, raw) -> dict:
    return pipe.normalise(raw) if asset == "pipeline" else assets.ASSETS[asset].normalise(raw)


def _spec(asset: str):
    s = assets.spec(asset)
    return {p["key"]: p for p in s["parameters"]}


# inputs an engineer rarely knows exactly: (relative 1-sigma as lognormal, or absolute sigma)
UNCERTAIN = {
    "pipeline": dict(pit_depth_mm=("rel", .30), defect_length_mm=("rel", .30), resistivity_ohm_cm=("rel", .25), chloride_ppm=("rel", .30),
                     soil_humidity_pct=("rel", .10), cp_effectiveness_pct=("abs", 12), pipe_age_years=("rel", .05), pressure_psi=("rel", .05), wall_thickness_mm=("rel", .03)),
    "bridge": dict(crack_width_mm=("rel", .30), chloride_ppm=("rel", .30), cover_mm=("rel", .10), scour_depth_m=("rel", .30), humidity_pct=("rel", .08),
                   traffic_load_kn_m=("rel", .10), river_velocity_m_s=("rel", .15), bridge_age_years=("rel", .04)),
    "engine": dict(soot_pct=("rel", .25), vibration_mm_s=("rel", .20), sulfur_ppm=("rel", .25), running_hours=("rel", .05), cooling_eff_pct=("abs", 3),
                   exhaust_temp_c=("rel", .03), load_pct=("rel", .06), oil_hours=("rel", .10)),
}


def uncertainty(asset: str, raw, n: int = 64) -> dict:
    base = _norm(asset, raw); spec = _spec(asset); rng = np.random.default_rng(7)
    keys = [k for k in UNCERTAIN[asset] if k in spec]
    draws = {k: [] for k in keys}; means, worsts, final = [], [], []
    for _ in range(n):
        p = dict(base)
        for k in keys:
            kind, s = UNCERTAIN[asset][k]; v = float(base[k])
            v = v * float(np.exp(rng.normal(0, s))) if kind == "rel" else v + float(rng.normal(0, s))
            v = min(max(v, spec[k]["min"]), spec[k]["max"]); p[k] = v; draws[k].append(v)
        r = _risk(asset, p); means.append(r.mean(axis=0)); worsts.append(r.max(axis=0)); final.append(r[:, -1])
    means, worsts, final = np.array(means), np.array(worsts), np.array(final)
    pc = lambda a, q: [round(float(x), 2) for x in np.percentile(a, q, axis=0)]
    r0 = _risk(asset, base)
    drivers = []
    for k in keys:
        x = np.array(draws[k]); y = means[:, -1]
        c = 0.0 if x.std() < 1e-9 or y.std() < 1e-9 else float(np.corrcoef(np.argsort(np.argsort(x)), np.argsort(np.argsort(y)))[0, 1])
        drivers.append(dict(key=k, label=spec[k]["label"], corr=round(c, 2)))
    drivers.sort(key=lambda d: -abs(d["corr"]))
    return dict(years=list(range(YEARS + 1)), samples=n,
                mean=dict(p10=pc(means, 10), p50=pc(means, 50), p90=pc(means, 90), base=[round(float(x), 2) for x in r0.mean(axis=0)]),
                worst=dict(p10=pc(worsts, 10), p50=pc(worsts, 50), p90=pc(worsts, 90), base=[round(float(x), 2) for x in r0.max(axis=0)]),
                at_year=dict(base=round(float(r0.mean(axis=0)[-1]), 2), low=round(float(np.percentile(means[:, -1], 10)), 2), high=round(float(np.percentile(means[:, -1], 90)), 2)),
                prob_any_rebuild=round(float((final.max(axis=1) >= 70).mean() * 100), 1), drivers=drivers[:5],
                note="Range = 10th to 90th percentile when the uncertain inputs are varied around your values.")


# ----------------------------------------------------------------- fixes
def _mul(p, k, f, spec): p[k] = min(max(p[k] * f, spec[k]["min"]), spec[k]["max"])
def _set(p, k, v, spec): p[k] = min(max(v, spec[k]["min"]), spec[k]["max"])


def _fixes(asset: str, p: dict, spec: dict):
    """list of (id, label, what it does, cost USD, function)."""
    if asset == "pipeline":
        d = float(p["outer_diameter_mm"]) / 900.0
        return [
            ("cp", "Install cathodic protection", "Adds an impressed-current system so the steel is protected from soil corrosion.", 180_000 * (0.5 + 0.5 * d), lambda q: _set(q, "cp_effectiveness_pct", max(q["cp_effectiveness_pct"], 85), spec)),
            ("recoat", "Re-coat with 3-layer polyethylene" if p.get("coating") == "fbe" else "Re-coat with fusion-bonded epoxy", "Strips the old coating and applies a new one along the main.", 420_000 * d, lambda q: q.update(coating="3lpe" if q.get("coating") == "fbe" else "fbe")),
            ("pits", "Sleeve the deepest pits", "Repairs the worst corrosion pits with clamps or weld patches.", 95_000, lambda q: (_mul(q, "pit_depth_mm", .25, spec), _mul(q, "defect_length_mm", .3, spec))),
            ("soil", "Re-backfill with clean sand", "Replaces aggressive soil around the pipe so it corrodes more slowly.", 260_000 * (0.6 + 0.4 * d), lambda q: (_mul(q, "resistivity_ohm_cm", 2, spec), _mul(q, "chloride_ppm", .5, spec), _mul(q, "soil_humidity_pct", .8, spec))),
            ("surge", "Slower valve closure + surge vessel", "Reduces pressure spikes that fatigue welds and fittings.", 70_000, lambda q: (_mul(q, "closure_time_s", 3, spec), _mul(q, "pressure_psi", .92, spec))),
            ("inspect", "In-line inspection survey", "Surveys the pipe so real defect sizes replace assumed ones.", 60_000 * d, lambda q: _set(q, "inspection_age_years", 0, spec)),
            ("renew", "Replace the whole main", "Lays new pipe along the full length.", 3_200_000 * d, lambda q: (_set(q, "pipe_age_years", 1, spec), _set(q, "pit_depth_mm", 0, spec), _set(q, "defect_length_mm", 0, spec), q.update(coating="fbe"))),
        ]
    if asset == "bridge":
        s = float(p["span_m"]) * float(p["n_arches"]) / 180.0
        return [
            ("seal", "Seal cracks and renew waterproofing", "Injects cracks and seals the surface so salt water cannot reach the steel.", 140_000 * s, lambda q: (_mul(q, "crack_width_mm", .3, spec), _mul(q, "chloride_ppm", .6, spec))),
            ("scour", "Rock riprap around the foundations", "Protects footings and piers from the river washing the soil away.", 220_000 * s, lambda q: _mul(q, "scour_depth_m", .25, spec)),
            ("cover", "Resurface deck and add cover", "Adds protective concrete cover over the reinforcement.", 380_000 * s, lambda q: _set(q, "cover_mm", q["cover_mm"] + 20, spec)),
            ("ribs", "Strengthen the arch ribs", "Bonds steel plates or fibre wrap onto the ribs.", 900_000 * s, lambda q: _mul(q, "rib_area_m2", 1.25, spec)),
            ("traffic", "Limit heavy vehicles", "Posts a weight limit and diverts the heaviest trucks.", 15_000, lambda q: (_mul(q, "heavy_pct", .5, spec), _mul(q, "traffic_load_kn_m", .85, spec))),
            ("inspect", "Detailed inspection", "Full survey of the structure and foundations.", 25_000 * s, lambda q: _set(q, "inspection_age_years", 0, spec)),
        ]
    k = (float(p["rated_power_kw"]) / 1500.0) ** 0.7
    return [
        ("oil", "Oil change, filter and soot clean-out", "Fresh oil and filters protect liners and bearings.", 12_000 * k, lambda q: (_set(q, "oil_hours", 0, spec), _mul(q, "soot_pct", .4, spec), _mul(q, "filter_dp_kpa", .3, spec))),
        ("cooling", "Clean and overhaul the cooling system", "New radiator cleaning, thermostat and pump checks.", 35_000 * k, lambda q: (_set(q, "cooling_eff_pct", 98, spec), _mul(q, "coolant_temp_c", .93, spec))),
        ("balance", "Align and balance the engine", "Removes vibration that fatigues the crankshaft and mounts.", 28_000 * k, lambda q: _mul(q, "vibration_mm_s", .4, spec)),
        ("turbo", "Refurbish the turbocharger", "New bearings and seals, cleaned heat shield.", 60_000 * k, lambda q: _mul(q, "exhaust_temp_c", .94, spec)),
        ("fuel", "Switch to low-sulfur fuel", "Cuts acid wear on liners and rings.", 9_000 * k, lambda q: _mul(q, "sulfur_ppm", .2, spec)),
        ("derate", "Run at 85 % load", "Lower load reduces heat and wear, with a small loss of output.", 0, lambda q: _mul(q, "load_pct", .85, spec)),
        ("overhaul", "Major overhaul", "New liners, pistons, rings and bearings; engine hours reset.", 220_000 * k, lambda q: (_mul(q, "running_hours", .25, spec), _set(q, "oil_hours", 0, spec), _mul(q, "soot_pct", .5, spec))),
    ]


def _stats(r: np.ndarray) -> dict:
    return dict(mean15=round(float(r[:, -1].mean()), 2), worst15=round(float(r[:, -1].max()), 2), rebuild=int((r[:, -1] >= 70).sum()), repair=int(((r[:, -1] >= 45) & (r[:, -1] < 70)).sum()))


def what_if(asset: str, raw, chosen: list[str] | None = None) -> dict:
    base = _norm(asset, raw); spec = _spec(asset); fx = _fixes(asset, base, spec)
    r0 = _risk(asset, base); before = _stats(r0)
    rows = []
    for fid, label, desc, cost, fn in fx:
        q = dict(base); fn(q); r1 = _risk(asset, q); after = _stats(r1)
        gain = before["mean15"] - after["mean15"]
        rows.append(dict(id=fid, label=label, desc=desc, cost=round(cost, -3), after=after, gain=round(gain, 2),
                         per_100k=round(gain / (cost / 100_000), 2) if cost > 0 else None,
                         fixed=[i for i in range(r0.shape[0]) if r0[i, -1] >= 45 and r1[i, -1] < 45]))
    rows = [r for r in rows if r["gain"] > 0.05]
    rows.sort(key=lambda x: (-(x["per_100k"] if x["per_100k"] is not None else 1e9), x["cost"]))
    combined = None
    if chosen:
        q = dict(base); cost = 0.0
        for fid, _l, _d, c, fn in fx:
            if fid in chosen: fn(q); cost += c
        r1 = _risk(asset, q)
        combined = dict(ids=[c for c in chosen if any(f[0] == c for f in fx)], cost=round(cost, -3), params={k: (round(v, 4) if isinstance(v, float) else v) for k, v in q.items()}, before=before, after=_stats(r1),
                        mean_before=[round(float(x), 2) for x in r0.mean(axis=0)], mean_after=[round(float(x), 2) for x in r1.mean(axis=0)])
    return dict(asset=asset, years=YEARS, before=before, fixes=rows, combined=combined,
                note="Costs are rough planning figures (about ±50 %), not quotes. Risk figures come from the screening model.")
