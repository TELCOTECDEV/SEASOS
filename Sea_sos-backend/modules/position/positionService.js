const Position = require("./position");
const {
  bizerteTunisCoordinates,
  tabarkaBizerteCoordinates,
  gabesZerzisCoordinates,
  monastirGabesCoordinates,
  tunisMonastirCoordinates,
  tabarkacapbonCoordinates
} = require("../../utils/polygonData"); 

class PositionService {
  /**
   * Créer une position
   * @param {number} latitude 
   * @param {number} longitude 
   * @param {string} description
   * @returns Position
   */
  static async create({ latitude, longitude, description }) {
    const position = await Position.create({
      latitude,
      longitude,
      description
    });
    return position;
  }

  static async getById(id) {
    const position = await Position.findById(id);
    if (!position) throw new Error("Position not found");
    return position;
  }

  static async list() {
    return Position.find().sort({ createdAt: -1 });
  }
}

module.exports = PositionService;
