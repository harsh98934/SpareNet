import html
from urllib.parse import quote

from app.core.config import get_settings

_CATEGORY_PALETTE: dict[str, tuple[str, str]] = {
    "Bearings": ("#0f2942", "#38bdf8"),
    "Motors": ("#1e3a5f", "#f97316"),
    "Sensors": ("#0f2942", "#22c55e"),
    "Belts": ("#1e293b", "#eab308"),
    "Valves": ("#0f2942", "#fb7185"),
    "Electrical Components": ("#172554", "#facc15"),
    "Pumps": ("#0c4a6e", "#2dd4bf"),
    "Mechanical Components": ("#1e293b", "#94a3b8"),
    "Other": ("#334155", "#cbd5e1"),
}


def create_part_svg_data_uri(category: str, label: str) -> str:
    """Generate an inline SVG data URI placeholder matching the frontend mock style."""
    bg, accent = _CATEGORY_PALETTE.get(category, _CATEGORY_PALETTE["Other"])
    safe_label = html.escape(str(label or category)[:18])
    safe_category = html.escape(str(category or "Other"))
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280">'
        f'<rect width="400" height="280" fill="{bg}"/>'
        f'<circle cx="200" cy="122" r="54" fill="none" stroke="{accent}" stroke-width="8" stroke-dasharray="14 8"/>'
        f'<circle cx="200" cy="122" r="24" fill="{accent}" opacity="0.25"/>'
        f'<text x="200" y="225" text-anchor="middle" fill="#f8fafc" font-family="Arial, sans-serif" '
        f'font-size="18" font-weight="bold">{safe_label}</text>'
        f'<text x="200" y="248" text-anchor="middle" fill="#94a3b8" font-family="Arial, sans-serif" '
        f'font-size="13">{safe_category}</text>'
        f"</svg>"
    )
    return f"data:image/svg+xml;utf8,{quote(svg)}"


def resolve_part_image_url(image_url: str | None, *, category: str, name: str) -> str:
    """Return a browser-accessible imageUrl (SVG fallback when empty, absolute URL for /uploads/)."""
    cleaned = (image_url or "").strip()
    if not cleaned:
        return create_part_svg_data_uri(category, name)

    if cleaned.startswith("/uploads/"):
        base = get_settings().PUBLIC_BASE_URL.strip().rstrip("/")
        return f"{base}{cleaned}" if base else cleaned

    return cleaned
