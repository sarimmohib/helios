import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Layers, Minus, Plus } from 'lucide-react';
import type { BucketListDestination, DestinationLandmark } from '../data/destinations';
import { formatCoordinates, greatCircleDistanceKm } from '../utils/geo';

interface LocationMapViewProps {
  destination: BucketListDestination;
  theme: 'dark' | 'light';
}

type MapStyle = 'atlas' | 'satellite';

function createCoordinateGridLayer(isDark: boolean): L.GridLayer {
  const GridLayer = L.GridLayer.extend({
    createTile(coords: L.Coords) {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;
      const ctx = tile.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = isDark
          ? 'rgba(56, 189, 248, 0.08)'
          : 'rgba(15, 23, 42, 0.07)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size.x, size.y);

        // Subtle quadrant ticks
        ctx.strokeStyle = isDark
          ? 'rgba(56, 189, 248, 0.04)'
          : 'rgba(15, 23, 42, 0.04)';
        ctx.beginPath();
        ctx.moveTo(size.x / 2, 0);
        ctx.lineTo(size.x / 2, size.y);
        ctx.moveTo(0, size.y / 2);
        ctx.lineTo(size.x, size.y / 2);
        ctx.stroke();

        ctx.fillStyle = isDark
          ? 'rgba(148, 163, 184, 0.28)'
          : 'rgba(71, 85, 105, 0.35)';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(`${coords.z}/${coords.x}/${coords.y}`, 8, 16);
      }
      return tile;
    },
  });
  return new (GridLayer as unknown as new (
    options?: L.GridLayerOptions
  ) => L.GridLayer)({ zIndex: 1 });
}

export const LocationMapView: React.FC<LocationMapViewProps> = ({
  destination,
  theme,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const gridLayerRef = useRef<L.GridLayer | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());

  const [mapStyle, setMapStyle] = useState<MapStyle>('atlas');
  const [activeLandmark, setActiveLandmark] = useState<DestinationLandmark>(
    destination.landmarks[0]
  );

  // Reset active landmark when destination changes
  useEffect(() => {
    setActiveLandmark(destination.landmarks[0]);
  }, [destination]);

  // Initialize Leaflet map
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [destination.lat, destination.lng],
      zoom: destination.mapZoom,
      zoomControl: false,
      attributionControl: true,
    });
    mapRef.current = map;

    const gridLayer = createCoordinateGridLayer(theme === 'dark');
    gridLayer.addTo(map);
    gridLayerRef.current = gridLayer;

    // Route polyline connecting landmarks
    const latLngs = destination.landmarks.map(
      (lm) => [lm.lat, lm.lng] as [number, number]
    );
    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: destination.accentHex,
        weight: 2,
        opacity: 0.65,
        dashArray: '5 6',
      }).addTo(map);
    }

    // Add interactive landmark circle markers
    markersRef.current.clear();
    destination.landmarks.forEach((lm, index) => {
      const marker = L.circleMarker([lm.lat, lm.lng], {
        radius: index === 0 ? 9 : 7,
        fillColor: destination.accentHex,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      }).addTo(map);

      marker.bindTooltip(`${lm.name}`, {
        direction: 'top',
        offset: [0, -8],
      });

      marker.on('click', () => {
        setActiveLandmark(lm);
        map.flyTo([lm.lat, lm.lng], Math.max(destination.mapZoom, 12), {
          duration: 0.6,
        });
      });

      markersRef.current.set(lm.name, marker);
    });

    // Ensure proper tile sizing inside sliding drawer
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      gridLayerRef.current = null;
      markersRef.current.clear();
    };
  }, [destination]);

  // Update tile layer when theme or mapStyle changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    if (gridLayerRef.current) {
      map.removeLayer(gridLayerRef.current);
      const nextGrid = createCoordinateGridLayer(theme === 'dark');
      nextGrid.addTo(map);
      gridLayerRef.current = nextGrid;
    }

    const tileUrl =
      mapStyle === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    const attribution =
      mapStyle === 'satellite'
        ? 'Tiles &copy; Esri'
        : '&copy; OpenStreetMap &copy; CARTO';

    const layer = L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 18,
      subdomains: mapStyle === 'satellite' ? [] : ['a', 'b', 'c', 'd'],
    });
    layer.on('tileerror', (ev) => {
      if (ev.tile) {
        ev.tile.style.opacity = '0';
      }
    });
    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [theme, mapStyle, destination]);

  const handleSelectLandmark = (lm: DestinationLandmark) => {
    setActiveLandmark(lm);
    mapRef.current?.flyTo([lm.lat, lm.lng], Math.max(destination.mapZoom, 12), {
      duration: 0.55,
    });
  };

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.setZoom(map.getZoom() + delta);
  };

  const handleResetCenter = () => {
    setActiveLandmark(destination.landmarks[0]);
    mapRef.current?.flyTo([destination.lat, destination.lng], destination.mapZoom, {
      duration: 0.5,
    });
  };

  return (
    <section aria-labelledby="map-section-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3
            id="map-section-heading"
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Regional Map &amp; Landmarks
          </h3>
          <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {formatCoordinates(activeLandmark.lat, activeLandmark.lng)}
            {(() => {
              const km = greatCircleDistanceKm(
                destination.lat,
                destination.lng,
                activeLandmark.lat,
                activeLandmark.lng
              );
              return km > 1 ? ` · ${km.toLocaleString()} km from hub` : '';
            })()}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setMapStyle((prev) => (prev === 'atlas' ? 'satellite' : 'atlas'))
            }
            aria-label={`Switch map to ${mapStyle === 'atlas' ? 'Satellite' : 'Atlas'} layer`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{mapStyle === 'atlas' ? 'Satellite' : 'Atlas'}</span>
          </button>
          <button
            type="button"
            onClick={handleResetCenter}
            aria-label={`Re-center map on ${destination.name}`}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-500 dark:hover:border-sky-400 transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Explicit sized Leaflet container */}
      <div className="relative w-full h-56 sm:h-72 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <div
          ref={mapContainerRef}
          data-testid="location-leaflet-map"
          className="w-full h-full z-0"
        />

        {/* Custom Zoom Controls */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 shadow-sm">
          <button
            type="button"
            onClick={() => handleZoom(1)}
            aria-label="Zoom in map"
            className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-b border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            aria-label="Zoom out map"
            className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Active Landmark Summary Footer inside map */}
        <div className="absolute bottom-3 left-3 right-14 z-[400] pointer-events-none">
          <div className="inline-block max-w-full rounded-lg px-3 py-2 bg-white/95 dark:bg-[#0D131F]/95 border border-slate-200 dark:border-slate-700/80 shadow-sm pointer-events-auto">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeLandmark.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{activeLandmark.category}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1">
              {activeLandmark.description}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Landmark Quick-Jump Tabs */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Destination landmarks">
        {destination.landmarks.map((lm) => {
          const isCurrent = lm.name === activeLandmark.name;
          return (
            <button
              key={lm.name}
              type="button"
              onClick={() => handleSelectLandmark(lm)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                isCurrent
                  ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 border-sky-600 dark:border-sky-400'
                  : 'bg-slate-50 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {lm.name}
            </button>
          );
        })}
      </div>
    </section>
  );
};
