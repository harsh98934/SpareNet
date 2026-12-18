import math


EARTH_RADIUS_KM = 6371.0


def is_valid_coordinate_pair(lat: float | None, lng: float | None) -> bool:
    """Return True if lat/lng are finite, within geographic bounds, and not (0, 0)."""
    if lat is None or lng is None:
        return False
    try:
        lat_f = float(lat)
        lng_f = float(lng)
    except (TypeError, ValueError):
        return False
    if not (math.isfinite(lat_f) and math.isfinite(lng_f)):
        return False
    if not (-90.0 <= lat_f <= 90.0 and -180.0 <= lng_f <= 180.0):
        return False
    if lat_f == 0.0 and lng_f == 0.0:
        return False
    return True


def calculate_distance_km(
    lat1: float | None,
    lng1: float | None,
    lat2: float | None,
    lng2: float | None,
) -> float | None:
    """Calculate Haversine distance in kilometers between two coordinates, rounded to 1 decimal."""
    if not is_valid_coordinate_pair(lat1, lng1) or not is_valid_coordinate_pair(lat2, lng2):
        return None

    lat1_f = float(lat1)
    lng1_f = float(lng1)
    lat2_f = float(lat2)
    lng2_f = float(lng2)

    d_lat = math.radians(lat2_f - lat1_f)
    d_lng = math.radians(lng2_f - lng1_f)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1_f))
        * math.cos(math.radians(lat2_f))
        * math.sin(d_lng / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(EARTH_RADIUS_KM * c, 1)
