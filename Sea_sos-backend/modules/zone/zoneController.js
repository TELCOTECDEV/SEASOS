const zoneService = require("./zoneService");

class ZoneController {

  async getZones(req, res) {
    try {
      const zones = await zoneService.getAllZones();
      res.json(zones);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getZone(req, res) {
    try {
      const zone = await zoneService.getZoneById(req.params.id);
      if (!zone) return res.status(404).json({ error: "Zone not found" });
      res.json(zone);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async createZone(req, res) {
    try {
      const { name, coordinates } = req.body;
      const zone = await zoneService.createZone(name, coordinates);
      res.status(201).json(zone);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async updateZone(req, res) {
    try {
      const zone = await zoneService.updateZone(req.params.id, req.body);
      res.json(zone);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async deleteZone(req, res) {
    try {
      await zoneService.deleteZone(req.params.id);
      res.status(204).send();
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

}

module.exports = new ZoneController();

