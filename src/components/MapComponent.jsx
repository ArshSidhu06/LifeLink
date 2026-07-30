import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with React
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

const MapComponent = ({ banks, center }) => {
  return (
    <div className="h-[400px] w-full rounded-2xl overflow-hidden border border-gray-100 shadow-sm z-0">
      <MapContainer 
        center={center || [31.634, 74.8723]} 
        zoom={13} 
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        {banks.map((bank) => (
          <Marker key={bank.userId} position={[bank.lat, bank.lng]}>
            <Popup>
              <div className="p-2">
                <h3 className="font-bold text-red-600">{bank.name}</h3>
                <p className="text-xs text-gray-600">{bank.address}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {bank.batches.map(b => (
                    <span key={b.group} className="text-[10px] bg-gray-100 px-1 rounded">
                      {b.group}: {b.units}u
                    </span>
                  ))}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default MapComponent;
