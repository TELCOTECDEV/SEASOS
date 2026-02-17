import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { simpleheat } from "../plugins/leaflet-heat-patched";

export default function LeafletMapLayer({ points = [], radius = 45, blur = 15, max = 1, gradient }) {
  const map = useMap();
  const canvasRef = useRef(null);
  const heatRef = useRef(null);

  useEffect(() => {
    if (!map || points.length === 0) return;
    // Création du canvas
    const canvas = document.createElement("canvas");
    canvas.style.position = "absolute";
    canvas.style.pointerEvents = "none";
    const pane = map.getPanes().overlayPane;
    pane.appendChild(canvas);
    canvasRef.current = canvas;
    const resize = () => {
      const size = map.getSize();
      canvas.width = size.x;
      canvas.height = size.y;
    };
    resize();

    // Création du heat layer
    const heat = simpleheat(canvas).radius(radius, blur);
    if (gradient) heat.gradient(gradient);
    heatRef.current = heat;

    const redraw = () => {
      if (!heatRef.current) return;

      const data = points.map(p => {
        const point = map.latLngToContainerPoint([p.lat, p.lng]);
        return [point.x, point.y, p.value || 1];
      });

      heatRef.current.clear();
      heatRef.current.data(data).max(max).draw(0.6);
    };

    map.on("move", redraw);
    map.on("zoom", redraw);
    map.on("resize", () => { resize(); redraw(); });

    redraw();

    return () => {
      map.off("move", redraw);
      map.off("zoom", redraw);
      map.off("resize", resize);
      pane.removeChild(canvas);
    };
  }, [map, points, radius, blur, max, gradient]);

  return null;
}


