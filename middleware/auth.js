const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Authentication token required.' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'tarikh_cse242_super_secret_2026');
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'User account not found.' });

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin privileges required.' });
  }
  next();
};

const requireVerifiedPhotographer = (req, res, next) => {
  if (!req.user || req.user.role !== 'photographer' || !req.user.isApproved) {
    return res.status(403).json({
      message: 'Verified photographer access required. Awaiting admin phone verification.'
    });
  }
  next();
};

module.exports = { authMiddleware, requireAdmin, requireVerifiedPhotographer };