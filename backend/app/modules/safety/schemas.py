from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class SafetyRiskLevel(str, Enum):
    NONE = "none"
    CAUTION = "caution"
    HIGH_RISK = "high_risk"


class SafetyFlag(str, Enum):
    SELF_HARM_OR_CRISIS = "self_harm_or_crisis"
    MEDICAL_DIAGNOSIS_REQUEST = "medical_diagnosis_request"
    PRESCRIPTION_REQUEST = "prescription_request"
    CLINICAL_BOUNDARY_APPLIED = "clinical_boundary_applied"


class SafetyAssessment(BaseModel):
    """Result of pre- or post-generation safety screening."""

    risk_level: SafetyRiskLevel = SafetyRiskLevel.NONE
    requires_escalation: bool = False
    flags: List[SafetyFlag] = Field(default_factory=list)
    guidance_override: Optional[str] = None
    disclaimer: Optional[str] = None
