'use client';

import { useEffect, useRef } from 'react';
import GlobeGL, { GlobeMethods } from 'react-globe.gl';
import globeData from '@/lib/globe-land.json';

interface MarkerData {
  lat: number;
  lng: number;
  label: string;
}

interface Globe3DProps {
  markers?: MarkerData[];
  onCityHover?: (city: string | null) => void;
  width?: number;
  height?: number;
}

export default function Globe3D({ markers = [], onCityHover, width = 420, height = 420 }: Globe3DProps) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const onCityHoverRef = useRef(onCityHover);
  onCityHoverRef.current = onCityHover;

  const lastPointClickMs = useRef(0);

  const isTouchDeviceRef = useRef(false);
  useEffect(() => {
    isTouchDeviceRef.current = window.matchMedia('(hover: none)').matches;
    const mq = window.matchMedia('(hover: none)');
    const handler = (e: MediaQueryListEvent) => { isTouchDeviceRef.current = e.matches; };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current); }, []);

  useEffect(() => {
    if (!globeRef.current) return;
    const ALTITUDE = 1.1;
    const GLOBE_RADIUS = 100;
    globeRef.current.pointOfView({ lat: 38, lng: -97, altitude: ALTITUDE }, 0);
    const controls = globeRef.current.controls() as { maxDistance: number };
    controls.maxDistance = GLOBE_RADIUS * (1 + ALTITUDE) * (436 / 380);
  }, []);

  return (
    <GlobeGL
      ref={globeRef}
      width={width}
      height={height}
      backgroundColor="rgba(0,0,0,0)"
      showAtmosphere={true}
      atmosphereColor="#c9933a"
      atmosphereAltitude={0.12}
      globeImageUrl=""
      polygonsData={(globeData as { features: object[] }).features}
      polygonCapColor={(d: object) => {
        const region = (d as { properties?: { region?: string } }).properties?.region;
        return region === 'lake' ? '#0a0a0f' : '#14182a';
      }}
      polygonSideColor={() => 'transparent'}
      polygonStrokeColor={() => '#c9933a'}
      polygonAltitude={(d: object) => {
        const region = (d as { properties?: { region?: string } }).properties?.region;
        return region === 'lake' ? 0.006 : 0.005;
      }}
      ringsData={markers}
      ringLat={(d: object) => (d as MarkerData).lat}
      ringLng={(d: object) => (d as MarkerData).lng}
      ringColor={() => (t: number) => `rgba(201,147,58,${t < 0.5 ? 1 : Math.max(0, 2 * (1 - t))})`}
      ringMaxRadius={3}
      ringPropagationSpeed={2}
      ringRepeatPeriod={1500}
      ringAltitude={0.005}
      htmlElementsData={markers}
      htmlLat={(d: object) => (d as MarkerData).lat}
      htmlLng={(d: object) => (d as MarkerData).lng}
      htmlAltitude={0.013}
      htmlElement={(d: object) => {
        const marker = d as MarkerData;
        const el = document.createElement('div');
        el.style.cssText = [
          'width:56px', 'height:56px', 'border-radius:50%',
          'background:transparent', 'cursor:pointer',
          'transform:translate(-50%,-50%)', 'pointer-events:auto',
          'touch-action:manipulation', 'position:relative',
        ].join(';') + ';';
        const dot = document.createElement('div');
        dot.style.cssText = [
          'position:absolute', 'top:50%', 'left:50%',
          'transform:translate(-50%,-50%)',
          'width:7px', 'height:7px', 'border-radius:50%',
          'background:#c9933a', 'pointer-events:none',
        ].join(';') + ';';
        el.appendChild(dot);
        let touchStartX = 0, touchStartY = 0;
        el.addEventListener('touchstart', (e) => {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        el.addEventListener('touchend', (e) => {
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartX;
          const dy = t.clientY - touchStartY;
          if (Math.sqrt(dx * dx + dy * dy) < 12) {
            e.preventDefault();
            e.stopPropagation();
            if (leaveTimerRef.current) { clearTimeout(leaveTimerRef.current); leaveTimerRef.current = null; }
            lastPointClickMs.current = Date.now();
            onCityHoverRef.current?.(marker.label);
          }
        });
        el.addEventListener('mouseenter', () => {
          if (leaveTimerRef.current) { clearTimeout(leaveTimerRef.current); leaveTimerRef.current = null; }
          if (!isTouchDeviceRef.current) onCityHoverRef.current?.(marker.label);
        });
        el.addEventListener('mouseleave', () => {
          if (!isTouchDeviceRef.current) {
            leaveTimerRef.current = setTimeout(() => {
              leaveTimerRef.current = null;
              onCityHoverRef.current?.(null);
            }, 80);
          }
        });
        el.addEventListener('click', (e) => {
          if (isTouchDeviceRef.current) return;
          e.stopPropagation();
          if (leaveTimerRef.current) { clearTimeout(leaveTimerRef.current); leaveTimerRef.current = null; }
          lastPointClickMs.current = Date.now();
          onCityHoverRef.current?.(marker.label);
        });
        return el;
      }}
      onGlobeClick={() => {
        if (Date.now() - lastPointClickMs.current > 200) {
          onCityHoverRef.current?.(null);
        }
      }}
      enablePointerInteraction={true}
    />
  );
}
