const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema(
  {
    boat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Boat',
      required: true,
      index: true,
    },
    ownerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    departurePort: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    passengerCount: {
      type: Number,
      required: true,
      min: 0,
      max: 5000,
    },
    estimatedDaysAtSea: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'CLOSED'],
      default: 'ACTIVE',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: null,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

tripSchema.index({ boat: 1, status: 1 });
tripSchema.index({ ownerUser: 1, status: 1 });

module.exports = mongoose.model('Trip', tripSchema);
