import os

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


def answer_question(req: AIRequest):
    local = {"mode": "local_rules", "answer": _local(req), "safety_note": SAFETY}
    base, key, model = os.getenv("AI_API_BASE_URL", "").rstrip("/"), os.getenv("AI_API_KEY", ""), os.getenv("AI_MODEL", "")
    if base and key and model:
        try:
            ctx = ""
            if req.result:
                ctx = f"\nKPIs: {req.result.get('kpis')}\nTop sensitivities: {(req.result.get('sensitivity') or [])[:5]}\nParameters: {req.parameters}"
            resp = httpx.post(base + "/chat/completions", headers={"Authorization": f"Bearer {key}"}, timeout=25, json={"model": model, "messages": [
                {"role": "system", "content": "You are the GENESIS engineering assistant. Distinguish screening estimates from validated results. Never claim certification or safety."},
                {"role": "user", "content": req.prompt + ctx}]})
            resp.raise_for_status()
            return {"mode": "external_llm", "answer": resp.json()["choices"][0]["message"]["content"], "safety_note": SAFETY}
        except httpx.HTTPStatusError as exc:  # fall back to local answer, but say why (never include the key)
            try:
                detail = str((exc.response.json().get("error") or {}).get("message") or "")[:220]
            except Exception:
                detail = ""
            return {**local, "external_ai_error": f"The AI service answered HTTP {exc.response.status_code}. {detail}".strip()}
        except Exception as exc:
            return {**local, "external_ai_error": f"Could not reach the AI service ({type(exc).__name__})."}
    missing = [n for n, v in (("AI_API_BASE_URL", base), ("AI_API_KEY", key), ("AI_MODEL", model)) if not v]
    return {**local, "external_ai_error": "Not set up on the server. Missing: " + ", ".join(missing) + "."}
