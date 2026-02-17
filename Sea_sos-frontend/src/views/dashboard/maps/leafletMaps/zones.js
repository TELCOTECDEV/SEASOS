import { Polygon, Tooltip } from "react-leaflet";
const Zones = ({ zones }) => {

const getPolygonPositions = (geometry) =>
  geometry?.coordinates?.[0]?.map(([lng, lat]) => [lat, lng]) || [];

  if (!Array.isArray(zones)) return null;
  return (
    <>
      {zones.map(zone => (
        <Polygon
          key={zone._id || zone.name}
          positions={getPolygonPositions(zone.geometry)}
          pathOptions={{ color: "#0066ff", fillOpacity: 0.1 }}
        >
          <Tooltip sticky>{zone.name}</Tooltip>
        </Polygon>
      ))}
    </>
  );
};

export default Zones;
