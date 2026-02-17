import { useMemo } from "react";

export default function useHeatmapPoints(heatmap = []) {
  return useMemo(() => {
    return heatmap
      .filter(p => p.lat && p.lng)
      .map(p => ({
        lat: Number(p.lat),
        lng: Number(p.lng),
        value: p.intensity ?? 1,
        status: p.status,
        createdAt: p.createdAt,
      }));
  }, [heatmap]);
}
