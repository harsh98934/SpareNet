import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { createOrgTypeIcon } from '../../utils/leafletSetup';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { formatDistance } from '../../utils/formatters';
import Button from '../common/Button';

function isValidCoords(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function MapSync({ selectedOrg, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedOrg || !isValidCoords(selectedOrg.lat, selectedOrg.lng)) return;
    map.flyTo([selectedOrg.lat, selectedOrg.lng], 13, { duration: 0.6 });
    const marker = markerRefs.current[selectedOrg.id];
    if (marker) {
      marker.openPopup();
    }
  }, [selectedOrg, map, markerRefs]);

  return null;
}

function MapBoundsSync({ organizations, currentUser, selectedOrg }) {
  const map = useMap();

  useEffect(() => {
    if (selectedOrg) return;

    const points = organizations.map((org) => [org.lat, org.lng]);
    if (currentUser && isValidCoords(currentUser.lat, currentUser.lng)) {
      points.push([currentUser.lat, currentUser.lng]);
    }

    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 11, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(points);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12, animate: true });
    }
  }, [organizations, currentUser, selectedOrg, map]);

  return null;
}

export default function SupplierMap({
  organizations = [],
  currentUser = null,
  selectedOrg,
  onSelectOrg,
  onViewProfile,
}) {
  const markerRefs = useRef({});
  const mappableOrgs = useMemo(
    () => organizations.filter((org) => isValidCoords(org.lat, org.lng)),
    [organizations]
  );
  const center =
    selectedOrg && isValidCoords(selectedOrg.lat, selectedOrg.lng)
      ? [selectedOrg.lat, selectedOrg.lng]
      : currentUser && isValidCoords(currentUser.lat, currentUser.lng)
        ? [currentUser.lat, currentUser.lng]
        : mappableOrgs.length > 0
          ? [mappableOrgs[0].lat, mappableOrgs[0].lng]
          : [20.5937, 78.9629];

  return (
    <div className="h-[480px] lg:h-[620px] w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <MapContainer center={center} zoom={11} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBoundsSync
          organizations={mappableOrgs}
          currentUser={currentUser}
          selectedOrg={selectedOrg}
        />
        <MapSync selectedOrg={selectedOrg} markerRefs={markerRefs} />

        {mappableOrgs.map((org) => (
          <Marker
            key={org.id}
            position={[org.lat, org.lng]}
            icon={createOrgTypeIcon(org.type)}
            ref={(el) => {
              if (el) markerRefs.current[org.id] = el;
            }}
            eventHandlers={{
              click: () => onSelectOrg(org),
            }}
          >
            <Popup>
              <div className="min-w-[200px] space-y-1.5">
                <p className="text-xs font-semibold uppercase text-navy-800">
                  {ORGANIZATION_TYPE_LABELS[org.type] || org.type}
                </p>
                <h4 className="text-sm font-bold text-slate-900">{org.name}</h4>
                <p className="text-xs text-slate-600">
                  {org.industrialArea}, {org.city}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-700 pt-1">
                  <span>{org.availablePartsCount} parts available</span>
                  <span className="font-semibold">
                    {org.distanceKm != null
                      ? formatDistance(org.distanceKm)
                      : 'Location unavailable'}
                  </span>
                </div>
                <div className="pt-2">
                  <Button size="sm" className="w-full" onClick={() => onViewProfile(org)}>
                    View Profile
                  </Button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
