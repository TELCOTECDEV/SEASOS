const mongoose = require('mongoose');
const Zone = require('../zone/zoneSchema');

const urgenceSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["MEDICAL", "FIRE", "RESCUE", "OTHER"],
    required: true
  },
  status: {
    type: String,
    enum: ["NEW", "IN_PROGRESS", "SEMI_VALIDATED", "COMPLETED"],
    default: "NEW",
    index: true
  },
  num_tel: {
    type: String,
    length: 8,
    required: true
  },
  position: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Position",
    index: true
  },
  trip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Trip",
    default: null,
    index: true,
  },
  zone: {
    type: String,
    index: true
  },
  assignedInspector: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
    index: true
  },
  assignedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    index: true
  },
  adminValidatedAt: {
    type: Date,
    default: null,
    index: true
  },
  adminValidationNote: {
    type: String,
    default: null
  },
  auditInspector: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
    index: true
  },
  auditAssignedAt: {
    type: Date,
    default: null
  },
  auditCompletedAt: {
    type: Date,
    default: null
  },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  boatSize: {type:Number , default:null},
  numberOfPeople:{type:Number , default:null},
  description:{type:String,default:null},
    // ✅ NOUVEAU : Références aux fichiers
  attachments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File'
  }],
}, { timestamps: true });


urgenceSchema.index({ createdAt: -1 });
urgenceSchema.index({ status: 1 });
urgenceSchema.index({ zone: 1 });
urgenceSchema.index({ isDeleted: 1 });
urgenceSchema.index({ status: 1, isDeleted: 1 });
urgenceSchema.index({ trip: 1, createdAt: -1 });


const Urgence = mongoose.model('Urgence', urgenceSchema);
module.exports = Urgence;

// Assigner une zone basée sur position
urgenceSchema.statics.assignZoneByPosition = async function (urgenceId) {
  const urgence = await this.findById(urgenceId).populate("position");
  const zone = await Zone.findOne({
    polygon: {
      $geoIntersects: {
        $geometry: {
          type: "Point",
          coordinates: [
            urgence.position.longitude,
            urgence.position.latitude
          ]
        }
      }
    }
  });
  urgence.zone = zone ? zone.name : "Unknown";
  return urgence.save();
};
