import { useEffect, useRef } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { createOrgTypeIcon } from '../../utils/leafletSetup';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { formatDistance } from '../../utils/formatters';
import Button from '../common/Button';

function MapSync({ selectedOrg, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedOrg) return;
    map.flyTo([selectedOrg.lat, selectedOrg.lng], 13, { duration: 0.6 });
    const marker = markerRefs.current[selectedOrg.id];
    if (marker) {
      marker.openPopup();
    }
  }, [selectedOrg, map, markerRefs]);

  return null;
}

export default function SupplierMap({
  organizations = [],
  selectedOrg,
  onSelectOrg,
  onViewProfile,
}) {
  const markerRefs = useRef({});
  const center = selectedOrg
    ? [selectedOrg.lat, selectedOrg.lng]
    : organizations.length > 0
      ? [organizations[0].lat, organizations[0].lng]
      : [18.6298, 73.8475];

  return (
    <div className="h-[480px] lg:h-[620px] w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <MapContainer center={center} zoom={11} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapSync selectedOrg={selectedOrg} markerRefs={markerRefs} />

        {organizations.map((org) => (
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
                  {org.distanceKm != null && (
                    <span className="font-semibold">{formatDistance(org.distanceKm)}</span>
                  )}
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
