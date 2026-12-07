#!/usr/bin/env python3
"""Build public Chile places and the housing catalog from the research CSVs.

The CSVs name the two profiles. This script maps those columns to the internal
ids and drops the names from every text field. It does not invent prices.
"""

from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(
    sys.argv[1]
    if len(sys.argv) > 1
    else "/cursor/stores/bot/planeta-insumos"
)

NAME_RE = re.compile(r"joshua|tifa", re.I)


def load(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    cleaned = []
    for row in rows:
        cleaned.append({key.lstrip("\ufeff"): (value or "").strip() for key, value in row.items()})
    return cleaned


def scrub(text: str) -> str:
    if not text:
        return ""
    replacements = [
        (
            'Joshua está en 5.º de 8 semestres: no cumple "graduation date jul/dic 2027". Se deja como referencia.',
            "El aviso pide egresar en julio o diciembre de 2027. Si esa fecha no coincide, no calza.",
        ),
        (
            "Precedente directo con una estudiante de la USFQ (la misma universidad de Joshua).",
            "La noticia cita una pasantía de una estudiante de la USFQ.",
        ),
        ("sin que Joshua/Tifa lo decidan", "sin que los perfiles lo decidan"),
        ("Joshua/Tifa", "los dos perfiles"),
        ("para Joshua", "para el perfil de desarrollo"),
        ("de Joshua", "del perfil de desarrollo"),
        ("con Joshua", "con el perfil de desarrollo"),
        ("Joshua", "el perfil de desarrollo"),
        ("para Tifa", "para el perfil veterinario"),
        ("de Tifa", "del perfil veterinario"),
        ("con Tifa", "con el perfil veterinario"),
        ("Tifa", "el perfil veterinario"),
    ]
    out = text
    for old, new in replacements:
        out = out.replace(old, new)
    out = re.sub(r"\s+", " ", out).strip()
    if NAME_RE.search(out):
        raise SystemExit(f"Quedó un nombre personal: {out[:240]}")
    return out


def num(value: str) -> float | None:
    if not value:
        return None
    try:
        return float(value.replace(",", "."))
    except ValueError:
        return None


def closed(estado: str) -> bool:
    text = estado.upper()
    return any(token in text for token in ("EXPIRAD", "CERRAD", "RETIRAD", "FINALIZAD", "PROBABLEMENTE CERRADA"))


def offer_label(category: str, estado: str) -> str:
    if category == "programa_practicas":
        return "Vencida" if closed(estado) else "Programa"
    if category in {"empresa_tech_sin_practica_publicada", "startup"}:
        return "Empresa sin práctica publicada"
    if category == "empresa_con_practicas_previas":
        return "Vencida" if closed(estado) else "Empresa sin práctica publicada"
    if category == "oferta_practica":
        return "Vencida" if closed(estado) else "Práctica abierta"
    if category == "empleo_junior":
        return "Vencida" if closed(estado) else "Empleo junior"
    if category == "evento":
        return "Evento"
    if closed(estado):
        return "Vencida"
    upper = estado.upper()
    if upper.startswith("ABIERTA") or upper.startswith("ABIERTO"):
        return "Práctica abierta"
    return {
        "hospital_universitario": "Hospital universitario",
        "universidad_movilidad": "Universidad",
        "zoologico": "Zoológico",
        "fauna_silvestre": "Fauna silvestre",
        "clinica_privada": "Clínica",
        "ong_fauna": "Organización de fauna",
        "sector_publico": "Sector público",
        "acuicultura": "Acuicultura",
        "industria": "Industria",
    }.get(category, "Lugar")


def place_type(category: str) -> str:
    if category in {"hospital_universitario", "clinica_privada"}:
        return "hospital"
    if category == "universidad_movilidad":
        return "universidad"
    if category in {"zoologico", "fauna_silvestre", "ong_fauna", "sector_publico", "acuicultura"}:
        return "centro"
    return "empresa"


def modalities(text: str) -> list[str]:
    folded = text.lower()
    found: list[str] = []
    if "presencial" in folded:
        found.append("presencial")
    if "híbrid" in folded or "hibrid" in folded:
        found.append("hibrido")
    if "remot" in folded:
        found.append("remoto")
    return found or ["presencial"]


def compensation(text: str) -> str:
    folded = text.lower()
    if "no remuner" in folded or "sin remuner" in folded or "ad honorem" in folded or "no pagad" in folded:
        return "no-pagada"
    if any(token in folded for token in ("usd", "clp", "remuner", "sueldo", "estipendio", "pagad", "$")):
        return "pagada"
    return "por-confirmar"


def fit_score(value: str) -> int:
    folded = value.lower()
    if "alto" in folded:
        return 3
    if "bajo" in folded:
        return 1
    return 2


def species(text: str) -> list[str]:
    folded = text.lower()
    found = []
    if "pequeño" in folded or "compañ" in folded:
        found.append("pequeños")
    if "equino" in folded or "caballo" in folded:
        found.append("equinos")
    if "fauna" in folded or "silvestre" in folded:
        found.append("fauna")
    return found


def build_place(row: dict[str, str], profile: str) -> dict:
    label = offer_label(row["categoria"], row["estado"])
    foreign = row["extranjeros_remoto"]
    foreign_flag = "No confirmado para extranjeros" if re.search(r"no confirmad", foreign, re.I) else ""
    approx = row["coords_aproximadas"]
    note_parts = [
        f"Tipo: {label}.",
        f"Estado: {scrub(row['estado'])}." if row["estado"] else "",
        "Coordenadas aproximadas." if approx else "",
        foreign_flag + "." if foreign_flag else "",
        scrub(row["notas"]),
        f"Fuente: {scrub(row['fuente'])}." if row["fuente"] else "",
    ]
    lat = num(row["lat"])
    lng = num(row["lng"])
    checked = row["fecha_verificacion"] or "2026-12-06"
    return {
        "id": f"cl-{row['id'].lower()}",
        "personId": profile,
        "name": scrub(row["nombre"]),
        "type": place_type(row["categoria"]),
        "category": label,
        "city": row["ciudad"],
        "zone": scrub(row["comuna_zona"]),
        "address": "" if row["direccion_o_referencia"].lower().startswith("no publicada") else scrub(row["direccion_o_referencia"]),
        "lat": lat,
        "lng": lng,
        "pinPrecision": None,
        "locationConfidence": "por-confirmar" if approx else "confirmada",
        "locationSource": scrub(approx),
        "website": row["url_secundaria"] or row["url"],
        "careerUrl": row["url"],
        "careerLabel": "Fuente",
        "stack": scrub(row["area_o_stack"])[:180],
        "foreignNote": foreign_flag,
        "fit": fit_score(row["encaje"]),
        "notes": " ".join(part for part in note_parts if part)[:900],
        "modalities": modalities(row["modalidad"]),
        "compensation": compensation(" ".join([row["modalidad"], row["descripcion"], row["notas"]])),
        "languages": ["Español"],
        "durationWeeksMin": None,
        "durationWeeksMax": None,
        "deadline": None,
        "status": "interesado",
        "requirements": scrub(row["descripcion"])[:400],
        "listedDistanceKm": None,
        "listedDistancePobladoKm": None,
        "programClosed": closed(row["estado"]) or label == "Vencida",
        "remotePossible": "remot" in row["extranjeros_remoto"].lower() or "remot" in row["modalidad"].lower(),
        "species": species(f"{row['area_o_stack']} {row['categoria']} {row['descripcion']}"),
        "universityHospital": row["categoria"] in {"hospital_universitario", "universidad_movilidad"},
        "supervisesVet": profile == "tifa" and row["categoria"] in {
            "hospital_universitario",
            "clinica_privada",
            "universidad_movilidad",
            "programa_practicas",
        },
        "sourceId": row["id"],
        "updatedAt": f"{checked}T12:00:00.000Z",
    }


def destination_for(city: str) -> str | None:
    key = city.lower()
    if any(name in key for name in ("medellín", "medellin", "envigado", "sabaneta")):
        return "medellin"
    if "bogot" in key:
        return "bogota"
    if "viña" in key or "vina" in key or "valpara" in key:
        return "valparaiso"
    if "concep" in key:
        return "concepcion"
    if "valdivia" in key:
        return "valdivia"
    if "santiago" in key or any(name in key for name in (
        "providencia", "ñuñoa", "nunoa", "las condes", "vitacura", "la reina", "macul",
        "independencia", "san miguel", "cisterna", "estación", "estacion",
    )):
        return "santiago"
    return None


def bad_reasons(row: dict[str, str]) -> list[str]:
    blob = " ".join([
        row.get("estado", ""),
        row.get("notas", ""),
        row.get("confianza", ""),
        row.get("nombre", ""),
    ]).lower()
    reasons = []
    if "pausad" in blob:
        reasons.append("Publicación pausada")
    if "sospech" in blob or "discrepante" in blob or "engañoso" in blob:
        reasons.append("Precio no confiable")
    if "sin disponibilidad" in blob:
        reasons.append("Sin disponibilidad el día de la consulta")
    if "desactualizado" in blob or "probablemente antiguo" in blob:
        reasons.append("Aviso posiblemente desactualizado")
    if row["categoria"].startswith("nota") or row["categoria"] == "referencia_campus":
        reasons.append("No es un arriendo")
    return reasons


def housing_row(row: dict[str, str], currency: str) -> dict:
    price = num(row["precio_clp_mediana"])
    if price is None:
        price = num(row["precio_clp_min"])
    if price is None:
        price = num(row["precio_clp_max"])
    usd = num(row.get("precio_usd_aprox", ""))
    person = {"tifa": "tifa", "joshua": "joshua"}.get(row["persona"].lower(), "ambos")
    kind = {
        "renta_mediana_comuna": "mediana",
        "renta_mediana_zona": "mediana",
        "depto_listado": "aviso",
        "residencia_estudiantil": "residencia",
        "pieza_listado": "pieza",
        "coliving_habitacion": "coliving",
        "coliving_amoblado": "coliving",
        "nota_airbnb": "nota",
        "nota_fx": "nota",
        "referencia_campus": "nota",
    }.get(row["categoria"], "aviso")
    reasons = bad_reasons(row)
    if price is None and not row["categoria"].startswith("nota") and row["categoria"] != "referencia_campus":
        reasons.append("Sin precio publicado")
    if num(row["lat"]) is None and row["categoria"] not in {"nota_airbnb", "nota_fx"}:
        reasons.append("Sin coordenadas")
    approx = "aprox" in row["coords_aproximadas"].lower() or "centroide" in row["coords_aproximadas"].lower()
    note = " ".join(
        part
        for part in [
            scrub(row["descripcion"]),
            scrub(row["notas"]),
            "Coordenadas aproximadas." if approx else "",
            f"Confianza: {scrub(row['confianza'])}." if row["confianza"] else "",
        ]
        if part
    )[:700]
    return {
        "id": f"inv-{row['id'].lower()}",
        "destinationId": destination_for(row["ciudad"]) or "",
        "personId": person,
        "title": scrub(row["nombre"]),
        "neighborhood": scrub(row["comuna_zona"] or row["ciudad"]),
        "kind": kind,
        "priceLocal": price,
        "priceMin": num(row["precio_clp_min"]),
        "priceMax": num(row["precio_clp_max"]),
        "currency": currency,
        "priceUsd": int(usd) if usd is not None else None,
        "url": row["url"],
        "lat": num(row["lat"]),
        "lng": num(row["lng"]),
        "furnished": scrub(row.get("amoblado", "")) or "no indicado",
        "checked": row["fecha_verificacion"] or "2026-12-06",
        "source": scrub(row["fuente"]),
        "approximate": approx,
        "warning": " · ".join(reasons),
        "excludeFromRank": bool(reasons) or price is None or num(row["lat"]) is None,
        "note": note,
    }


def main() -> None:
    companies = load(SOURCE / "chile" / "empresas_chile.csv")
    clinics = load(SOURCE / "chile" / "veterinaria_chile.csv")
    homes_cl = load(SOURCE / "chile" / "vivienda_chile.csv")
    homes_co = load(SOURCE / "colombia" / "vivienda_colombia.csv")
    places = [build_place(row, "joshua") for row in companies] + [build_place(row, "tifa") for row in clinics]
    homes = [housing_row(row, "CLP") for row in homes_cl] + [housing_row(row, "COP") for row in homes_co]
    public_bits = []
    for item in places:
        public_bits.extend(str(item[key]) for key in item if key != "personId")
    for item in homes:
        public_bits.extend(str(item[key]) for key in item if key != "personId")
    blob = "\n".join(public_bits)
    if NAME_RE.search(blob):
        raise SystemExit("El JSON público todavía contiene un nombre personal")
    out_places = ROOT / "data" / "chile" / "places.json"
    out_homes = ROOT / "data" / "housing" / "catalog.json"
    out_homes.parent.mkdir(parents=True, exist_ok=True)
    out_places.write_text(json.dumps(places, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    out_homes.write_text(json.dumps(homes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    from collections import Counter
    print("places", len(places), Counter(item["category"] for item in places))
    print("profiles", Counter(item["personId"] for item in places))
    print("cities", Counter(item["city"] for item in places))
    print("foreign", sum(1 for item in places if item["foreignNote"]))
    print("approx", sum(1 for item in places if "Coordenadas aproximadas" in item["notes"]))
    print("closed", sum(1 for item in places if item["programClosed"]))
    print("homes", len(homes), "ranked", sum(1 for item in homes if not item["excludeFromRank"]))
    print("home kinds", Counter(item["kind"] for item in homes))
    print("excluded", [item["id"] for item in homes if item["excludeFromRank"]])
    print("usd", sum(1 for item in homes if item["priceUsd"] is not None))


if __name__ == "__main__":
    main()
