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
    "tank": {
        "shell_hoop": dict(damage="Shell plates are carrying high stress for their remaining thickness.", prevent=["Lower the maximum fill level until repaired", "Check shell thickness on every course"], repair=["Weld doubler plates on thin areas", "Re-rate the tank to a lower fill height"], rebuild=["Replace the bottom shell courses", "Build a new tank with thicker plate"]),
        "wall_loss": dict(damage="Corrosion has thinned the shell walls.", prevent=["Recoat the shell and fix coating breaks", "Take thickness readings every five years"], repair=["Patch thin spots with weld overlay", "Replace the worst shell plates"], rebuild=["Replace the shell courses and recoat", "Retire the tank and build a new one"]),
        "bottom_leak": dict(damage="Corrosion under the floor is about to cause a leak.", prevent=["Drain water from the tank bottom", "Add cathodic protection under the floor", "Run a floor scan at the next outage"], repair=["Patch or replace corroded floor plates", "Install a floor lining"], rebuild=["Replace the whole floor and add a leak-detection layer"]),
        "buckling": dict(damage="The upper shell has thin margin against wind and vacuum.", prevent=["Keep vents clear and working", "Avoid pumping out faster than the vent allows"], repair=["Add a wind girder or stiffening rings", "Upgrade vents and pressure-vacuum valves"], rebuild=["Replace the top courses with thicker plate"]),
        "settlement": dict(damage="The foundation is settling unevenly.", prevent=["Survey the ring wall every year", "Keep surface water away from the foundation"], repair=["Jack and level the tank, then grout the ring wall", "Flex connections on nozzles"], rebuild=["Rebuild the foundation on piles or improved ground"]),
        "roof_corrosion": dict(damage="Roof plates and rafters are corroding.", prevent=["Keep the roof drained and coated", "Inspect rafters at each outage"], repair=["Patch the roof plates and repaint", "Replace corroded rafters"], rebuild=["Replace the whole roof"]),
    },
    "turbine": {
        "blade_fatigue": dict(damage="Blade fatigue life is being used up.", prevent=["Reduce output in high turbulence", "Inspect blade roots and bonds each year"], repair=["Repair cracks and bond lines", "Retrofit stall strips or tuned dampers"], rebuild=["Replace the affected blade"]),
        "blade_erosion": dict(damage="The leading edges are eroded.", prevent=["Apply protective tape or coating early", "Slow the rotor in heavy rain or hail"], repair=["Fill and recoat the leading edge", "Add edge protection shells"], rebuild=["Replace the blade"]),
        "drivetrain_life": dict(damage="Gearbox and main bearing are nearing the end of their life.", prevent=["Keep gearbox oil clean and cool", "Trend vibration and oil particle counts"], repair=["Replace bearings and worn gears in the field", "Re-align the drivetrain"], rebuild=["Replace the gearbox or main bearing"]),
        "generator_insulation": dict(damage="Winding insulation is aging from heat.", prevent=["Clean the cooling circuit", "Avoid long runs at full load in hot weather"], repair=["Rewind or re-insulate the stator", "Fix cooling airflow"], rebuild=["Replace the generator"]),
        "tower_fatigue": dict(damage="Tower welds and flange bolts are fatiguing.", prevent=["Torque flange bolts on schedule", "Reduce loading in strong turbulence"], repair=["Repair weld cracks and replace bolts", "Repaint to stop corrosion"], rebuild=["Replace the affected tower section"]),
        "foundation": dict(damage="The foundation has less overturning margin than designed.", prevent=["Check for grout cracks and settlement", "Avoid operating in extreme wind"], repair=["Regrout the base and add anchors", "Repair cracked concrete"], rebuild=["Strengthen or rebuild the foundation"]),
    },
    "dam": {
        "sliding": dict(damage="Resistance to sliding along the foundation is falling.", prevent=["Keep drains clean and working", "Lower the reservoir before floods if possible"], repair=["Install post-tensioned anchors", "Re-drill drains to cut uplift"], rebuild=["Buttress or thicken the dam section"]),
        "overturning": dict(damage="The dam has less margin against overturning.", prevent=["Control the reservoir level", "Maintain drains to hold uplift down"], repair=["Add anchors or a downstream buttress"], rebuild=["Add mass or rebuild the monolith"]),
        "toe_compression": dict(damage="High compressive stress is building at the toe.", prevent=["Keep uplift low through drains", "Watch for cracks at the toe"], repair=["Repair spalled concrete and add toe support"], rebuild=["Rebuild the toe with stronger concrete"]),
        "seepage_piping": dict(damage="Seepage through the foundation is rising.", prevent=["Measure seepage weekly and watch for muddy water", "Keep drains open"], repair=["Curtain grouting and drain renewal", "Add filters at seepage exits"], rebuild=["Build a cut-off wall or new foundation seal"]),
        "concrete_ageing": dict(damage="Concrete is weakening from freeze-thaw and chemical reaction.", prevent=["Seal the faces and keep them drained", "Core and test the concrete every ten years"], repair=["Patch and seal cracks, apply protective facing"], rebuild=["Replace the weak concrete or add a new facing"]),
        "flood_capacity": dict(damage="Spillway and gates may not pass a design flood.", prevent=["Test every gate each year", "Remove silt and debris near the intake"], repair=["Refurbish the gates and hoists", "Add emergency power"], rebuild=["Widen the spillway or add a new gated outlet"]),
    },
    "vessel": {
        "hoop_strength": dict(damage="Stress in the shell is high for its remaining wall.", prevent=["Keep operating pressure below the re-rated level", "Check wall thickness on all courses"], repair=["Re-rate to a lower pressure", "Weld overlay on thin areas"], rebuild=["Replace the shell section or the vessel"]),
        "wall_loss": dict(damage="The wall is close to the minimum required thickness.", prevent=["Add inhibitor or lining", "Survey thickness every two years"], repair=["Weld overlay or a fitness-for-service re-rate"], rebuild=["Replace the shell or the whole vessel"]),
        "pressure_fatigue": dict(damage="Pressure cycles are using up fatigue life at nozzles and welds.", prevent=["Slow pressure ramps", "Inspect nozzle welds with surface crack tests"], repair=["Grind out cracks and re-weld, then add reinforcement"], rebuild=["Replace nozzles with reinforced forgings"]),
        "creep": dict(damage="High temperature is causing creep damage.", prevent=["Lower operating temperature", "Check for hot spots and insulation damage"], repair=["Replica metallography and local repair"], rebuild=["Replace creep-damaged sections with creep-resistant steel"]),
        "support": dict(damage="The support skirt is highly stressed.", prevent=["Keep the skirt coated and dry", "Check anchor bolts"], repair=["Add stiffeners or repair corroded skirt plate"], rebuild=["Replace the skirt"]),
        "relief": dict(damage="The relief valve is overdue for testing.", prevent=["Test on schedule", "Keep the inlet and outlet lines clear"], repair=["Bench test, repair and reset the valve"], rebuild=["Replace the relief valve and re-size it"]),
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
