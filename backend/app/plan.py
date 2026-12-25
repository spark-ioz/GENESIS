"""Damage and action plan: which parts are damaged after the outlook, and what to do about it."""
import numpy as np

# per asset, per limit state: what the damage is, then prevention, repair and rebuild steps
LIB = {
    "pipeline": {
        "burst": dict(damage="Wall thinning from corrosion pits is lowering burst capacity.",
                      prevent=["Restore or add cathodic protection and check potentials every quarter", "Recoat exposed steel at the next excavation", "Keep pressure below the reduced safe working level"],
                      repair=["Sleeve or clamp the deepest pits after an in-line or direct inspection", "Apply composite wrap over the thinned length", "Re-test pressure after repair"],
                      rebuild=["Cut out and replace the section with new coated pipe", "Add a new anode bed and test points", "Upgrade to 3LPE or FBE coating"]),
        "yield": dict(damage="Combined pressure and external loads are close to the yield limit.",
                      prevent=["Limit pressure peaks and surge", "Keep heavy traffic off the shallow cover", "Check supports and bedding at the next dig"],
                      repair=["Add select backfill and a load-spreading slab", "Reduce operating pressure until repaired"],
                      rebuild=["Replace with a thicker-wall pipe", "Re-lay at greater burial depth"]),
        "ring_deflection": dict(damage="The pipe is squashing out of round under soil and traffic load.",
                      prevent=["Improve bedding compaction at every excavation", "Add cover or a protection slab at crossings"],
                      repair=["Excavate and re-bed the pipe with compacted granular fill", "Install internal strut or liner if deflection exceeds limits"],
                      rebuild=["Replace the deformed length with stiffer pipe", "Re-lay with controlled bedding and cover"]),
        "through_wall_leak": dict(damage="Corrosion pits are about to go through the wall and leak.",
                      prevent=["Run a leak survey every six months", "Raise cathodic protection output", "Inspect the deepest pits first"],
                      repair=["Weld-patch or clamp every pit near full depth", "Re-coat the repaired area and re-check potentials"],
                      rebuild=["Replace the leaking section and fit new coating", "Re-lay with soil-compatible backfill"]),
        "fatigue": dict(damage="Pressure cycling is consuming fatigue life at welds and fittings.",
                      prevent=["Slow valve closures and add surge protection", "Reduce pump start/stop pressure swings"],
                      repair=["Inspect girth welds, grind out cracks and re-weld", "Fit a surge vessel or relief valve"],
                      rebuild=["Replace fatigued fittings and weld joints", "Redesign the pump station controls for soft starts"]),
    },
    "bridge": {
        "arch_compression": dict(damage="The arch is working close to its compressive capacity.",
                      prevent=["Limit heavy vehicles and keep the load rating posted", "Monitor strain gauges at the crown and springings"],
                      repair=["Strengthen ribs with bonded steel plates or fibre wrap", "Repair spalled or crushed concrete", "Reduce dead load by replacing heavy surfacing"],
                      rebuild=["Add a new rib or thicken the arch ring", "Replace the arch and re-use the foundations if sound"]),
        "combined_bending": dict(damage="Wind, temperature and seismic bending are stressing the ribs and joints.",
                      prevent=["Check bearings and expansion joints each year", "Keep drainage and joints clear so the structure moves freely"],
                      repair=["Replace joints and bearings", "Add lateral bracing or seismic restrainers", "Grout and seal cracked ribs"],
                      rebuild=["Rebuild the affected rib section with a stiffer profile", "Add new bracing between the ribs"]),
        "fatigue": dict(damage="Repeated traffic loading is using up the fatigue life of members and connections.",
                      prevent=["Restrict heavy trucks on the worst lanes", "Inspect connection details every two years"],
                      repair=["Retrofit fatigue-prone details and drill crack-stop holes", "Add stiffeners or doubler plates"],
                      rebuild=["Replace the deck spans or members with modern fatigue-rated details"]),
        "foundation_scour": dict(damage="River flow is scouring away the soil that supports the foundation.",
                      prevent=["Survey the river bed after every flood", "Place rock riprap around footings and piers", "Keep debris away from the piers"],
                      repair=["Underpin the foundation and fill scour holes", "Add sheet piles or a concrete apron"],
                      rebuild=["Extend the foundation to deeper bearing layers", "Rebuild the abutment or pier on piles"]),
        "durability": dict(damage="Chloride and moisture are corroding the reinforcement and weakening the concrete.",
                      prevent=["Seal the concrete and renew waterproofing", "Fix drainage so salt water does not sit on the structure", "Install cathodic protection on reinforcement"],
                      repair=["Remove contaminated concrete, treat steel and repair with patch mortar", "Apply protective coating and seal cracks"],
                      rebuild=["Replace the corroded section with new concrete of greater cover", "Re-cast the deck or rib with epoxy-coated reinforcement"]),
    },
    "engine": {
        "liner_wear": dict(damage="Cylinder liners and rings are wearing faster than expected.",
                      prevent=["Change oil and filters on schedule", "Keep intake air filter clean", "Avoid long periods at very low load"],
                      repair=["Measure bore wear and hone or replace rings", "Replace worn liners and gaskets"],
                      rebuild=["Overhaul the engine with new liners, pistons and rings", "Replace the block if bores are beyond limits"]),
        "thermal_fatigue": dict(damage="Repeated heating and cooling is cracking heads and exhaust parts.",
                      prevent=["Use warm-up and cool-down procedures", "Reduce the number of start/stop cycles"],
                      repair=["Inspect heads for cracks and replace gaskets", "Replace cracked manifolds"],
                      rebuild=["Fit new cylinder heads and exhaust manifold", "Re-balance cylinders after rebuild"]),
        "cooling_margin": dict(damage="The cooling system has little margin before overheating.",
                      prevent=["Clean the radiator and check fan belts", "Test coolant quality every six months"],
                      repair=["Flush the cooling circuit and replace the thermostat and hoses", "Repair or replace the water pump"],
                      rebuild=["Replace the radiator core and water pump", "Upgrade the cooling pack capacity"]),
        "bearing_film": dict(damage="The oil film in the bearings is too thin to protect the shaft.",
                      prevent=["Keep oil clean and at the right viscosity", "Check oil pressure and temperature trends"],
                      repair=["Replace main and big-end bearings", "Replace the oil pump and clean the galleries"],
                      rebuild=["Regrind or replace the crankshaft and fit new bearings", "Fit new oil cooler and filters"]),
        "crank_fatigue": dict(damage="The crankshaft is approaching its fatigue life.",
                      prevent=["Keep vibration low and check torsional dampers", "Avoid overload and resonance speeds"],
                      repair=["Crack test the crankshaft and replace the damper", "Regrind journals within limits"],
                      rebuild=["Replace the crankshaft", "Re-align the engine and generator"]),
        "turbo_thermal": dict(damage="The turbocharger is running too hot for long life.",
                      prevent=["Keep exhaust temperature within limits", "Let the turbo cool at idle before shutdown"],
                      repair=["Clean the turbo and replace bearings and seals", "Replace the heat shield and gaskets"],
                      rebuild=["Replace the turbocharger", "Check intake and exhaust for blockage"]),
    },
}
STATUS = [("rebuild", 70, "high"), ("repair", 45, "medium"), ("monitor", 20, "low")]


def build(asset_id, comps, res, ls_names, years_max):
    lib = LIB.get(asset_id, {})
    items = []
    for i, c in enumerate(comps):
        s = c["risk_series"]; r15 = s[years_max]
        status, effort = next(((n, e) for n, t, e in STATUS if r15 >= t), ("ok", "none"))
        if status == "ok":
            continue
        gov = min(res["sf"], key=lambda k: float(res["sf"][k][i, years_max]))
        l = lib.get(gov, {})
        y45 = next((y for y, v in enumerate(s) if v >= 45), None); y70 = next((y for y, v in enumerate(s) if v >= 70), None)
        if status == "rebuild" and y70 is not None:
            when = "Already critical" if y70 == 0 else f"Plan to rebuild before year {y70}"
        elif status == "repair" and y45 is not None:
            when = "Already needs repair" if y45 == 0 else f"Repair before year {y45}"
        else:
            when = "Monitor; no action needed yet"
        items.append(dict(id=c["id"], name=c["name"], zone=c["zone"], status=status, effort=effort, risk_now=c["risk"], risk_15=r15, year_45=y45, year_70=y70, when=when,
                          cause=ls_names.get(gov, gov), cause_key=gov, damage=l.get("damage", ""), prevent=l.get("prevent", []), repair=l.get("repair", []),
                          rebuild=l.get("rebuild", []) if status == "rebuild" else []))
    items.sort(key=lambda x: -x["risk_15"])
    counts = {k: sum(1 for x in items if x["status"] == k) for k in ("rebuild", "repair", "monitor")}
    counts["ok"] = len(comps) - len(items)
    return dict(items=items, counts=counts, years=years_max)
