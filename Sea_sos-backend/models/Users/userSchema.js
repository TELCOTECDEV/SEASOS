const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    fullname: String,
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    password: String,
    role: String,
    gender: String,
    phone: Number,
    address: String,
    resettoken: String,
    nationality: {
      type: String,
      enum: ['TUNISIAN', 'FOREIGN'],
      default: 'TUNISIAN',
    },
    identityType: {
      type: String,
      enum: ['CIN', 'PASSPORT'],
      default: function defaultIdentityType() {
        return this.nationality === 'FOREIGN' ? 'PASSPORT' : 'CIN';
      },
    },
    identityNumber: {
      type: String,
      trim: true,
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: function defaultVerificationStatus() {
        return this.role === 'OWNER' ? 'PENDING' : 'APPROVED';
      },
      index: true,
    },
    verificationNote: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    disabledReason: {
      type: String,
      default: null,
    },
    disabledAt: {
      type: Date,
      default: null,
    },
    disabledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastPositionRequestedAt: {
      type: Date,
      default: null,
    },
    lastPositionRequestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastPositionRequestNote: {
      type: String,
      default: null,
    },
    lastKnownPositionLatitude: {
      type: Number,
      default: null,
    },
    lastKnownPositionLongitude: {
      type: Number,
      default: null,
    },
    lastKnownPositionAccuracy: {
      type: Number,
      default: null,
    },
    lastKnownPositionSpeed: {
      type: Number,
      default: null,
    },
    lastKnownPositionAt: {
      type: Date,
      default: null,
      index: true,
    },
    lastPositionSource: {
      type: String,
      default: null,
    },
    ownedBoat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Boat',
      default: null,
    },
    kycDocuments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'File',
      },
    ],
  },
  { timestamps: true }
);

userSchema.pre('save', async function preSave(next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.pre('findOneAndUpdate', async function preFindOneAndUpdate(next) {
  try {
    const update = this.getUpdate();
    if (update.password) {
      const salt = await bcrypt.genSalt(10);
      update.password = await bcrypt.hash(update.password, salt);
    }
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.methods.comparePasswords = async function comparePasswords(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = userSchema;
