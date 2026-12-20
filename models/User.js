const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['customer', 'photographer', 'admin'],
    default: 'customer'
  },
  isApproved: { type: Boolean, default: false },
  photographerDetails: {
    tier: { type: String, enum: ['Basic', 'Pro'], default: 'Basic' },
    badge: { type: String, default: '' },
    portfolioSlug: { type: String, default: '' },
    totalEarnings: { type: Number, default: 0 },
    totalPrintsSold: { type: Number, default: 0 }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);