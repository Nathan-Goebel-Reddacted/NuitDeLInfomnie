import re

from app.strand.tools.dangers import format_pays, match_pays
from app.strand.tools.emergency import emergency_contacts
from app.strand.tools.knowledge_base import _format, _normalize, find_protocol

_PAYS_INTENT = {
    "risque",
    "risques",
    "danger",
    "dangers",
    "dangereux",
    "voyage",
    "voyager",
    "pays",
    "aller",
    "partir",
    "rendre",
    "securite",
    "sante",
}
_URGENCE_INTENT = {
    "numero",
    "numeros",
    "urgence",
    "urgences",
    "appeler",
    "secours",
    "samu",
    "pompiers",
    "police",
    "ambulance",
    "112",
    "15",
    "17",
    "18",
}


def route(prompt: str) -> str | None:
    proto = find_protocol(prompt)
    if proto is not None:
        return _format(proto)

    words = set(re.findall(r"[a-z0-9]+", _normalize(prompt)))
    if words & _PAYS_INTENT:
        code = match_pays(prompt)
        if code is not None:
            return format_pays(code)
    if words & _URGENCE_INTENT:
        return emergency_contacts()
    return None
