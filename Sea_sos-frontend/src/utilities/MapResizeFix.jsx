import { useEffect, useMemo } from "react";
import { useMap } from "react-leaflet";

export default function MapResizeFix({ deps = [] }) {
  const map = useMap();
  const depsKey = useMemo(() => JSON.stringify(deps), [deps]);

  useEffect(() => {
    // Timeout pour attendre le layout complet
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [map, depsKey]);

  return null;
}
