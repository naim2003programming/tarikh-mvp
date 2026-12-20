const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderCode: { type: String, unique: true, required: true },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  photoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Photo' },
  photoTitle: { type: String, default: 'Custom Upload Artwork' },
  pillar: {
    type: String,
    enum: ['Corporate & Healthcare', 'Personalization', 'Academic & Institutional', 'Multi-Faith'],
    default: 'Personalization'
  },
  layoutMode: {
    type: String,
    enum: ['1-Wall', '7-Weekly', '12-Monthly', '30-Daily'],
    default: '12-Monthly'
  },
  calendarLanguage: {
    type: String,
    enum: ['English', 'Bangla', 'Arabic', 'Hybrid'],
    default: 'Hybrid'
  },
  includeFaithModule: { type: Boolean, default: true },
  includeHolidays: { type: Boolean, default: true },
  quantity: { type: Number, min: 1, default: 1 },
  unitPrice: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  artistRoyaltyPaid: { type: Number, default: 0 },
  branding: {
    orgName: { type: String, default: '' },
    slogan: { type: String, default: '' },
    department: { type: String, default: '' },
    emergencyHotline: { type: String, default: '' },
    doctorQrUrl: { type: String, default: '' },
    academicNote: { type: String, default: '' },
    personalReminder: { type: String, default: '' }
  },
  status: {
    type: String,
    enum: ['Pending Approval', 'In Printing', 'Out for Delivery', 'Delivered'],
    default: 'Pending Approval'
  },
  statusTimeline: [{
    stage: String,
    updatedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);