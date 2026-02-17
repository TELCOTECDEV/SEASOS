const mongoose = require("mongoose");

const positionSchema = new mongoose.Schema({
  latitude: {type: Number,required: true,min: -90,max: 90},
  longitude: {type: Number,required: true,min: -180,max: 180}},
  { timestamps: true });

const Position = mongoose.model("Position", positionSchema);
module.exports = Position;

