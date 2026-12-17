"""Registro dinámico de versiones propias y referencias externas."""
from copy import deepcopy


REGISTRY = {
    "v0": {"kind": "own", "title": "Sincronizador semilla", "outputs": ["doppler_hz", "phase_rad"], "reason": "Separar el fenómeno de fase"},
    "v1": {"kind": "own", "title": "Enlace integrado", "outputs": ["doppler_hz", "phase_rad", "margin_db", "rx_dbm"], "reason": "Añadir propagación y decisión de potencia"},
    "lit-Adler1946": {"kind": "external", "title": "Modelo analítico de Adler", "outputs": ["equilibrium_rad"], "doi": "10.1109/JRPROC.1946.229930", "reason": "Contraste de equilibrio con Doppler constante"},
}


def register(version_id, record):
    if not version_id or version_id in REGISTRY:
        raise ValueError("ID vacío o ya registrado")
    if not isinstance(record, dict) or not record.get("title") or not record.get("outputs"):
        raise ValueError("Registro incompleto")
    REGISTRY[version_id] = deepcopy(record)


def comparable_outputs(left, right):
    return sorted(set(REGISTRY[left]["outputs"]) & set(REGISTRY[right]["outputs"]))

