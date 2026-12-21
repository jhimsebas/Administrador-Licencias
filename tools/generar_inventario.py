# -*- coding: utf-8 -*-
"""
Carga o reemplaza el inventario compartido en Firestore (boards/inventario)
a partir de una exportacion CSV de
BD_TICALicencia.dbo.vwLILicenciasRegistradas (SSMS: resultados -> Guardar como CSV).

La aplicacion ya no usa un archivo estatico: el inventario vive en Firestore
y el tablero actualiza alli los campos que se editan en las tarjetas. Este
script sirve solo para la carga inicial o para reemplazar el snapshot completo
desde una exportacion nueva de SQL.

Uso:
    python tools/generar_inventario.py [Dashboard/licencias.csv]
    python tools/generar_inventario.py [csv] --force
    python tools/generar_inventario.py [csv] --output inventario.json

Sin --output escribe en Firestore usando apiKey/projectId de sync-config.js.
Si el documento ya existe se niega a reemplazarlo salvo que se indique --force
(eso sobrescribe las ediciones de key user/area hechas desde el tablero).
El CSV puede venir con o sin cabecera. Las filas se consolidan por inLicencia:
una licencia con varios KeyUser queda en una sola ficha con la lista de owners.
"""
import csv
import io
import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOC_PATH = "boards/inventario"

COLS = [
    "fecha_consulta", "inLicencia", "vcNombreSoftware", "vcTipoDesarrollo",
    "vcEtapaLic", "vcCriticidad", "vcCodigoInv", "vcNombreFabrica", "PaisFab",
    "vcRazonSocial", "PaisProv", "dtFecha_activacion", "dtFechaVencimiento",
    "vcTipoLicencia", "vcTipoAdquisicion", "vcTipoAsignacionLicencia", "KeyUser",
    "kInDepartamento", "vcNombreDepartamento", "Estado_KeyUser", "kInPersonal",
    "dePrecioME", "dePrecioMN", "inCantidad_licencias", "inValor", "vcEstadoReq",
]


def clean(value):
    if value is None:
        return None
    text = str(value).strip()
    if text == "" or text.upper() == "NULL" or text == "-":
        return None
    return text


def number(value, default=None):
    v = clean(value)
    if v is None:
        return default
    try:
        return float(v.replace(",", ""))
    except ValueError:
        return default


def read_rows(path):
    raw = Path(path).read_bytes()
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise SystemExit("No se pudo leer el CSV (codificacion no reconocida).")

    rows = [r for r in csv.reader(io.StringIO(text)) if any(c.strip() for c in r)]
    if not rows:
        raise SystemExit("El CSV esta vacio.")

    header = [c.strip() for c in rows[0]]
    if header and header[0].lower() == "fecha_consulta":
        index = {name: header.index(name) for name in COLS if name in header}
        data = rows[1:]
    else:
        if len(rows[0]) != len(COLS):
            raise SystemExit(
                f"El CSV no tiene cabecera y se esperaban {len(COLS)} columnas; "
                f"la primera fila tiene {len(rows[0])}."
            )
        index = {name: i for i, name in enumerate(COLS)}
        data = rows

    records = []
    for i, row in enumerate(data, start=1):
        if len(row) != len(header) and index == {name: i for i, name in enumerate(COLS)}:
            raise SystemExit(f"Fila {i} con {len(row)} columnas; se esperaban {len(COLS)}.")
        item = {}
        for name in COLS:
            pos = index.get(name)
            item[name] = row[pos] if pos is not None and pos < len(row) else None
        records.append(item)
    return records


def parse_float(value):
    n = number(value)
    return round(n, 2) if n is not None else 0.0


def parse_int(value):
    n = number(value)
    return int(n) if n is not None and float(n).is_integer() else n


def build(records):
    groups = {}
    for rec in records:
        lid = clean(rec.get("inLicencia"))
        if lid is None:
            continue
        groups.setdefault(int(float(lid)), []).append(rec)

    licencias = []
    for lid in sorted(groups):
        rows = groups[lid]
        first = rows[0]

        owners = []
        seen = set()
        for row in rows:
            name = clean(row.get("KeyUser"))
            area = clean(row.get("vcNombreDepartamento"))
            if name is None and area is None:
                continue
            key = (name, area)
            if key in seen:
                continue
            seen.add(key)
            owners.append({"name": name, "area": area})

        qty = parse_int(first.get("inCantidad_licencias"))
        valor = parse_int(first.get("inValor"))
        licencias.append({
            "id": lid,
            "name": clean(first.get("vcNombreSoftware")) or "(Sin nombre)",
            "dev": clean(first.get("vcTipoDesarrollo")),
            "stage": clean(first.get("vcEtapaLic")),
            "req": clean(first.get("vcEstadoReq")),
            "crit": clean(first.get("vcCriticidad")),
            "inv": clean(first.get("vcCodigoInv")),
            "maker": clean(first.get("vcNombreFabrica")),
            "makerCountry": clean(first.get("PaisFab")),
            "vendor": clean(first.get("vcRazonSocial")),
            "vendorCountry": clean(first.get("PaisProv")),
            "activation": clean(first.get("dtFecha_activacion")),
            "expiry": clean(first.get("dtFechaVencimiento")),
            "type": clean(first.get("vcTipoLicencia")),
            "acq": clean(first.get("vcTipoAdquisicion")),
            "assign": clean(first.get("vcTipoAsignacionLicencia")),
            "owners": owners,
            "qty": qty,
            "priceME": parse_float(first.get("dePrecioME")),
            "priceMN": parse_float(first.get("dePrecioMN")),
            "value": valor,
            "records": len(rows),
        })
    return licencias


def corte_iso(records):
    raw = clean(records[0].get("fecha_consulta")) if records else None
    if not raw:
        return datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    raw = raw.replace("T", " ").split(".")[0]
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            return datetime.strptime(raw, fmt).strftime("%Y-%m-%dT%H:%M:%S")
        except ValueError:
            continue
    return raw.replace(" ", "T")


def to_firestore(value):
    if value is None:
        return {"nullValue": None}
    if isinstance(value, bool):
        return {"booleanValue": value}
    if isinstance(value, int):
        return {"integerValue": str(value)}
    if isinstance(value, float):
        return {"doubleValue": value}
    if isinstance(value, str):
        return {"stringValue": value}
    if isinstance(value, list):
        return {"arrayValue": {"values": [to_firestore(x) for x in value]}} if value else {"arrayValue": {}}
    if isinstance(value, dict):
        return {"mapValue": {"fields": {k: to_firestore(x) for k, x in value.items()}}}
    raise TypeError(type(value))


def read_config():
    path = ROOT / "sync-config.js"
    text = path.read_text(encoding="utf-8")
    blocks = re.findall(r"window\.LICENSE_SYNC_CONFIG\s*=\s*\{(.*?)\};", text, re.S)
    config_text = blocks[-1] if blocks else text
    api_key = re.search(r'apiKey\s*:\s*["\']([^"\']+)["\']', config_text)
    project = re.search(r'projectId\s*:\s*["\']([^"\']+)["\']', config_text)
    if not api_key or not project:
        raise SystemExit(f"No se encontro apiKey/projectId en {path}")
    return api_key.group(1), project.group(1)


def request_json(method, url, body=None):
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, method=method)
    if body is not None:
        req.add_header("Content-Type", "application/json; charset=utf-8")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return 404, None
        detail = exc.read().decode("utf-8", "replace")
        raise SystemExit(f"Firestore respondio HTTP {exc.code}: {detail[:1200]}")
    except urllib.error.URLError as exc:
        raise SystemExit(f"No se pudo conectar con Firestore: {exc}")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    args = sys.argv[1:]
    output = None
    force = False
    positional = []
    i = 0
    while i < len(args):
        arg = args[i]
        if arg == "--force":
            force = True
        elif arg == "--output":
            if i + 1 >= len(args):
                raise SystemExit("Falta la ruta despues de --output.")
            output = args[i + 1]
            i += 1
        elif arg in ("-h", "--help"):
            print(__doc__)
            return
        else:
            positional.append(arg)
        i += 1

    csv_path = Path(positional[0]) if positional else ROOT / "Dashboard" / "licencias.csv"
    if not csv_path.is_absolute():
        csv_path = ROOT / csv_path
    if not csv_path.exists():
        raise SystemExit(f"No existe el CSV: {csv_path}")

    records = read_rows(csv_path)
    licencias = build(records)
    corte = corte_iso(records)
    payload = {
        "meta": {
            "fuente": "BD_TICALicencia.dbo.vwLILicenciasRegistradas",
            "servidor": "MCPCLDDBP01\\CPRD01",
            "corte": corte,
            "registros": len(records),
            "licencias": len(licencias),
            "columnas": COLS[1:],
        },
        "licencias": licencias,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updatedBy": "importacion-csv",
    }

    if output:
        out_path = Path(output)
        if not out_path.is_absolute():
            out_path = ROOT / out_path
        out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
        print(f"OK · {len(licencias)} licencias consolidadas de {len(records)} registros")
        print(f"Corte: {corte}")
        print(f"Generado: {out_path}")
        return

    api_key, project = read_config()
    base = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents"
    status, _ = request_json("GET", f"{base}/{DOC_PATH}?key={api_key}")
    if status == 200 and not force:
        raise SystemExit(
            f"Ya existe {DOC_PATH} en Firestore. No se reemplazo para no borrar las "
            "ediciones hechas desde el tablero. Si de verdad quieres reemplazar el "
            "inventario completo por el CSV usa --force."
        )

    fields = {
        "meta": to_firestore(payload["meta"]),
        "licencias": to_firestore(licencias),
        "updatedAt": {"timestampValue": payload["updatedAt"]},
        "updatedBy": {"stringValue": payload["updatedBy"]},
    }
    status, doc = request_json("PATCH", f"{base}/{DOC_PATH}?key={api_key}", {"fields": fields})
    print(f"OK · {len(licencias)} licencias consolidadas de {len(records)} registros")
    print(f"Corte: {corte}")
    print(f"Firestore: {DOC_PATH} · HTTP {status} · updateTime={doc.get('updateTime')}")


if __name__ == "__main__":
    main()
