from typing import Any

from pydantic import BaseModel, Field, field_validator


class SimulationRequest(BaseModel):
    """`parameters` is a free-form dict validated/clamped by the engine against its spec."""
    model_id: str = "underground-pipeline-demo"
    asset: str = "pipeline"
    parameters: dict[str, Any] = Field(default_factory=dict)
    horizons_days: list[int] = [2, 5, 10, 30]
    save: bool = True   # previews (live tweaks, prefetch, design draft) send false so they do not fill the history

    @field_validator("horizons_days")
    @classmethod
    def validate_horizons(cls, value):
        if not value or len(value) > 12 or any(x < 1 or x > 36500 for x in value):
            raise ValueError("Provide 1–12 horizons between 1 and 36500 days.")
        return sorted(set(value))

    @field_validator("parameters")
    @classmethod
    def validate_parameters(cls, value):
        # numbers, or short strings for select inputs (the engine checks them against the asset spec)
        for k, v in value.items():
            if isinstance(v, bool) or not isinstance(v, (int, float, str)) or (isinstance(v, str) and len(v) > 64):
                raise ValueError(f"{k} must be a number or a short text option")
        return value


class AIRequest(BaseModel):
    prompt: str = Field(min_length=2, max_length=4000)
    parameters: dict[str, Any] | None = None
    result: dict[str, Any] | None = None
    choice: str = Field(default="auto", pattern="^(auto|fast|main|strong|rules)$")  # which model the user picked in the chat box
    history: list[dict[str, str]] = Field(default_factory=list, max_length=12)  # earlier turns of this chat, for follow-up questions


class FixRequest(BaseModel):
    asset: str = "pipeline"
    parameters: dict[str, Any] = Field(default_factory=dict)
    fixes: list[str] = Field(default_factory=list, max_length=12)

    @field_validator("parameters")
    @classmethod
    def validate_parameters(cls, value):
        return SimulationRequest.validate_parameters.__func__(SimulationRequest, value)


class MailAlert(BaseModel):
    to: str = Field(max_length=254)
    asset: str = Field(max_length=24)
    level: str = Field(default="critical", pattern="^(critical|warning|test)$")
    headline: str = Field(max_length=160)
    lines: list[str] = Field(default_factory=list, max_length=6)
    key: str = Field(default="", max_length=120)
    link: str = Field(default="", max_length=300)
