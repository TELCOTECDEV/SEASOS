const mongoose = require("mongoose");

const patrolTrackPointSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    boat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Boat",
      default: null,
      index: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PatrolSession",
      default: null,
      index: true,
    },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    accuracy: { type: Number, default: null, min: 0 },
    speed: { type: Number, default: null, min: 0 },
    heading: { type: Number, default: null, min: 0, max: 360 },
    deviceTime: { type: Date, required: true, index: true },
    source: {
      type: String,
      enum: ["GPS_STREAM", "SCHEDULED_PING"],
      default: "GPS_STREAM",
    },
  },
  { timestamps: true }
);

patrolTrackPointSchema.index({ user: 1, deviceTime: -1 });
patrolTrackPointSchema.index({ boat: 1, deviceTime: -1 });
patrolTrackPointSchema.index({ session: 1, deviceTime: -1 });

module.exports = mongoose.model("PatrolTrackPoint", patrolTrackPointSchema);
