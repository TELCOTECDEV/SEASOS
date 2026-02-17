const Zone = require("./zoneSchema");
class ZoneService {
  // Récupérer toutes les zones
  async getAllZones() {
    return await Zone.find({});
  }

  // Récupérer une zone par ID
  async getZoneById(id) {
    return await Zone.findById(id);
  }

  // Créer une zone
  async createZone(name, coordinates) {
    const exists = await Zone.findOne({ name });
    if (exists) throw new Error("Zone already exists");

    return await Zone.create({
      name,
      polygon: {
        type: "Polygon",
        coordinates
      }
    });
  }

  // Mettre à jour une zone
  async updateZone(id, data) {
    return await Zone.findByIdAndUpdate(id, data, { new: true });
  }

  // Supprimer une zone
  async deleteZone(id) {
    return await Zone.findByIdAndDelete(id);
  }

}

module.exports = new ZoneService();