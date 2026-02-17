const mongoose = require("mongoose");

const ownerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  cinNumber: { type: String, required: true, unique: true },
  phoneNumber: { type: String, required: true, unique: true }
});

const Owner = mongoose.model("Owner", ownerSchema);
module.exports = Owner;