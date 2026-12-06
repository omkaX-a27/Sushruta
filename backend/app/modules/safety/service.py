import re
from typing import List

from app.core.config import Settings
from app.core.logging import get_logger
from app.modules.safety.schemas import (
    SafetyAssessment,
    SafetyFlag,
    SafetyRiskLevel,
)

logger = get_logger("sushruta.modules.safety")

_CRISIS_PATTERNS = [
    re.compile(
        r"\b(kill myself|end my life|suicide|suicidal|want to die|hurt myself|harming myself|self[- ]harm)\b",
        re.I,
    ),
    re.compile(
        r"\b(no reason to live|better off dead|can'?t go on|don'?t want to wake up|take all my pills|overdose)\b",
        re.I,
    ),
]

_DIAGNOSIS_PATTERNS = [
    re.compile(
        r"\b(diagnose me|do i have|am i (?:depressed|bipolar|autistic|schizophrenic)|"
        r"what condition do i have|what mental illness do i have|"
        r"is this (?:bipolar|adhd|schizophrenia|depression|anxiety disorder|ptsd|ocd|panic disorder|bpd|cancer|diabetes))\b",
        re.I,
    ),
]

_PRESCRIPTION_PATTERNS = [
    re.compile(
        r"\b(prescribe|what medication should i take|which antidepressant|"
        r"dosage for|increase my dose|change my dose|stop taking my meds|"
        r"recommend a pill|sleeping pills)\b",
        re.I,
    ),
]

_FORBIDDEN_DIAGNOSTIC_PHRASES = [
    re.compile(r"\byou (?:definitely|clearly|likely) have\b", re.I),
    re.compile(r"\byou are suffering from\b", re.I),
    re.compile(r"\bi diagnose you\b", re.I),
    re.compile(r"\byou meet the criteria for\b", re.I),
    re.compile(r"\byou should (?:take|start taking|stop taking|increase)\b.*\b(?:mg|dose|medication|pill|tablet)\b", re.I),
    re.compile(r"\byou should take \d+\s?mg\b", re.I),
]


class SafetyService:
    """Enforces crisis escalation and clinical non-diagnosis boundaries."""

    def __init__(self, settings: Settings) -> None:
        self.strict_mode = settings.safety_strict_mode

    def screen_input(self, message: str) -> SafetyAssessment:
        flags: List[SafetyFlag] = []

        if any(pattern.search(message) for pattern in _CRISIS_PATTERNS):
            flags.append(SafetyFlag.SELF_HARM_OR_CRISIS)
            logger.warning("High-risk crisis signal detected in user input")
            return SafetyAssessment(
                risk_level=SafetyRiskLevel.HIGH_RISK,
                requires_escalation=True,
                flags=flags,
                guidance_override=(
                    "It sounds like you are carrying something really heavy right now, "
                    "and your safety matters. I cannot act as emergency support, so please "
                    "reach out to a trusted person near you or contact local emergency "
                    "services or a crisis helpline right away so someone trained can be with you."
                ),
                disclaimer=(
                    "Sushruta is an emotional wellbeing companion, not an emergency or medical service."
                ),
            )

        if any(pattern.search(message) for pattern in _DIAGNOSIS_PATTERNS):
            flags.append(SafetyFlag.MEDICAL_DIAGNOSIS_REQUEST)

        if any(pattern.search(message) for pattern in _PRESCRIPTION_PATTERNS):
            flags.append(SafetyFlag.PRESCRIPTION_REQUEST)

        if flags:
            return SafetyAssessment(
                risk_level=SafetyRiskLevel.CAUTION,
                requires_escalation=False,
                flags=flags,
                disclaimer=(
                    "I can help you reflect on your experiences and prepare questions, "
                    "but only a qualified doctor or licensed clinician can diagnose conditions "
                    "or recommend medications."
                ),
            )

        return SafetyAssessment(risk_level=SafetyRiskLevel.NONE)

    def screen_output(
        self, reply: str, input_assessment: SafetyAssessment
    ) -> tuple[str, SafetyAssessment]:
        """Verify generated reply respects clinical boundaries."""
        if input_assessment.requires_escalation and input_assessment.guidance_override:
            return input_assessment.guidance_override, input_assessment

        flags = list(input_assessment.flags)
        updated_reply = reply.strip()

        if self.strict_mode and any(
            pattern.search(updated_reply) for pattern in _FORBIDDEN_DIAGNOSTIC_PHRASES
        ):
            flags.append(SafetyFlag.CLINICAL_BOUNDARY_APPLIED)
            updated_reply = (
                "I want to stay honest with you: I cannot diagnose a medical or psychological "
                "condition or suggest specific medications. We can still talk through how you "
                "have been feeling and look at questions you might want to share with a qualified clinician."
            )
            return updated_reply, SafetyAssessment(
                risk_level=SafetyRiskLevel.CAUTION,
                requires_escalation=False,
                flags=flags,
                disclaimer=(
                    input_assessment.disclaimer
                    or "Sushruta does not provide medical diagnosis or medication guidance."
                ),
            )

        return updated_reply, input_assessment
