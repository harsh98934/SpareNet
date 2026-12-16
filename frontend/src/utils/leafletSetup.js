import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export function createOrgTypeIcon(type) {
  const colors = {
    FACTORY: '#0f2942',
    DEALER: '#ea580c',
    REPAIR_SHOP: '#16a34a',
  };
  const color = colors[type] || '#0f2942';
  const letter = type === 'FACTORY' ? 'F' : type === 'DEALER' ? 'D' : 'R';

  return L.divIcon({
    className: 'custom-org-marker',
    html: `<div style="background:${color};color:#fff;width:30px;height:30px;border-radius:9999px;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">${letter}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

export default L;
