const mongoose = require('mongoose');

const boatSchema = new mongoose.Schema({
  serialNumber: {
    type: String,
    required: true,
    unique: true,
    minlength: 6,
    maxlength: 10,
    match: /^[A-Z0-9]+$/,
    uppercase: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    minlength: 3,
    maxlength: 50,
    match: /^[a-zA-Z\s]+$/,
  },
  ownerUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  ownerName: {
    type: String,
    required: true,
  },
  ownerCin: {
    type: String,
    required: true,
  },
  ownerIdentityType: {
    type: String,
    enum: ['CIN', 'PASSPORT'],
    default: 'CIN',
  },
  ownerIdentityNumber: {
    type: String,
    default: null,
  },
  ownerPhone: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'unavailable', 'maintenance'],
    default: 'available',
  },
  type: {
    type: String,
    enum: ['sailboat', 'motorboat', 'yacht', 'fishing boat', 'other'],
    default: 'other',
  },
  isActive: {
    type: Boolean,
    default: false,
  },
  adminDeactivationNote: {
    type: String,
    default: null,
  },
  deactivatedAt: {
    type: Date,
    default: null,
  },
  deactivatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  ownerCorrectionStatus: {
    type: String,
    enum: ['NONE', 'PENDING', 'RESOLVED'],
    default: 'NONE',
    index: true,
  },
  ownerCorrectionNote: {
    type: String,
    default: null,
  },
  ownerCorrectionRequestedAt: {
    type: Date,
    default: null,
  },
  ownerCorrectionResolvedAt: {
    type: Date,
    default: null,
  },
  ownerCorrectionUpdatedFields: [
    {
      type: String,
    },
  ],
  seaAccessStatus: {
    type: String,
    enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
    default: 'NONE',
    index: true,
  },
  seaAccessRequestedAt: {
    type: Date,
    default: null,
  },
  seaAccessReviewedAt: {
    type: Date,
    default: null,
  },
  seaAccessReviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  seaAccessNote: {
    type: String,
    default: null,
  },
  seaAccessDeparturePort: {
    type: String,
    default: null,
    trim: true,
  },
  seaAccessDepartureTime: {
    type: Date,
    default: null,
  },
  seaAccessPassengerCount: {
    type: Number,
    default: null,
    min: 0,
    max: 5000,
  },
  seaAccessEstimatedDays: {
    type: Number,
    default: null,
    min: 1,
    max: 365,
  },
  seaAccessPermitGeneratedAt: {
    type: Date,
    default: null,
  },
  specifications: {
    length: { type: Number, min: 0, max: 500 },
    width: { type: Number, min: 0, max: 200 },
    draft: { type: Number, min: 0, max: 100 },
    weight: { type: Number, min: 0 },
    maxPassengers: { type: Number, min: 0, max: 1000 },
    yearBuilt: { type: Number, min: 1900, max: new Date().getFullYear() },
    engineType: {
      type: String,
      enum: ['diesel', 'petrol', 'electric', 'hybrid', 'wind', 'other'],
    },
    enginePower: { type: Number, min: 0 },
  },
  documents: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'File',
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

boatSchema.index({ serialNumber: 1 });
boatSchema.index({ ownerCin: 1 });
boatSchema.index({ ownerUser: 1 });
boatSchema.index({ createdAt: -1 });
boatSchema.index({ ownerUser: 1, seaAccessStatus: 1, createdAt: -1 });

const Boat = mongoose.model('Boat', boatSchema);

module.exports = Boat;
