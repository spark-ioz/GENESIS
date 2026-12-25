from typing import Any

from pydantic import BaseModel, Field, field_validator


class SimulationRequest(BaseModel):
    """`parameters` is a free-form dict validated/clamped by the engine against its spec."""
    model_id: str = "underground-pipeline-demo"
    asset: str = "pipeline"
    parameters: dict[str, Any] = Field(default_factory=dict)
    horizons_days: list[int] = [2, 5, 10, 30]

    @field_validator("horizons_days")
    @classmethod
    def validate_horizons(cls, value):
        if not value or len(value) > 12 or any(x < 1 or x > 36500 for x in value):
            raise ValueError("Provide 1–12 horizons between 1 and 36500 days.")
        return sorted(set(value))

    @field_validator("parameters")
    @classmethod
    def validate_parameters(cls, value):
        for k, v in value.items():
            if k in ("material", "coating", "fuel"):
                if not isinstance(v, str):
                    raise ValueError(f"{k} must be a string")
            elif isinstance(v, bool) or not isinstance(v, (int, float)):
                raise ValueError(f"{k} must be a number")
        return value


class AIRequest(BaseModel):
    prompt: str = Field(min_length=2, max_length=4000)
    parameters: dict[str, Any] | None = None
    result: dict[str, Any] | None = None


class FixRequest(BaseModel):
    asset: str = "pipeline"
    parameters: dict[str, Any] = Field(default_factory=dict)
    fixes: list[str] = Field(default_factory=list, max_length=12)

    @field_validator("parameters")
    @classmethod
    def validate_parameters(cls, value):
        return SimulationRequest.validate_parameters.__func__(SimulationRequest, value)
