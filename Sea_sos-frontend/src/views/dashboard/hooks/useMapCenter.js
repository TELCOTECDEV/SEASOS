import { useMemo } from "react";

export default function useMapCenter(points) {
  return useMemo(() => {
    if (!points.length) return [34.5, 10.7];

    const lat =
      points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const lng =
      points.reduce((sum, p) => sum + p.lng, 0) / points.length;

    return [lat, lng];
  }, [points]);
}
