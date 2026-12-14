import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { useTheme } from '../app/ThemeContext';
import type { Mandi } from '../services/apiClient';

interface PakistanMandiMapProps {
  mandis: Mandi[];
  priceByMandiId: Record<number, { perMaund: number; date: string }>;
  selectedMandiId: number | null;
  onSelectMandi: (id: number) => void;
}

const DAY_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const NIGHT_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

export function PakistanMandiMap({
  mandis,
  priceByMandiId,
  selectedMandiId,
  onSelectMandi,
}: PakistanMandiMapProps) {
  const { isNight } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [30.3753, 69.3451],
      zoom: 5,
      scrollWheelZoom: false,
    });

    tileLayerRef.current = L.tileLayer(isNight ? NIGHT_TILE_URL : DAY_TILE_URL, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamically switch map tiles cleanly when toggling Day / Night Mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(isNight ? NIGHT_TILE_URL : DAY_TILE_URL, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 18,
    }).addTo(map);
  }, [isNight]);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const pricedVals = Object.values(priceByMandiId).map((p) => p.perMaund);
    const maxPrice = pricedVals.length > 0 ? Math.max(...pricedVals) : 0;
    const minPrice = pricedVals.length > 0 ? Math.min(...pricedVals) : 0;

    // Draw registered (unpriced) pins first, then live-priced & selected pins on top
    const orderedMandis = [...mandis].sort((a, b) => {
      const scoreA =
        (selectedMandiId === a.id ? 2 : 0) + (priceByMandiId[a.id] ? 1 : 0);
      const scoreB =
        (selectedMandiId === b.id ? 2 : 0) + (priceByMandiId[b.id] ? 1 : 0);
      return scoreA - scoreB;
    });

    for (const m of orderedMandis) {
      if (!m.latitude || !m.longitude) continue;
      const lat = Number(m.latitude);
      const lng = Number(m.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const rate = priceByMandiId[m.id];
      const isSelected = selectedMandiId === m.id;

      let fillColor = isNight ? '#64748b' : '#64748b';
      if (rate && maxPrice > 0) {
        const ratio =
          maxPrice === minPrice
            ? 1
            : (rate.perMaund - minPrice) / (maxPrice - minPrice);
        fillColor =
          ratio >= 0.66
            ? isNight
              ? '#34d399'
              : '#10b981'
            : ratio >= 0.33
              ? isNight
                ? '#fbbf24'
                : '#d97706'
              : isNight
                ? '#38bdf8'
                : '#0284c7';
      }

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 10 : rate ? 8.5 : 5,
        color: isSelected
          ? isNight
            ? '#f0cb63'
            : '#143627'
          : isNight
            ? '#0e1613'
            : '#ffffff',
        weight: isSelected ? 3 : 1.5,
        fillColor,
        fillOpacity: rate || isSelected ? 0.95 : 0.78,
      });

      const rateHtml = rate
        ? `<div style="margin-top:4px;font-weight:700;color:#1b4332">PKR ${rate.perMaund.toLocaleString()} / 40 kg</div><div style="font-size:10px;color:#4b5b67">${rate.date}</div>`
        : `<div style="margin-top:3px;font-size:11px;color:#64748b">Registered Directory Mandi</div>`;

      marker.bindTooltip(
        `<div style="font-family:Inter,sans-serif;font-size:12px"><strong>${m.name}</strong><div style="color:#4b5b67">${m.city}</div>${rateHtml}</div>`,
        { direction: 'top', offset: [0, -8] },
      );

      marker.on('click', () => onSelectMandi(m.id));
      marker.addTo(layer);
    }
  }, [mandis, priceByMandiId, selectedMandiId, onSelectMandi, isNight]);

  // Smoothly pan to selected mandi when chosen from search or list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedMandiId) return;
    const target = mandis.find((m) => m.id === selectedMandiId);
    if (!target?.latitude || !target?.longitude) return;
    const lat = Number(target.latitude);
    const lng = Number(target.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), 7), { duration: 0.55 });
    }
  }, [selectedMandiId, mandis]);

  return (
    <div
      ref={containerRef}
      dir="ltr"
      className="z-10 h-[420px] w-full overflow-hidden rounded-xl border border-slate-200"
    />
  );
}
