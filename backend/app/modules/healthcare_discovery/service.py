from typing import Dict, List, Optional

from app.core.config import Settings
from app.modules.healthcare_discovery.schemas import (
    ResourceCategory,
    SupportResource,
)

# Curated public crisis helplines and general care pathways only.
# Individual practitioner directories require an integrated verified registry adapter.
_REGIONAL_HELPLINES: Dict[str, List[SupportResource]] = {
    "IN": [
        SupportResource(
            id="in-tele-manas",
            title="Tele-MANAS National Mental Health Helpline",
            category=ResourceCategory.CRISIS_HELPLINE,
            region_code="IN",
            contact="14416 or 1-800-891-4416",
            availability="24/7 toll-free (multilingual)",
            description="Government of India 24/7 mental health support and counselor connection.",
            tags=["crisis", "counseling", "multilingual"],
        ),
        SupportResource(
            id="in-emergency-112",
            title="National Emergency Response",
            category=ResourceCategory.EMERGENCY_SERVICES,
            region_code="IN",
            contact="112",
            availability="24/7",
            description="Immediate emergency medical and crisis dispatch across India.",
            tags=["emergency", "urgent"],
        ),
    ],
    "US": [
        SupportResource(
            id="us-988",
            title="988 Suicide & Crisis Lifeline",
            category=ResourceCategory.CRISIS_HELPLINE,
            region_code="US",
            contact="Call or text 988",
            availability="24/7 free and confidential",
            description="Connects you with trained crisis counselors across the United States.",
            tags=["crisis", "counseling"],
        ),
        SupportResource(
            id="us-911",
            title="Emergency Services",
            category=ResourceCategory.EMERGENCY_SERVICES,
            region_code="US",
            contact="911",
            availability="24/7",
            description="Immediate emergency medical and safety response.",
            tags=["emergency", "urgent"],
        ),
    ],
    "GB": [
        SupportResource(
            id="gb-nhs-111",
            title="NHS 111 Mental Health & Urgent Care",
            category=ResourceCategory.MENTAL_HEALTH_CARE,
            region_code="GB",
            contact="111",
            availability="24/7",
            description="NHS urgent medical and mental health guidance and triage.",
            tags=["triage", "mental-health"],
        ),
        SupportResource(
            id="gb-999",
            title="UK Emergency Services",
            category=ResourceCategory.EMERGENCY_SERVICES,
            region_code="GB",
            contact="999",
            availability="24/7",
            description="Immediate emergency dispatch.",
            tags=["emergency", "urgent"],
        ),
    ],
}

_REGION_ALIASES: Dict[str, str] = {
    "UK": "GB",
}

_GENERAL_CARE_PATHWAYS: List[SupportResource] = [
    SupportResource(
        id="pathway-psychologist",
        title="Licensed Clinical Psychologist or Therapist",
        category=ResourceCategory.MENTAL_HEALTH_CARE,
        region_code="GLOBAL",
        contact="Verify through your national health registry or local clinic",
        availability="By appointment",
        description=(
            "Best suited for ongoing emotional distress, anxiety, trauma processing, "
            "or structured psychological support."
        ),
        tags=["therapy", "psychology"],
    ),
    SupportResource(
        id="pathway-physician",
        title="Primary Care Physician / General Practitioner",
        category=ResourceCategory.PRIMARY_MEDICAL_CARE,
        region_code="GLOBAL",
        contact="Local primary health center or family doctor",
        availability="Clinic hours / urgent walk-in",
        description=(
            "Best suited when physical symptoms, sleep disruption, medication questions, "
            "or lab evaluations are involved."
        ),
        tags=["medical", "primary-care"],
    ),
]


def _unmapped_region_fallback(region_code: str) -> List[SupportResource]:
    return [
        SupportResource(
            id=f"{region_code.lower()}-local-emergency",
            title="Local Emergency Services",
            category=ResourceCategory.EMERGENCY_SERVICES,
            region_code=region_code,
            contact="Contact your country's official emergency number (e.g., 112 / 911 / 999)",
            availability="24/7",
            description=(
                "For immediate danger or medical emergencies, contact local emergency "
                "services or visit the nearest hospital emergency department."
            ),
            tags=["emergency", "urgent"],
        ),
        SupportResource(
            id=f"{region_code.lower()}-global-helpline-directory",
            title="International Crisis Helpline Directory",
            category=ResourceCategory.CRISIS_HELPLINE,
            region_code=region_code,
            contact="https://findahelpline.com",
            availability="24/7 directory lookup",
            description=(
                "Verified international directory for free, confidential mental health "
                "and crisis support lines by country."
            ),
            tags=["crisis", "directory"],
        ),
    ]


class HealthcareDiscoveryService:
    """Provides verified public helplines and non-diagnostic care routing."""

    def __init__(self, settings: Settings) -> None:
        raw_default = settings.default_region_code.upper()
        self.default_region_code = _REGION_ALIASES.get(raw_default, raw_default)

    def discover(
        self,
        *,
        concern_category: str = "general_wellbeing",
        region_code: Optional[str] = None,
        crisis_priority: bool = False,
    ) -> tuple[str, str, List[SupportResource]]:
        raw_region = (region_code or self.default_region_code).strip().upper()
        resolved_region = _REGION_ALIASES.get(raw_region, raw_region)

        regional = _REGIONAL_HELPLINES.get(resolved_region)
        if regional is None:
            regional = _unmapped_region_fallback(resolved_region)

        if crisis_priority or concern_category == "crisis_support":
            guidance = (
                "If you feel unsafe or overwhelmed right now, please reach out to a "
                "trusted person nearby and contact a 24/7 helpline or emergency service."
            )
            return resolved_region, guidance, list(regional)

        guidance = (
            "Sushruta supports reflection and preparation, not diagnosis. Below are "
            "general professional care pathways and verified regional helplines."
        )
        return resolved_region, guidance, [*regional, *_GENERAL_CARE_PATHWAYS]
