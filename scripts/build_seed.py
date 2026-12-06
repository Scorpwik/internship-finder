#!/usr/bin/env python3
"""Build data/seed.json from the research CSV and the geocode cache.

Offline by default. Pass --geocode to ask ArcGIS for street addresses that
are not yet accepted in data/geocodes.json. Nothing is pinned unless a
geocoder returns a Colombian street match.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import re
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "data" / "empresas_medellin_bogota.csv"
GEO_PATH = ROOT / "data" / "geocodes.json"
SEED_PATH = ROOT / "data" / "seed.json"
TEMPLATE_PATH = ROOT / "data" / "opciones.csv"
STAMP = "2026-12-06T12:00:00.000Z"

OVERRIDES = {
    ("Medellín", "Globant (Medellín)"): {
        "direccion": "Centro Empresarial One Plaza, Cra. 43A #5A-113, El Poblado, Medellín",
        "fuente": "Directorios públicos (One Plaza, Cra. 43A #5A-113, 2021–2024). La vacante no publica la sede. Por confirmar.",
    },
    ("Bogotá", "Endava (Colombia)"): {
        "direccion": "Calle 96 #10-38, Bogotá",
        "fuente": "Domicilio en la política de tratamiento de datos de Endava Colombia (abril 2026). No confirma dónde se sientan los practicantes. Por confirmar.",
    },
    ("Bogotá", "Sonda"): {
        "direccion": "Avenida Carrera 45 No. 118-68, Bogotá",
        "fuente": "Directorio de partners (Aranda Software). Por confirmar en sonda.com.",
    },
}

EXTRAS = [
    {
        "ciudad": "Medellín",
        "n": "H1",
        "empresa": "Holcim ABS",
        "tipo": "Desarrollo / automatización (práctica)",
        "web": "https://www.holcim.com/",
        "direccion": "Ruta N, Torre HP, Cra. 52 #67A-15, Medellín",
        "zona": "Ruta N",
        "fuente_ubicacion": "Investigación 6-dic-2026: la vacante indica Ruta N / Torre HP. Fuente de terceros. Por confirmar.",
        "dist_km": "",
        "dist_ces_poblado_km": "",
        "enlace_empleo": "https://careers.holcimgroup.com/Holcim_abs/job/Medell%C3%ADn-PRACTICANTE-DESARROLLOAUTOMATIZACI%C3%93N-2027-1-Anti-050010/1376327757/",
        "tipo_enlace": "Vacante Practicante Desarrollo/Automatización 2027-1",
        "stack": "SPA, maquetado accesible, formularios, backend serverless",
        "remoto_extranjero": "[NO CONFIRMADO]",
        "encaje": "3",
        "notas": "La descripción calza con web (interfaces SPA, serverless). Publicada para 2027-1 y con cierre alrededor del 30-ene-2027, no para mayo–agosto. Apoyo de sostenimiento COP 1.900.000 según la vacante. Extranjero y práctica corta: por confirmar.",
        "compensation": "pagada",
    },
    {
        "ciudad": "Medellín",
        "n": "A1",
        "empresa": "Accenture (Medellín)",
        "tipo": "Consultora / Accenture Song (práctica)",
        "web": "https://www.accenture.com/co-es",
        "direccion": "Carrera 48 No. 19A-21, Rivana 2, El Poblado, Medellín",
        "zona": "El Poblado",
        "fuente_ubicacion": "Página oficial de ubicaciones de Accenture (Rivana 2). Que el programa Song opere en este piso está por confirmar.",
        "dist_km": "",
        "dist_ces_poblado_km": "",
        "enlace_empleo": "https://www.accenture.com/co-es/careers/life-at-accenture/internships-students",
        "tipo_enlace": "Página de prácticas para estudiantes",
        "stack": "",
        "remoto_extranjero": "[NO CONFIRMADO]",
        "encaje": "3",
        "notas": "Accenture Song ha listado Diseño Interactivo entre los perfiles elegibles. Híbrido, Medellín o Bogotá. Convenio USFQ y estudiante extranjero: por confirmar. Fuente: investigación 6-dic-2026.",
        "compensation": "por-confirmar",
    },
    {
        "ciudad": "Bogotá",
        "n": "A2",
        "empresa": "Accenture (Bogotá)",
        "tipo": "Consultora / Accenture Song (práctica)",
        "web": "https://www.accenture.com/co-es",
        "direccion": "Carrera 7 #71-52, Tower A, Bogotá",
        "zona": "Chapinero",
        "fuente_ubicacion": "Página oficial de ubicaciones de Accenture. Que el programa Song opere en esta torre está por confirmar.",
        "dist_km": "",
        "dist_ces_poblado_km": "",
        "enlace_empleo": "https://www.accenture.com/co-es/careers/life-at-accenture/internships-students",
        "tipo_enlace": "Página de prácticas para estudiantes",
        "stack": "",
        "remoto_extranjero": "[NO CONFIRMADO]",
        "encaje": "3",
        "notas": "Misma convocatoria que la oficina de Medellín. La dirección es la oficina oficial de Accenture en Bogotá. Fuente: investigación 6-dic-2026.",
        "compensation": "por-confirmar",
    },
]


def slug(value: str) -> str:
    text = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return text[:48] or "lugar"


def num(value: str | None) -> float | None:
    if value is None:
        return None
    raw = str(value).strip().replace(",", ".")
    if not raw:
        return None
    try:
        return float(raw)
    except ValueError:
        return None


def official(source: str) -> str:
    folded = source.lower()
    if "sitio oficial" in folded or "página oficial" in folded or "pagina oficial" in folded:
        return "confirmada"
    return "por-confirmar"


def remote_city(city: str) -> bool:
    return bool(re.search(r"remoto|nearshore|sin oficina", city, re.I))


def arcgis(query: str) -> list[dict]:
    url = "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?" + urllib.parse.urlencode(
        {
            "f": "json",
            "singleLine": query,
            "countryCode": "COL",
            "maxLocations": "1",
            "outFields": "Score,Addr_type,Match_addr",
        }
    )
    req = urllib.request.Request(url, headers={"User-Agent": "PlanetaPasantias/1.0 (educational seed)"})
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.loads(res.read().decode())
    return data.get("candidates") or []


def maybe_geocode(records: list[dict], rows: list[dict], online: bool) -> None:
    by_name = {r["empresa"]: r for r in records}
    if not online:
        return
    pending = []
    for row in rows:
        key = (row["ciudad"].strip(), row["empresa"].strip())
        address = OVERRIDES[key]["direccion"] if key in OVERRIDES else row["direccion"]
        current = by_name.get(row["empresa"])
        if current and current.get("status") == "ok":
            continue
        if not re.search(r"#\s*\d|No\.\s*\d", address, re.I):
            continue
        if re.search(r"n/d|no confirmado|sin oficina", address, re.I):
            continue
        pending.append((row, address))
    for row, address in pending:
        city = row["ciudad"].split("/")[0].strip()
        query = f"{address}, {city}, Colombia"
        time.sleep(0.2)
        try:
            cands = arcgis(query)
        except Exception as exc:  # noqa: BLE001
            print("geocode error", row["empresa"], exc)
            continue
        if not cands:
            print("geocode empty", row["empresa"])
            continue
        cand = cands[0]
        lat = cand["location"]["y"]
        lng = cand["location"]["x"]
        score = float(cand.get("score") or 0)
        match = cand.get("address") or ""
        ok = score >= 90 and -5 <= lat <= 13 and -80 <= lng <= -66 and "Colombia" in match or "Bogot" in match or "Medell" in match or "Envigado" in match
        # The boolean above is wrong due to precedence. Recompute explicitly.
        in_colombia = -5 <= lat <= 13 and -80 <= lng <= -66
        in_city = any(token in match for token in ("Bogot", "Medell", "Envigado", "Antioquia", "Cundinamarca"))
        ok = score >= 90 and in_colombia and in_city
        record = {
            "ciudad": row["ciudad"],
            "n": row["n"],
            "empresa": row["empresa"],
            "geocode": True,
            "direccion_usada": address,
            "override": (row["ciudad"].strip(), row["empresa"].strip()) in OVERRIDES,
            "status": "ok" if ok else "rechazado",
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "score": score,
            "match": match,
            "addr_type": (cand.get("attributes") or {}).get("Addr_type"),
            "precision": "calle",
        }
        if row["empresa"] in by_name:
            by_name[row["empresa"]].update(record)
        else:
            records.append(record)
            by_name[row["empresa"]] = record
        print(("OK" if ok else "REJ"), row["empresa"], score, match[:80])
    GEO_PATH.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")


def place_from_row(row: dict, geo: dict | None) -> dict:
    city = row["ciudad"].strip()
    name = row["empresa"].strip()
    key = (city, name)
    if key in OVERRIDES:
        address = OVERRIDES[key]["direccion"]
        source = OVERRIDES[key]["fuente"]
        confidence = "por-confirmar"
    else:
        address = (row.get("direccion") or "").strip()
        source = (row.get("fuente_ubicacion") or "").strip()
        confidence = official(source)
    lat = lng = None
    precision = None
    if geo and geo.get("status") == "ok" and geo.get("lat") is not None:
        lat = float(geo["lat"])
        lng = float(geo["lng"])
        precision = "calle"
        matched = geo.get("match") or ""
        source = f"{source} Geocodificador ArcGIS (calle, no edificio): {matched}.".strip()
    foreign = (row.get("remoto_extranjero") or "").strip()
    notes = (row.get("notas") or "").strip()
    career_label = (row.get("tipo_enlace") or "").strip()
    blob = f"{notes} {career_label}".lower()
    modalities = ["remoto"] if remote_city(city) or "sin oficina" in address.lower() else ["presencial"]
    return {
        "id": f"joshua-{slug(city)}-{slug(str(row.get('n') or ''))}-{slug(name)}",
        "personId": "joshua",
        "name": name,
        "type": "empresa",
        "category": (row.get("tipo") or "").strip(),
        "city": "Remoto" if remote_city(city) else city,
        "zone": (row.get("zona") or "").strip(),
        "address": address,
        "lat": lat,
        "lng": lng,
        "pinPrecision": precision,
        "locationConfidence": confidence if lat is not None or not remote_city(city) else "por-confirmar",
        "locationSource": source,
        "website": (row.get("web") or "").strip(),
        "careerUrl": (row.get("enlace_empleo") or "").strip(),
        "careerLabel": career_label,
        "stack": (row.get("stack") or "").strip(),
        "foreignNote": foreign,
        "fit": int(float(row["encaje"])) if str(row.get("encaje") or "").strip() else 1,
        "notes": notes,
        "modalities": modalities,
        "compensation": row.get("compensation") or "por-confirmar",
        "languages": ["Español"],
        "durationWeeksMin": None,
        "durationWeeksMax": None,
        "deadline": "2027-01-30" if name == "Holcim ABS" else None,
        "status": "interesado",
        "requirements": " ".join(part for part in [(row.get("tipo") or "").strip(), foreign] if part),
        "listedDistanceKm": num(row.get("dist_km")),
        "listedDistancePobladoKm": num(row.get("dist_ces_poblado_km")),
        "programClosed": "cerrad" in blob,
        "remotePossible": "posible remoto" in foreign.lower(),
        "species": [],
        "universityHospital": False,
        "supervisesVet": False,
        "sourceId": f"{city}-{row.get('n')}",
        "updatedAt": STAMP,
    }


def people() -> list[dict]:
    return [
        {
            "id": "joshua",
            "name": "Joshua",
            "color": "#5ce1ff",
            "headline": "Diseño de Medios Interactivos · USFQ",
            "university": "Universidad San Francisco de Quito (USFQ)",
            "baseCity": "Quito, Ecuador",
            "field": "Desarrollo web y de aplicaciones",
            "skills": ["Next.js", "TypeScript", "Tailwind", "shadcn/ui", "Supabase", "Vercel", "PWA"],
            "excludes": ["Diseño gráfico"],
            "placementType": "Pasantía PASEM (PAS 4000)",
            "durationWeeks": 16,
            "allowSplit": False,
            "splitWeeks": None,
            "startDate": "2027-05-01",
            "endDate": "2027-08-31",
            "cities": ["Medellín", "Bogotá"],
            "modalities": ["presencial", "hibrido", "remoto"],
            "compensation": "cualquiera",
            "languages": ["Español", "Inglés"],
            "maxDistanceKm": 40,
            "species": [],
            "wantsUniversityHospital": False,
            "notes": "Estudiante ecuatoriano en la USFQ, Quito. Busca práctica de desarrollo web y apps (no diseño gráfico) entre mayo y agosto de 2027. Una práctica de 8 a 10 semanas, o de unas 240 horas, está por confirmar con PASEM. En Colombia casi todas las vacantes piden aval de la universidad; que acepten a un estudiante de una universidad extranjera también está por confirmar.",
            "updatedAt": STAMP,
        },
        {
            "id": "tifa",
            "name": "Tifa",
            "color": "#ff9a6e",
            "headline": "Medicina veterinaria",
            "university": "Por confirmar",
            "baseCity": "Por confirmar",
            "field": "Medicina veterinaria",
            "skills": ["Clínica de pequeños animales", "Equinos", "Fauna silvestre"],
            "excludes": [],
            "placementType": "Práctica profesional bajo un veterinario",
            "durationWeeks": 8,
            "allowSplit": True,
            "splitWeeks": 4,
            "startDate": None,
            "endDate": None,
            "cities": ["Medellín", "Bogotá"],
            "modalities": ["presencial"],
            "compensation": "cualquiera",
            "languages": ["Español"],
            "maxDistanceKm": 40,
            "species": ["pequeños", "equinos", "fauna"],
            "wantsUniversityHospital": True,
            "notes": "Necesita 8 semanas de práctica, o dos pasantías de 4, supervisada por un veterinario. Prefiere un hospital veterinario universitario: pequeños animales, equinos o fauna. Hoy sus referencias confirmadas son el CVZ de la Universidad CES, en Envigado, y la clínica de la Universidad Nacional en Bogotá. Las fechas exactas de su universidad están por definir.",
            "updatedAt": STAMP,
        },
    ]


def tifa_places() -> list[dict]:
    return [
        {
            "id": "tifa-cvz-ces",
            "personId": "tifa",
            "name": "CVZ · Centro de Veterinaria y Zootecnia CES",
            "type": "hospital",
            "category": "Hospital veterinario universitario",
            "city": "Medellín",
            "zone": "Envigado, Loma El Escobero",
            "address": "Calle 36D Sur km 4, Loma El Escobero, Envigado, Antioquia",
            "lat": 6.14496,
            "lng": -75.56156,
            "pinPrecision": "punto",
            "locationConfidence": "confirmada",
            "locationSource": "Coordenada confirmada (6.14496, -75.56156). Dirección oficial del CVZ: Calle 36D Sur km 4, Loma El Escobero, Envigado.",
            "website": "https://www.ces.edu.co/centro-ces/centro-de-veterinaria-y-zootecnia/",
            "careerUrl": "https://cvzces.com.co/sedes/sede-el-escobero/",
            "careerLabel": "Sede El Escobero",
            "stack": "",
            "foreignNote": "",
            "fit": 3,
            "notes": "Clínica de la Universidad CES. Referencia confirmada para Tifa en Medellín. Pequeños animales: es una clínica de alta complejidad. Equinos y fauna silvestre: por confirmar en el cupo de práctica. No está en la sede de El Poblado.",
            "modalities": ["presencial"],
            "compensation": "por-confirmar",
            "languages": ["Español"],
            "durationWeeksMin": 4,
            "durationWeeksMax": 8,
            "deadline": None,
            "status": "interesado",
            "requirements": "Práctica bajo veterinario en hospital universitario. Cupos, especies y fechas: por confirmar con la Universidad CES.",
            "listedDistanceKm": None,
            "listedDistancePobladoKm": None,
            "programClosed": False,
            "remotePossible": False,
            "species": ["pequeños"],
            "universityHospital": True,
            "supervisesVet": True,
            "sourceId": "tifa-cvz",
            "updatedAt": STAMP,
        },
        {
            "id": "tifa-unal-bogota",
            "personId": "tifa",
            "name": "Clínica veterinaria Universidad Nacional",
            "type": "hospital",
            "category": "Hospital veterinario universitario",
            "city": "Bogotá",
            "zone": "Ciudad Universitaria, Teusaquillo",
            "address": "Carrera 45 #26-85, Edificio 481, Bogotá D.C.",
            "lat": 4.6387,
            "lng": -74.0852,
            "pinPrecision": "punto",
            "locationConfidence": "confirmada",
            "locationSource": "Coordenada confirmada (4.6387, -74.0852). La Clínica para pequeños animales publica la Carrera 45 #26-85, Edificio 481.",
            "website": "https://medicinaveterinariaydezootecnia.bogota.unal.edu.co/",
            "careerUrl": "https://medicinaveterinariaydezootecnia.bogota.unal.edu.co/index.php/clinicas-facultad-de-medicina-veterinaria-y-zootecnia/cl%C3%ADnica-para-peque%C3%B1os-animales.html",
            "careerLabel": "Clínica para pequeños animales",
            "stack": "",
            "foreignNote": "",
            "fit": 3,
            "notes": "Facultad de Medicina Veterinaria y de Zootecnia, sede Bogotá. La clínica de pequeños animales está confirmada en este campus. Equinos y fauna: por confirmar si el cupo de práctica los incluye.",
            "modalities": ["presencial"],
            "compensation": "por-confirmar",
            "languages": ["Español"],
            "durationWeeksMin": 4,
            "durationWeeksMax": 8,
            "deadline": None,
            "status": "interesado",
            "requirements": "Práctica bajo veterinario en la clínica de la facultad. Cupo para externos: por confirmar.",
            "listedDistanceKm": None,
            "listedDistancePobladoKm": None,
            "programClosed": False,
            "remotePossible": False,
            "species": ["pequeños"],
            "universityHospital": True,
            "supervisesVet": True,
            "sourceId": "tifa-unal",
            "updatedAt": STAMP,
        },
    ]


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * radius * math.asin(min(1, math.sqrt(a)))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--geocode", action="store_true")
    args = parser.parse_args()
    rows = list(csv.DictReader(CSV_PATH.open(encoding="utf-8-sig")))
    records = json.loads(GEO_PATH.read_text()) if GEO_PATH.exists() else []
    maybe_geocode(records, rows + EXTRAS, args.geocode)
    geos = {r["empresa"]: r for r in records}
    places = [place_from_row(row, geos.get(row["empresa"].strip())) for row in rows]
    places.extend(place_from_row(row, geos.get(row["empresa"].strip())) for row in EXTRAS)
    places.extend(tifa_places())
    # Remote rows have no office: don't pretend the city centroid is an address.
    for place in places:
        if place["personId"] == "joshua" and place["city"] == "Remoto":
            place["lat"] = None
            place["lng"] = None
            place["pinPrecision"] = None
            place["locationConfidence"] = "por-confirmar"
    seed = {
        "version": 1,
        "passcodeHash": None,
        "people": people(),
        "places": places,
        "updatedAt": STAMP,
    }
    SEED_PATH.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n")
    TEMPLATE_PATH.write_text(
        "persona,nombre,tipo,ciudad,direccion,lat,lng,web,enlace_empleo,etiqueta_empleo,modalidad,pago,idiomas,duracion_semanas_min,duracion_semanas_max,fecha_limite,estado,encaje,stack,requisitos,notas,confianza_ubicacion,especie,hospital_universitario\n",
        encoding="utf-8",
    )
    pinned = [p for p in places if p["lat"] is not None]
    print(f"places {len(places)} pinned {len(pinned)} sin {len(places) - len(pinned)}")
    clinics = {p["id"]: p for p in places if p["personId"] == "tifa"}
    ranked = []
    for place in pinned:
        if place["personId"] != "joshua":
            continue
        clinic = clinics["tifa-cvz-ces" if place["city"] == "Medellín" else "tifa-unal-bogota"] if place["city"] in ("Medellín", "Bogotá") else None
        if not clinic:
            continue
        km = haversine(place["lat"], place["lng"], clinic["lat"], clinic["lng"])
        ranked.append((km, place["name"], place["city"], clinic["name"]))
    ranked.sort()
    print("closest:")
    for row in ranked[:8]:
        print(f"  {row[0]:6.1f} km  {row[1]} ({row[2]}) → {row[3]}")


if __name__ == "__main__":
    main()
