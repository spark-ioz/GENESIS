from . import engine as pipe
from .bridge import BRIDGE
from .core import Asset
from .dam import DAM
from .machine import ENGINE
from .tank import TANK
from .turbine import TURBINE
from .vessel import VESSEL

ASSETS: dict[str, Asset] = {"bridge": BRIDGE, "engine": ENGINE, "tank": TANK, "turbine": TURBINE, "dam": DAM, "vessel": VESSEL}
ORDER = ["pipeline", "bridge", "engine", "tank", "turbine", "dam", "vessel"]


def listing():
    return [dict(pipe.ASSET_META) | dict(blurb=pipe.ASSET_META["blurb"])] + [a.meta() for a in ASSETS.values()]


def spec(asset: str):
    if asset == "pipeline":
        p = pipe.spec_payload()
        selects = [dict(key="material", label="Material", options=p["materials"]), dict(key="coating", label="Coating", options=p["coatings"])]
        return dict(asset=pipe.ASSET_META, parameters=p["parameters"], selects=selects, defaults=p["defaults"])
    return ASSETS[asset].spec_payload()


def run(asset: str, params, horizons, years_max=15):
    if asset == "pipeline":
        return pipe.run(params, horizons, years_max)
    return ASSETS[asset].run(params, horizons, years_max)
