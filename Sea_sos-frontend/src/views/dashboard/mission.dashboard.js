import EnclosedMissionsHistory from "./app/enclosed-missions-history";
import Google from "./maps/leafletMaps/google";
import React, { useState } from "react";

const EmergencyListToMapPage = () => {
  const [selectedEmergency, setSelectedEmergency] = useState(null);

  return (
    <>
      <EnclosedMissionsHistory
        onSelectEmergency={setSelectedEmergency}
      />

      <Google
        selectedEmergency={selectedEmergency}
      />
    </>
  );
};

export default EmergencyListToMapPage;
