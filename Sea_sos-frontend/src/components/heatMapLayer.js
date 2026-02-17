import { useMap } from "react-leaflet";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { simpleheat } from "../plugins/leaflet-heat-patched";

const DEFAULT_GRADIENT = {
  0.2: "#38bdf8",
  0.45: "#34d399",
  0.7: "#fbbf24",
  1: "#ef4444",
};

export default function HeatMapLayer({
  points = [],
  max = 25,
  radius = 24,
  blur = 12,
  minOpacity = 0.2,
  gradient = DEFAULT_GRADIENT,
}) {
  const map = useMap();
  const canvasRef = useRef(null);
  const heatRef = useRef(null);
  const rafRef = useRef(null);
  const configRef = useRef({
    points: [],
    max,
    radius,
    blur,
    minOpacity,
    gradient,
  });

  const normalizedPoints = useMemo(
    () =>
      points
        .map((point) => ({
          lat: Number(point?.lat),
          lng: Number(point?.lng),
          value: Number(point?.value || 1),
        }))
        .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng)),
    [points]
  );

  useEffect(() => {
    configRef.current = {
      points: normalizedPoints,
      max: Number(max) || 1,
      radius: Number(radius) || 20,
      blur: Number(blur) || 10,
      minOpacity: Number(minOpacity) || 0.15,
      gradient: gradient || DEFAULT_GRADIENT,
    };

    if (heatRef.current) {
      heatRef.current
        .radius(configRef.current.radius, configRef.current.blur)
        .gradient(configRef.current.gradient);
    }
  }, [normalizedPoints, max, radius, blur, minOpacity, gradient]);

  const resizeCanvas = useCallback(() => {
    if (!map || !canvasRef.current) return;
    const size = map.getSize();
    canvasRef.current.width = size.x;
    canvasRef.current.height = size.y;
  }, [map]);

  const redraw = useCallback(() => {
    if (!map || !heatRef.current) return;

    const cfg = configRef.current;
    const projectedData = cfg.points.map((point) => {
      const pixel = map.latLngToContainerPoint([point.lat, point.lng]);
      return [pixel.x, pixel.y, point.value];
    });

    heatRef.current.clear();
    heatRef.current.data(projectedData).max(Math.max(cfg.max, 1)).draw(cfg.minOpacity);
  }, [map]);

  const scheduleRedraw = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      redraw();
    });
  }, [redraw]);

  useEffect(() => {
    if (!map) return undefined;

    const canvas = document.createElement("canvas");
    canvas.style.position = "absolute";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.pointerEvents = "none";
    map.getPanes().overlayPane.appendChild(canvas);
    canvasRef.current = canvas;

    resizeCanvas();
    const cfg = configRef.current;
    heatRef.current = simpleheat(canvas)
      .radius(cfg.radius, cfg.blur)
      .gradient(cfg.gradient);

    const handleResize = () => {
      resizeCanvas();
      scheduleRedraw();
    };

    map.on("move", scheduleRedraw);
    map.on("zoom", scheduleRedraw);
    map.on("resize", handleResize);
    scheduleRedraw();

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      map.off("move", scheduleRedraw);
      map.off("zoom", scheduleRedraw);
      map.off("resize", handleResize);
      canvas.remove();
      canvasRef.current = null;
      heatRef.current = null;
    };
  }, [map, resizeCanvas, scheduleRedraw]);

  useEffect(() => {
    scheduleRedraw();
  }, [scheduleRedraw, normalizedPoints, max, minOpacity, radius, blur, gradient]);

  return null;
}

