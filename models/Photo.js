const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  story: { type: String, default: 'Captured in Bangladesh — preserving local heritage.' },
  location: { type: String, default: 'Chattogram, Bangladesh' },
  photographerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: {
    type: String,
    enum: ['Nature', 'Cityscapes', 'Heritage', 'Wildlife', 'Healthcare', 'Campus'],
    required: true
  },
  imageUrl: { type: String, required: true },
  thumbnailUrl: { type: String, required: true },
  price: { type: Number, default: 500, min: 100 },
  royaltyPerUnit: { type: Number, default: 45 },
  salesCount: { type: Number, default: 0 },
  approvalStatus: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  },
  mediaMetrics: {
    originalKB: { type: Number, default: 1850 },
    webpKB: { type: Number, default: 260 },
    savedPercent: { type: Number, default: 85.9 },
    provenanceHash: { type: String, default: '' }
  }
}, { timestamps: true });

// Compound index for sub-second gallery queries
photoSchema.index({ category: 1, salesCount: -1 });

module.exports = mongoose.model('Photo', photoSchema);