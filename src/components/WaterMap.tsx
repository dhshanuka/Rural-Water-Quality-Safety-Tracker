import React, { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import type { WaterSource, SafetyStatus } from '../store/waterStore'
import { Calendar, User, Info, MapPin } from 'lucide-react'

// Subcomponent to handle map camera flying
interface MapControllerProps {
  center: [number, number];
  zoom: number;
}

const MapController: React.FC<MapControllerProps> = ({ center, zoom }) => {
  const map = useMap()
  useEffect(() => {
    map.setView(center, zoom, {
      animate: true,
      duration: 1.2,
    })
  }, [center, zoom, map])
  return null
}

// Function to generate custom styled HTML divIcon markers for Leaflet
const createCustomMarker = (status: SafetyStatus) => {
  let htmlString = ''

  if (status === 'Safe') {
    htmlString = `
      <div class="relative flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500 border-2 border-white shadow-lg text-white">
        <span class="absolute -inset-1 rounded-full bg-emerald-400 opacity-45 animate-ping"></span>
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
        </svg>
      </div>
    `
  } else if (status === 'Contaminated') {
    htmlString = `
      <div class="relative flex items-center justify-center w-8 h-8 rounded-full bg-rose-600 border-2 border-white shadow-lg text-white">
        <span class="absolute -inset-1 rounded-full bg-rose-500 opacity-60 animate-ping"></span>
        <svg class="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
        </svg>
      </div>
    `
  } else {
    // Awaiting Test
    htmlString = `
      <div class="relative flex items-center justify-center w-8 h-8 rounded-full bg-amber-500 border-2 border-white shadow-lg text-white">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      </div>
    `
  }

  return L.divIcon({
    html: htmlString,
    className: 'custom-leaflet-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  })
}

interface WaterMapProps {
  sources: WaterSource[];
  mapCenter: [number, number];
  mapZoom: number;
  focusedSourceId?: string | null;
}

export const WaterMap: React.FC<WaterMapProps> = ({ sources, mapCenter, mapZoom, focusedSourceId }) => {
  const markerRefs = React.useRef<{ [key: string]: L.Marker | null }>({})

  useEffect(() => {
    if (focusedSourceId && markerRefs.current[focusedSourceId]) {
      setTimeout(() => {
        markerRefs.current[focusedSourceId]?.openPopup()
      }, 800)
    }
  }, [focusedSourceId])

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        zoomControl={false}
        className="w-full h-full z-0"
      >
        {/* Map Controller for dynamic flying */}
        <MapController center={mapCenter} zoom={mapZoom} />

        {/* High-quality Voyager styled tiles (responsive, clean, fits dark and light modes nicely) */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {/* Dynamic Markers */}
        {sources.map((source) => (
          <Marker
            key={source.id}
            ref={(ref) => {
              markerRefs.current[source.id] = ref
            }}
            position={[source.latitude, source.longitude]}
            icon={createCustomMarker(source.safetyStatus)}
          >
            <Popup className="water-leaflet-popup">
              <div className="p-1 min-w-[240px] text-slate-800 dark:text-slate-100 font-sans">
                {/* Popup header */}
                <div className="border-b border-slate-150 pb-2 mb-2">
                  <h4 className="font-bold text-sm text-slate-800">{source.name}</h4>
                  <div className="flex gap-1.5 mt-1">
                    <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-semibold">
                      {source.type}
                    </span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      source.safetyStatus === 'Safe'
                        ? 'bg-emerald-100 text-emerald-800'
                        : source.safetyStatus === 'Contaminated'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {source.safetyStatus}
                    </span>
                  </div>
                </div>

                {/* Content details */}
                <div className="space-y-2.5 text-xs">
                  {/* Photo if exists */}
                  {source.imageUrl && (
                    <img 
                      src={source.imageUrl} 
                      alt={source.name} 
                      className="w-full h-24 object-cover rounded-md border border-slate-200"
                    />
                  )}

                  {/* Physical metrics */}
                  <div>
                    <h5 className="font-bold text-[10px] uppercase text-slate-400 flex items-center gap-1">
                      <Info className="w-3 h-3 text-slate-400" />
                      Visual Observations
                    </h5>
                    <div className="grid grid-cols-2 gap-1 mt-1 text-[11px] text-slate-600">
                      <p>Color: <span className="font-semibold text-slate-700">{source.physical.color}</span></p>
                      <p>Odor: <span className="font-semibold text-slate-700">{source.physical.odor}</span></p>
                      <p className="col-span-2">Debris: <span className="font-semibold text-slate-700">{source.physical.visibleWaste ? 'Yes' : 'No'}</span></p>
                    </div>
                  </div>

                  {/* Chemical metrics */}
                  <div>
                    <h5 className="font-bold text-[10px] uppercase text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      Chemical Panel (Kit)
                    </h5>
                    <div className="grid grid-cols-3 gap-1 mt-1 text-[11px] text-slate-600">
                      <p>pH: <span className="font-semibold text-slate-700">{source.chemical.ph}</span></p>
                      <p>Iron: <span className="font-semibold text-slate-700">{source.chemical.iron}</span></p>
                      <p>Fl: <span className="font-semibold text-slate-700">{source.chemical.fluoride}</span></p>
                    </div>
                  </div>

                  {/* Description */}
                  {source.physical.description && (
                    <p className="text-[10px] text-slate-500 italic border-l-2 border-slate-200 pl-1.5 py-0.5">
                      "{source.physical.description}"
                    </p>
                  )}

                  {/* Footer stats */}
                  <div className="border-t border-slate-150 pt-2 flex justify-between text-[9px] text-slate-400">
                    <p className="flex items-center gap-0.5">
                      <Calendar className="w-2.5 h-2.5" />
                      {new Date(source.lastTested).toLocaleDateString()}
                    </p>
                    <p className="flex items-center gap-0.5 max-w-[120px] truncate">
                      <User className="w-2.5 h-2.5" />
                      {source.reporter}
                    </p>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
