
const UrgenceService = require("../modules/urgence/urgenceService");

async function createEmergenciesForTest() {
  try {
    const emergenciesData = [
      { type: "MEDICAL", num_tel: "98968554", latitude: 33.68931603198547, longitude: 10.968624080405498, description: "Test medical emergency" },
      { type: "FIRE", num_tel: "12345678", latitude: 34.84699696509139, longitude: 10.98600000012, description: "Test fire emergency" },
      { type: "RESCUE", num_tel: "87654321", latitude: 35.54699696509139, longitude: 10.504417026493931, description: "Test rescue emergency" }
    ];

    console.log("🚀 Creating test emergencies...");

    for (const data of emergenciesData) {
      await UrgenceService.createUrgence(data);
    }

    console.log("✅ Test emergencies created successfully.");
  } catch (err) {
    console.error("❌ Error creating test emergencies:", err);
  }
}

module.exports = createEmergenciesForTest;
