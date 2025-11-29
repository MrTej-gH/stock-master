// backend/routes/warehouses.js  (DEV debug version - shows full error)
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Warehouse = require('../models/Warehouse');

// Helper: validate ObjectId
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/warehouses
router.get('/', async (req, res) => {
  try {
    const list = await Warehouse.find().lean();
    return res.json(list);
  } catch (err) {
    console.error('GET /api/warehouses error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'Server error', message: err.message });
  }
});

/**
 * DEV: POST /api/warehouses
 * Temporarily public for debugging. Re-enable auth in production.
 * body: { name: "Main", locations: ["A1","A2"] }
 */
router.post('/', async (req, res) => {
  try {
    const { name, locations } = req.body || {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'name is required' });
    }

    const payload = {
      name: name.trim(),
      locations: Array.isArray(locations) ? locations.map((s) => String(s).trim()).filter(Boolean) : [],
    };

    const doc = await Warehouse.create(payload);
    return res.status(201).json(doc);
  } catch (err) {
    // **DEV: log full stack and return details in response**
    console.error('POST /api/warehouses error:', err && err.stack ? err.stack : err);
    // Provide helpful error mapping for common cases
    if (err && err.code === 11000) {
      return res.status(400).json({ error: 'Duplicate key', details: err.keyValue, message: err.message });
    }
    if (err && err.name === 'ValidationError') {
      const details = Object.keys(err.errors || {}).reduce((acc, k) => { acc[k] = err.errors[k].message; return acc; }, {});
      return res.status(400).json({ error: 'Validation error', details });
    }
    // Return stack for debugging (dev only)
    return res.status(500).json({ error: 'Internal Server Error', message: err.message, stack: err.stack });
  }
});

/**
 * Add/remove location (dev - no auth)
 */
router.post('/:id/add-location', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid warehouse id' });

    const { location } = req.body || {};
    if (!location || !String(location).trim()) return res.status(400).json({ error: 'location required' });

    const w = await Warehouse.findById(id);
    if (!w) return res.status(404).json({ error: 'Warehouse not found' });

    const loc = String(location).trim();
    if (!w.locations) w.locations = [];
    if (!w.locations.includes(loc)) {
      w.locations.push(loc);
      await w.save();
    }

    return res.json(w);
  } catch (err) {
    console.error('POST add-location error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'Server error', message: err.message });
  }
});

router.post('/:id/remove-location', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid warehouse id' });

    const { location } = req.body || {};
    if (!location || !String(location).trim()) return res.status(400).json({ error: 'location required' });

    const w = await Warehouse.findById(id);
    if (!w) return res.status(404).json({ error: 'Warehouse not found' });

    w.locations = (w.locations || []).filter((l) => l !== String(location).trim());
    await w.save();

    return res.json(w);
  } catch (err) {
    console.error('POST remove-location error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'Server error', message: err.message });
  }
});

module.exports = router;
