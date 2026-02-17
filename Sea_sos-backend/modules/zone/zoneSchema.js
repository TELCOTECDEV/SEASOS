const mongoose = require("mongoose");

const zoneSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },

  geometry: {
    type: {
      type: String,
      enum: ["Polygon"],
      required: true
    },
    coordinates: {
      type: [[[Number]]], // GeoJSON Polygon
      required: true
    }
  },

  source: {
    type: String,
    enum: ["FRONTEND", "GEOJSON", "MANUAL"],
    default: "MANUAL"
  }
}, { timestamps: true });

// 🔥 Index géospatial obligatoire
zoneSchema.index({ geometry: "2dsphere" });

module.exports = mongoose.model("Zone", zoneSchema);
