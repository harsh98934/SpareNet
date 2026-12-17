import csv
import io
import re
from typing import Any

from openpyxl import load_workbook

from app.utils.enums import PART_CATEGORIES, PartVisibility

MAX_BULK_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_BULK_EXTENSIONS = {"csv", "xlsx"}


def _normalize_header(header: Any) -> str:
    return re.sub(r"[\s_-]+", "", str(header or "").strip().lower())


def _map_row(headers: list[Any], values: list[Any]) -> dict[str, Any]:
    obj: dict[str, Any] = {}
    for idx, h in enumerate(headers):
        key = _normalize_header(h)
        raw_val = values[idx] if idx < len(values) else ""
        val_str = "" if raw_val is None else str(raw_val).strip()

        if key in {"name", "partname"}:
            obj["name"] = val_str
        elif key in {"partnumber", "partno", "sku"}:
            obj["part_number"] = val_str
        elif key == "category":
            obj["category"] = val_str
        elif key in {"brand", "manufacturer"}:
            obj["brand"] = val_str
        elif key == "model":
            obj["model"] = val_str
        elif key in {"specifications", "specs"}:
            obj["specifications"] = val_str
        elif key in {"quantity", "qty", "stock"}:
            obj["quantity"] = raw_val
        elif key in {"price", "unitprice"}:
            obj["price"] = raw_val
        elif key in {"description", "desc"}:
            obj["description"] = val_str
        elif key == "visibility":
            obj["visibility"] = val_str.upper()
    return obj


def _validate_row(row: dict[str, Any]) -> tuple[dict[str, Any] | None, bool]:
    name = str(row.get("name") or "").strip()
    part_number = str(row.get("part_number") or "").strip()
    category = str(row.get("category") or "").strip()
    brand = str(row.get("brand") or "").strip()

    if not name or not part_number or not brand or category not in PART_CATEGORIES:
        return None, False

    raw_qty = row.get("quantity")
    try:
        if raw_qty is None or str(raw_qty).strip() == "":
            return None, False
        qty_float = float(raw_qty)
        if qty_float < 0 or not qty_float.is_integer():
            return None, False
        quantity = int(qty_float)
    except (TypeError, ValueError):
        return None, False

    raw_price = row.get("price")
    try:
        if raw_price is None or str(raw_price).strip() == "":
            return None, False
        price = float(raw_price)
        if price < 0:
            return None, False
    except (TypeError, ValueError):
        return None, False

    visibility = str(row.get("visibility") or PartVisibility.PUBLIC.value).strip().upper()
    if visibility not in {v.value for v in PartVisibility}:
        return None, False

    return {
        "name": name,
        "part_number": part_number,
        "category": category,
        "brand": brand,
        "model": str(row.get("model") or "").strip(),
        "specifications": str(row.get("specifications") or "").strip(),
        "quantity": quantity,
        "price": price,
        "visibility": visibility,
        "description": str(row.get("description") or "").strip() or f"{name} ({brand})",
    }, True


def parse_inventory_bytes(filename: str, content: bytes) -> tuple[list[dict[str, Any]], int]:
    """
    Parse a .csv or .xlsx byte payload into (valid_rows, failed_count).
    Raises ValueError for invalid format or empty file.
    """
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_BULK_EXTENSIONS:
        raise ValueError("Unsupported file type. Please upload a .csv or .xlsx file.")
    if len(content) > MAX_BULK_FILE_BYTES:
        raise ValueError("File size exceeds the 5 MB limit.")

    raw_mapped: list[dict[str, Any]] = []

    if ext == "csv":
        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = content.decode("latin-1")
        reader = csv.reader(io.StringIO(text))
        rows = [r for r in reader if any(str(cell).strip() for cell in r)]
        if len(rows) < 2:
            raise ValueError("The CSV file must contain a header row and at least one data row.")
        headers = rows[0]
        raw_mapped = [_map_row(headers, r) for r in rows[1:]]
    else:
        try:
            wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        except Exception as exc:
            raise ValueError("Could not read Excel file.") from exc
        ws = wb.active
        all_rows = [list(r) for r in ws.iter_rows(values_only=True)]
        non_empty = [r for r in all_rows if any(cell is not None and str(cell).strip() != "" for cell in r)]
        if len(non_empty) < 2:
            raise ValueError("The Excel file must contain a header row and at least one data row.")
        headers = non_empty[0]
        raw_mapped = [_map_row(headers, r) for r in non_empty[1:]]

    valid_rows: list[dict[str, Any]] = []
    failed_count = 0
    for row in raw_mapped:
        cleaned, ok = _validate_row(row)
        if ok and cleaned is not None:
            valid_rows.append(cleaned)
        else:
            failed_count += 1

    return valid_rows, failed_count
