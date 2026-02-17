import { MapContainer, TileLayer } from "react-leaflet";
import Zones from "../maps/leafletMaps/zones";
import HeatMapLayer from "../../../components/heatMapLayer";
import MapResizeFix from "../../../utilities/MapResizeFix";
import 'leaflet/dist/leaflet.css';
import '../../../layouts/dashboard/default.css'

const DEFAULT_GRADIENT = {
  0.2: "#38bdf8",
  0.45: "#34d399",
  0.7: "#fbbf24",
  1: "#ef4444",
};

export default function DashboardMap({
  zones,
  heatPoints,
  center,
  showZones = true,
  showHeat = true,
  heatRadius = 22,
  heatBlur = 12,
  heatMax = 12,
  heatMinOpacity = 0.2,
  heatGradient = DEFAULT_GRADIENT,
}) {
  return (
    <MapContainer
      center={center}
      zoom={6}
      className="leaflet-map"
      scrollWheelZoom>
      <MapResizeFix deps={[zones, heatPoints, showZones, showHeat, heatRadius, heatBlur, heatMax]} />

      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {showZones && zones?.length > 0 && <Zones zones={zones} />}

      {showHeat && heatPoints?.length > 0 && (
        <HeatMapLayer
          points={heatPoints}
          radius={heatRadius}
          blur={heatBlur}
          max={heatMax}
          minOpacity={heatMinOpacity}
          gradient={heatGradient}
        />
      )}
    </MapContainer>
  );
}
