const mongoose = require("mongoose");

// modele notification
const notificationSchema = new mongoose.Schema(
  {
    title: { type: String },
    type: { type: String, enum: ["NEW", "UPDATED", "COMPLETED"], default: "NEW" },
    category: {
      type: String,
      enum: ["URGENCE", "OWNER_POSITION_REQUEST", "OWNER_BOAT_STATUS"],
      default: "URGENCE",
      index: true,
    },
    urgence: { type: mongoose.Schema.Types.ObjectId, ref: "Urgence", default: null },
    senderUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    recipientUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientUser: 1, category: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", notificationSchema);
module.exports = Notification;
