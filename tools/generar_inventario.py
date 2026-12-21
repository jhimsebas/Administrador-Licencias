# -*- coding: utf-8 -*-
"""
Genera inventario-data.js a partir de la exportacion CSV de
BD_TICALicencia.dbo.vwLILicenciasRegistradas (SSMS: resultados -> Guardar como CSV).

Uso:
    python tools/generar_inventario.py [Dashboard/licencias.csv] [inventario-data.js]

El CSV puede venir con o sin cabecera. Si no tiene cabecera se asume el orden
de columnas de la consulta documentada en README.md. Las filas se consolidan
por inLicencia: una licencia con varios KeyUser queda en una sola ficha con
la lista de owners y areas.
"""
import csv
import io
import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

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

        def txt(col):
            for row in rows:
                v = clean(row.get(col))
                if v is not None:
                    return v
            return None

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


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    csv_path = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Dashboard" / "licencias.csv"
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "inventario-data.js"
    if not csv_path.is_absolute():
        csv_path = ROOT / csv_path
    if not out_path.is_absolute():
        out_path = ROOT / out_path
    if not csv_path.exists():
        raise SystemExit(f"No existe el CSV: {csv_path}")

    records = read_rows(csv_path)
    licencias = build(records)
    corte = corte_iso(records)

    out = {
        "meta": {
            "fuente": "BD_TICALicencia.dbo.vwLILicenciasRegistradas",
            "servidor": "MCPCLDDBP01\\CPRD01",
            "corte": corte,
            "registros": len(records),
            "licencias": len(licencias),
            "columnas": COLS[1:],
        },
        "licencias": licencias,
    }
    js = (
        f"/* Datos de inventario generados desde {csv_path.name} "
        f"(corte {corte.replace('T', ' ')}). No editar a mano. */\n"
        "window.INVENTARIO_LICENCIAS = "
        + json.dumps(out, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    out_path.write_text(js, encoding="utf-8", newline="\n")
    print(f"OK · {len(licencias)} licencias consolidadas de {len(records)} registros")
    print(f"Corte: {corte}")
    print(f"Generado: {out_path}")


if __name__ == "__main__":
    main()
