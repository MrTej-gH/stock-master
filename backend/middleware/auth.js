// middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function requireAuth(opts = {}) {
  return async (req, res, next) => {
    try {
      const header = req.headers.authorization || '';
      if (!header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
      }

      const token = header.split(' ')[1];

      if (!process.env.JWT_SECRET) {
        console.error('ERROR: JWT_SECRET missing in environment');
        return res.status(500).json({ error: 'Server misconfiguration: JWT secret missing' });
      }

      let payload;
      try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        if (err.name === 'TokenExpiredError') {
          return res.status(401).json({ error: 'Token expired' });
        }
        return res.status(401).json({ error: 'Invalid token' });
      }

      const user = await User.findById(payload.id)
        .select('-passwordHash -resetOtpHash -resetOtpExpires')
        .lean();

      if (!user) return res.status(401).json({ error: 'Unauthorized: User not found' });

      req.user = user;

      // --- Role checking ---
      if (opts.role) {
        const requiredRoles = Array.isArray(opts.role) ? opts.role : [opts.role];
        const userRole = user.role;

        const isAllowed =
          requiredRoles.includes(userRole) ||
          (userRole === 'admin' && requiredRoles.includes('manager'));

        if (!isAllowed) {
          return res.status(403).json({ error: 'Forbidden: Access denied' });
        }
      }

      return next();
    } catch (err) {
      console.error('requireAuth error:', err);
      return res.status(500).json({ error: 'server error' });
    }
  };
}

module.exports = { requireAuth };
