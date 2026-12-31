import os
import time

import httpx

from .schemas import AIRequest

SAFETY = "I cannot certify structural integrity or approve operation. These are screening estimates, not validated failure probabilities."
LABELS = {"burst": "burst with a corrosion defect", "yield": "combined yield stress", "ring_deflection": "ring deflection",
          "through_wall_leak": "through-wall leak from pitting", "fatigue": "pressure-cycle fatigue"}


def _local(req: AIRequest) -> str:
    q = req.prompt.lower()
    r = req.result or {}
    k = r.get("kpis")
    if not k:
        return "Run a simulation first. After that I can explain the governing limit state, the sensitivities and which inputs to improve."
    lines = []
    a = r.get("asset") or {}
    noun, title = a.get("noun", "section"), a.get("title", "network")
    gov = (a.get("limit_states") or {}).get(k["governing_limit_state"]) or LABELS.get(k["governing_limit_state"], k["governing_limit_state"])
    top = ", ".join(f"{s['label']} ({s['share'] * 100:.0f} %)" for s in (r.get("sensitivity") or [])[:3])
    worst = k["worst_segment"]
    if any(w in q for w in ["sensit", "factor", "driver", "why", "matter", "most"]):
        lines.append(f"The biggest drivers of risk over the 15-year outlook are {top}.")
    if any(w in q for w in ["life", "rul", "remaining", "when", "years"]):
        lines.append(f"The first {noun} crosses 50 % risk in about {k['rul_years']:.0f} years" + (" (capped at the model horizon)." if k["rul_capped"] else "."))
    if any(w in q for w in ["fix", "improve", "reduce", "recommend", "do", "should", "suggest"]):
        tips = {"bridge": "Options: seal or re-cover the worst concrete, repair cracks, protect the foundations against scour, limit heavy traffic and update the inspection age after the next survey.",
                "engine": "Options: overhaul the worst cylinders and turbo, change oil and filters, restore cooling efficiency, avoid sustained overload and update the running hours after service.",
                "tank": "Options: repair the floor and the cathodic protection, re-coat the shell, fix the foundation settlement, keep water out of the tank bottom and inspect the worst plates.",
                "turbine": "Options: inspect the blade roots and bolts, rebalance or repair the blades, service the gearbox and bearings, and reduce load in strong turbulence.",
                "dam": "Options: repair seepage and drains, relieve pore pressure, strengthen the spillway or gates, check the foundation and slopes, and keep the reservoir level inside the safe range.",
                "vessel": "Options: re-inspect the thinnest shell sections, repair corrosion and weld flaws, check the relief valve, reduce pressure or temperature cycling and update the measured thickness."}
        lines.append(tips.get(a.get("id"), "Options: add or repair cathodic protection, recoat or replace the worst sections, reduce surge by lengthening valve closure, inspect the sections with the deepest pits and update the pit depth input."))
    if not lines:
        lines.append(f"Average risk across the {title.lower()} is {k['network_risk']:.1f} % (health index {k['health_index']:.0f}). The worst {noun} is {worst} at {k['worst_risk']:.1f} %. "
                     f"The governing limit state is {gov}, with a safety factor of {min(k['safety_factors'].values()):.2f}. Main drivers: {top}.")
    for d in (r.get("diagnostics") or [])[:2]:
        lines.append(d)
    return " ".join(lines)


APP_GUIDE = """About the GENESIS website (use this when the user asks how to use it):
- Pick an asset (pipeline, bridge, engine, tank, turbine, dam, vessel) from the sidebar or the dynamic island at the top.
- To run the model: open Simulation (or the Dashboard), set the sliders, then press the 'Run simulation' button. The result card explains it in plain English.
- Dashboard: health index, worst part, 15-year risk chart. Design Studio: change the structure itself and see it in 3D. 3D Workspace and Realistic 3D: interactive 3D model, parts turn amber/red as risk grows; in Realistic 3D the Controls panel (left) and Results panel (right) open from the screen edges and can be pinned.
- Forecast: risk year by year, plus a machine-learning check that compares a learned model with the physics engine. Sensors & Alerts: simulated sensors and alarms (acknowledge to dismiss). Reports: damage list, action plan and the 'What if I fix it?' planner. Library/Projects: import .glb models and saved models (login needed to keep them). Settings: theme, units, email alerts.
- Ctrl+K opens quick search. The numbers are physics-based screening estimates, not a safety certificate; the sensors are simulated."""

SYSTEM = ("You are the GENESIS engineering assistant. Answer in clear, friendly language and match the user's level (for example, simple words if they ask for a 12-year-old). "
          "Distinguish screening estimates from validated results. Never claim certification or safety. Use the simulation numbers you are given; do not invent numbers.\n" + APP_GUIDE)

HARD_WORDS = ("why", "compare", "versus", " vs ", "trade-off", "tradeoff", "optimi", "what if", "what should", "recommend", "plan", "strategy", "explain in detail",
              "step by step", "calculate", "derive", "difference between", "prioriti", "cost", "justify")
EASY_WORDS = ("how to run", "how do i", "where is", "what is the use", "what does", "what is a ", "what is the 3d", "button", "page", "open ", "which tab")


def _complexity(prompt: str) -> int:
    """0 = simple, 1 = normal, 2 = hard. A cheap rule-based guess (no extra AI call)."""
    q = " " + prompt.lower() + " "
    score = sum(w in q for w in HARD_WORDS) * 2 + (1 if len(prompt) > 220 else 0) + (1 if q.count("?") > 1 else 0)
    if score >= 3:
        return 2
    if score == 0 and (len(prompt) < 30 or any(w in q for w in EASY_WORDS)):
        return 0
    return 1


def _tiers() -> dict[str, str]:
    return {k: os.getenv(v, "").strip() for k, v in (("fast", "AI_MODEL_FAST"), ("main", "AI_MODEL"), ("strong", "AI_MODEL_STRONG"))}


def _chain(prompt: str, choice: str = "auto") -> list[str]:
    """Models to try, best fit first, then the rest as backups. A model the user picked goes first."""
    t = _tiers()
    if choice in t and t[choice]:
        order = [t[choice], t["main"], t["strong"], t["fast"]]
    else:
        fast, main, strong = t["fast"], t["main"], t["strong"]
        order = {0: [fast, main, strong], 1: [main, strong, fast], 2: [strong, main, fast]}[_complexity(prompt)]
    out: list[str] = []
    for m in order:
        if m and m not in out:
            out.append(m)
    return out


def model_menu() -> dict:
    """What the chat box offers in its model picker (names only, never the key)."""
    t = _tiers(); items = [dict(key="auto", name="Auto", desc="Picks a model by how hard your question is")]
    for k, desc in (("fast", "Fast: quick answers to simple questions"), ("main", "Standard: everyday questions"), ("strong", "Strong: harder, longer questions")):
        if t[k]:
            items.append(dict(key=k, name=t[k], desc=desc))
    items.append(dict(key="rules", name="Built-in rules", desc="No AI: answers come straight from the engine numbers"))
    return dict(configured=bool(os.getenv("AI_API_BASE_URL") and os.getenv("AI_API_KEY") and any(t.values())), models=items)


def answer_question(req: AIRequest):
    local = {"mode": "local_rules", "answer": _local(req), "safety_note": SAFETY}
    base, key = os.getenv("AI_API_BASE_URL", "").rstrip("/"), os.getenv("AI_API_KEY", "")
    if req.choice == "rules":
        return {**local, "external_ai_error": "You chose the built-in rules."}
    models = _chain(req.prompt, req.choice)
    if not (base and key and models):
        missing = [n for n, v in (("AI_API_BASE_URL", base), ("AI_API_KEY", key), ("AI_MODEL", models)) if not v]
        return {**local, "external_ai_error": "Not set up on the server. Missing: " + ", ".join(missing) + "."}
    ctx = ""
    if req.result:
        ctx = f"\nKPIs: {req.result.get('kpis')}\nTop sensitivities: {(req.result.get('sensitivity') or [])[:5]}\nParameters: {req.parameters}"
    past = [{"role": h.get("role"), "content": str(h.get("content", ""))[:1200]} for h in req.history[-8:] if h.get("role") in ("user", "assistant") and h.get("content")]
    deadline = time.monotonic() + 70  # total time budget across all attempts
    attempts = models if len(models) > 1 else models * 2  # a single model gets one retry
    errors: list[str] = []
    for i, model in enumerate(attempts):
        left = deadline - time.monotonic()
        if left < 5:
            break
        try:
            resp = httpx.post(base + "/chat/completions", headers={"Authorization": f"Bearer {key}"}, timeout=min(45, left),
                              json={"model": model, "messages": [{"role": "system", "content": SYSTEM}, *past, {"role": "user", "content": req.prompt + ctx}]})
            resp.raise_for_status()
            return {"mode": "external_llm", "model": model, "answer": resp.json()["choices"][0]["message"]["content"], "safety_note": SAFETY}
        except httpx.HTTPStatusError as exc:  # say why, but never include the key
            try:
                detail = str((exc.response.json().get("error") or {}).get("message") or "")[:160]
            except Exception:
                detail = ""
            errors.append(f"{model}: HTTP {exc.response.status_code}. {detail}".strip())
        except Exception as exc:
            errors.append(f"{model}: {'timed out' if isinstance(exc, httpx.TimeoutException) else 'could not reach the service (' + type(exc).__name__ + ')'}")
        if len(models) == 1 and i == 0:
            time.sleep(1.5)
    return {**local, "external_ai_error": "All AI attempts failed. " + " | ".join(errors[:3])}
