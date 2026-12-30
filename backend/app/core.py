"""Generic limit-state runner shared by the bridge and engine assets."""
from __future__ import annotations

import hashlib
from typing import Any, Callable

import numpy as np
from scipy.special import ndtr

from .plan import build as build_plan
from .engine import classify, rul_years


def rng(seed: str) -> np.random.Generator:
    return np.random.default_rng(int(hashlib.sha256(seed.encode()).hexdigest()[:12], 16))


class Asset:
    """Definition of an analysable asset. `evaluate(p, years[1,T]) -> dict(sf={ls: [N,T]}, sigma=[N,T] or scalar, metrics={k: [N,T]})`."""
    def __init__(self, id, label, noun, nouns, title, blurb, spec, selects, defaults, comps, evaluate, limit_states, metric_defs, tiles, diagnostics, version):
        self.id, self.label, self.noun, self.nouns, self.title, self.blurb = id, label, noun, nouns, title, blurb
        self.spec, self.selects, self.defaults, self.comps, self.evaluate = spec, selects, defaults, comps, evaluate
        self.limit_states, self.metric_defs, self.tiles, self.diagnostics, self.version = limit_states, metric_defs, tiles, diagnostics, version
        self.num = {s[0]: s for s in spec}

    def meta(self):
        return dict(id=self.id, label=self.label, noun=self.noun, nouns=self.nouns, title=self.title, blurb=self.blurb, limit_states=self.limit_states)

    def spec_payload(self):
        return dict(asset=self.meta(), parameters=[dict(key=s[0], label=s[1], unit=s[2], min=s[3], max=s[4], default=s[5], step=s[6], group=s[7]) for s in self.spec],
                    selects=self.selects, defaults=self.defaults)

    def normalise(self, raw):
        p = dict(self.defaults)
        for k, v in (raw or {}).items():
            if k in self.num:
                p[k] = float(min(max(float(v), self.num[k][3]), self.num[k][4]))
            else:
                for sel in self.selects:
                    if sel["key"] == k and v in [o["id"] for o in sel["options"]]:
                        p[k] = v
        return p

    def risk_of(self, p, years):
        r = self.evaluate(p, years)
        sig = np.asarray(r["sigma"])
        surv = np.ones_like(next(iter(r["sf"].values())))
        pf = {}
        for k, s in r["sf"].items():
            pf[k] = ndtr(-np.log(np.clip(s, 1e-3, 1e6)) / sig)
            surv = surv * (1 - pf[k])
        r["pf"], r["risk"] = pf, 100 * (1 - surv)
        return r

    def sensitivity(self, base, at_year=8.0):
        def net(p):
            return float(np.mean(self.risk_of(p, np.array([[at_year]]))["risk"]))
        b0 = net(base); rows = []
        for key, label, _u, lo, hi, _d, _st, group in self.spec:
            v = base[key]; step = max(abs(v) * 0.2, (hi - lo) * 0.05)
            up, dn = dict(base), dict(base); up[key], dn[key] = min(v + step, hi), max(v - step, lo)
            ru, rd = net(up), net(dn)
            rows.append(dict(key=key, label=label, low=round(rd - b0, 3), high=round(ru - b0, 3), swing=round(abs(ru - rd), 3), direction=1 if ru >= rd else -1, group=group))
        tot = sum(r["swing"] for r in rows) or 1.0
        for r in rows:
            r["share"] = round(r["swing"] / tot, 4)
        return sorted(rows, key=lambda r: -r["swing"])

    def run(self, raw, horizons_days=None, years_max=15):
        base = self.normalise(raw); horizons_days = horizons_days or [2, 5, 10, 30]
        n = len(self.comps)
        grid = np.arange(0, 101, dtype=float)[None, :]
        res = self.risk_of(base, grid)
        mean_r, worst_r = res["risk"].mean(axis=0), res["risk"].max(axis=0)
        rul, capped = rul_years(grid[0], worst_r)
        timeline = [dict(year=y, network_risk=round(float(mean_r[y]), 2), worst_risk=round(float(worst_r[y]), 2), best_risk=round(float(res["risk"][:, y].min()), 2)) for y in range(years_max + 1)]
        now = self.risk_of(base, np.array([[0.0]]))
        comps = []
        for i, c in enumerate(self.comps):
            r0 = float(now["risk"][i, 0]); st, tint = classify(r0)
            comps.append(dict(id=c["id"], index=i, name=c["name"], role=c["role"], zone=c["zone"], risk=round(r0, 2), state=st, tint=tint,
                              governing=min(now["sf"], key=lambda k: float(now["sf"][k][i, 0])),
                              risk_series=[round(float(x), 1) for x in res["risk"][i, :years_max + 1]],
                              rul_years=round(rul_years(grid[0], res["risk"][i])[0], 1),
                              metrics=[dict(label=lab, value=(round(float(now["metrics"][k][i, 0]), dec)), unit=u) for k, lab, u, dec in self.metric_defs] if self.metric_defs else []))
        wi = int(np.argmax(now["risk"][:, 0]))
        horizons = []
        for d in horizons_days:
            r = self.risk_of(base, np.array([[d / 365.0]]))
            wd = int(np.argmax(r["risk"][:, 0]))  # worst component at THIS horizon
            rk = float(r["risk"][wd, 0]); st, tint = classify(rk)
            horizons.append(dict(day=d, failure_risk_pct=round(rk, 2), state=st, corrosion_tint_hex=tint,
                                 cols=[dict(label=lab, value=f"{float(r['metrics'][k][wd, 0]):.{dec}f} {u}".strip()) for k, lab, u, dec in self.metric_defs[:3]]))
        sf_now = {k: round(float(v[:, 0].min()), 3) for k, v in now["sf"].items()}
        gov = min(sf_now, key=sf_now.get); state, tint = classify(float(worst_r[0]))
        k = dict(network_risk=round(float(mean_r[0]), 2), worst_risk=round(float(worst_r[0]), 2), worst_segment=self.comps[wi]["id"], rul_years=round(rul, 1), rul_capped=capped,
                 governing_limit_state=gov, safety_factors=sf_now, state=state, tint=tint, health_index=round(100 - float(mean_r[0]), 1),
                 segments_critical=sum(1 for c in comps if c["risk"] >= 70), segments_warning=sum(1 for c in comps if 45 <= c["risk"] < 70))
        tiles = self.tiles(base, now, comps, k, wi)
        notes = self.diagnostics(base, comps, sf_now, rul, capped)
        return dict(asset=self.meta(), tiles=tiles, model_version=f"genesis-{self.id}-{self.version}", engine="physics_limit_state_v1", parameters=base, timeline=timeline,
                    segments=comps, horizons=horizons, kpis=k, sensitivity=self.sensitivity(base), diagnostics=notes,
                    plan=build_plan(self.id, comps, res, self.meta()["limit_states"], years_max),
                    disclaimer="Screening-level model. Not a design-code check or a validated probability of failure.")


def tile(k, v, unit="", d="", risk=None):
    return dict(k=k, v=str(v), unit=unit, d=d, risk=risk)
