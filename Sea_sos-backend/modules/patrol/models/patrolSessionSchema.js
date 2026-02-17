const patrolSessionSchema = new mongoose.Schema({
  patrol: { type: mongoose.Schema.Types.ObjectId, ref: "Patrol" },
  inspector: { type: mongoose.Schema.Types.ObjectId, ref: "Inspector" },
  emergency: { type: mongoose.Schema.Types.ObjectId, ref: "Emergency", default: null },

  status: {
    type: String,
    enum: ["ONLINE", "ON_MISSION", "OFFLINE"],
    default: "ONLINE"
  },

  startedAt: { type: Date, default: Date.now },
  endedAt: Date,
});
module.exports = mongoose.model('PatrolSession', patrolSessionSchema);