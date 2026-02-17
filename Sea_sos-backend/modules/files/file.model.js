// models/File.js
const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    enum: ['pdf', 'image', 'video', 'document'],
    required: true
  },
  fileSize: Number, // en bytes
  mimeType: String,
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  description: String,
  // Relation avec l'urgence ou le bateau
  relatedTo: {
    type: String,
    enum: ['urgence', 'bateau'],
    required: true
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  }
});

module.exports = mongoose.model('File', fileSchema);