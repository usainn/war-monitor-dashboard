import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Plane, Radio } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';

const mapStyles = {
    height: '100%',
    width: '100%',
    backgroundColor: '#000',
};

const israelZone = [
    [33.5, 34.0], [33.5, 36.5], [29.0, 36.5], [29.0, 34.0]
];

const createPlaneIcon = (flight) => {
    // Askeri kodlar kontrolü
    const isSpecial = flight.isMilitary ||
        (flight.callsign && (
            flight.callsign.startsWith('RCH') ||
            flight.callsign.startsWith('IAM') ||
            flight.callsign.startsWith('IAF')
        ));

    const iconColor = isSpecial ? '#FF3131' : '#39FF14';

    const markup = renderToStaticMarkup(
        <div style={{ transform: `rotate(${flight.heading - 45}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Plane
                style={{ color: iconColor, filter: `drop-shadow(0 0 5px ${iconColor})` }}
                size={22}
                fill={iconColor}
                fillOpacity={0.2}
            />
            {isSpecial && (
                <div style={{ position: 'absolute', top: '-4px', right: '-4px' }} className="animate-pulse">
                    <Radio size={10} color="#FF3131" />
                </div>
            )}
        </div>
    );

    return L.divIcon({
        html: markup,
        className: 'plane-icon-container',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });
};

const AlertTrigger = ({ alert }) => {
    const map = useMap();
    useEffect(() => {
        if (alert && alert.lat && alert.lng) {
            map.flyTo([alert.lat, alert.lng], 10, {
                animate: true,
                duration: 2
            });
        }
    }, [alert, map]);
    return null;
};

const MapPanel = ({ flights, alert }) => {
    useEffect(() => {
        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
        }, 500);
    }, []);

    return (
        <div className="glass-panel overflow-hidden h-full rounded-xl w-full border border-neon-green/20">
            <MapContainer
                center={[28.0, 48.0]}
                zoom={5}
                style={mapStyles}
                zoomControl={false}
            >
                <TileLayer
                    attribution='&copy; CARTO'
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />

                <Polygon
                    positions={israelZone}
                    pathOptions={{ color: '#FF003C', fillColor: '#FF003C', fillOpacity: 0.05, weight: 1, dashArray: '10, 10' }}
                />

                {alert && alert.lat && alert.lng && (
                    <Circle
                        center={[alert.lat, alert.lng]}
                        radius={15000}
                        pathOptions={{ color: '#FF3131', fillColor: '#FF3131', fillOpacity: 0.3, weight: 2 }}
                    />
                )}

                <AlertTrigger alert={alert} />

                {flights && flights.map(flight => (
                    <Marker
                        key={flight.id}
                        position={[flight.lat, flight.lng]}
                        icon={createPlaneIcon(flight)}
                    >
                        <Popup>
                            <div className="bg-slate-900 p-3 font-mono text-[11px] text-neon-green border border-neon-green/30">
                                <div className="flex justify-between border-b border-neon-green/50 pb-1 mb-2">
                                    <span className="font-bold">{flight.callsign}</span>
                                    <span className="text-white">[{flight.country}]</span>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 uppercase">Type:</span>
                                        <span className={flight.isMilitary ? "text-red-500 font-bold" : "text-blue-400"}>
                                            {flight.isMilitary ? "MILITARY / TARGET" : "CIVILIAN"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 uppercase">Altitude:</span>
                                        <span className="text-white">{flight.altitude.toLocaleString()} FT</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 uppercase">Speed:</span>
                                        <span className="text-white">{flight.velocity} KT</span>
                                    </div>
                                    <div className="flex justify-between border-t border-slate-800 mt-1 pt-1 italic text-[9px]">
                                        <span>ICAO: {flight.id.toUpperCase()}</span>
                                    </div>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
};

export default MapPanel;