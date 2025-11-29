// backend/routes/admin.js
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

/**
 * Helper to validate ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * GET /admin/users
 * List all users (admin only)
 */
router.get('/users', requireAuth({ role: 'admin' }), async (req, res) => {
  try {
    const users = await User.find()
      .select('-passwordHash -resetOtpHash -resetOtpExpires')
      .lean();
    return res.json(users);
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

/**
 * PUT /admin/users/:id/role
 * Update a user's role (admin only)
 */
router.put('/users/:id/role', requireAuth({ role: 'admin' }), async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid user ID' });

    const allowed = ['admin', 'manager', 'staff'];
    if (!allowed.includes(role)) return res.status(400).json({ error: 'Invalid role' });

    // Prevent demoting the last admin (optional) or other business rules can be added here.

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select('-passwordHash -resetOtpHash -resetOtpExpires');

    if (!user) return res.status(404).json({ error: 'User not found' });

    return res.json(user);
  } catch (err) {
    console.error('Update role error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

/**
 * DELETE /admin/users/:id
 * Delete a user (admin only)
 */
router.delete('/users/:id', requireAuth({ role: 'admin' }), async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid user ID' });

    // Prevent admin from deleting their own account accidentally
    if (req.user && req.user._id && req.user._id.toString() === id) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) return res.status(404).json({ error: 'User not found' });

    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
