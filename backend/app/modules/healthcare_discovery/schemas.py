from enum import Enum
from typing import List
from pydantic import BaseModel, Field


class ResourceCategory(str, Enum):
    CRISIS_HELPLINE = "crisis_helpline"
    EMERGENCY_SERVICES = "emergency_services"
    MENTAL_HEALTH_CARE = "mental_health_care"
    PRIMARY_MEDICAL_CARE = "primary_medical_care"


class SupportResource(BaseModel):
    """Non-fabricated pathway or verified public support helpline."""

    id: str
    title: str
    category: ResourceCategory
    region_code: str
    contact: str
    availability: str
    description: str
    tags: List[str] = Field(default_factory=list)
