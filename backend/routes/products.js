// backend/routes/products.js
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Product = require('../models/Product');
const { requireAuth } = require('../middleware/auth');

// Helpers
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const sanitizeString = (v) => (typeof v === 'string' ? v.trim() : v);

// GET /api/products
// Supports: ?q=search (name/sku/category), ?page=1&pageSize=50
router.get('/', async (req, res) => {
  try {
    const q = sanitizeString(req.query.q || '');
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize || '50', 10), 1), 500); // 1..500
    const skip = (page - 1) * pageSize;

    const filter = q
      ? {
          $or: [
            { name: { $regex: q, $options: 'i' } },
            { sku: { $regex: q, $options: 'i' } },
            { category: { $regex: q, $options: 'i' } },
          ],
        }
      : {};

    const [total, list] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter).sort({ name: 1 }).skip(skip).limit(pageSize).lean(),
    ]);

    return res.json({
      meta: { total, page, pageSize, pages: Math.ceil(total / pageSize) },
      data: list,
    });
  } catch (err) {
    console.error('GET /api/products error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid product ID' });

    const p = await Product.findById(id).lean();
    if (!p) return res.status(404).json({ error: 'Product not found' });
    return res.json(p);
  } catch (err) {
    console.error('GET /api/products/:id error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/products
// Protected: manager+ (change role if you want stricter control)
router.post('/', requireAuth({ role: 'manager' }), async (req, res) => {
  try {
    const name = sanitizeString(req.body.name);
    const sku = sanitizeString(req.body.sku);
    const category = sanitizeString(req.body.category);
    const reorderingRule = req.body.reorderingRule;

    if (!name || !category) {
      return res.status(400).json({ error: 'name and category are required' });
    }

    const doc = await Product.create({ name, sku: sku || undefined, category, reorderingRule });
    return res.status(201).json(doc);
  } catch (err) {
    console.error('POST /api/products error:', err);
    // Duplicate key (e.g., sku)
    if (err && err.code === 11000) {
      return res.status(400).json({ error: 'Duplicate field value', details: err.keyValue });
    }
    // Validation error
    if (err && err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation error', details: err.errors });
    }
    return res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/products/:id
// Protected: manager+
router.put('/:id', requireAuth({ role: 'manager' }), async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid product ID' });

    // Sanitize fields before update
    const updates = {};
    if (req.body.name !== undefined) updates.name = sanitizeString(req.body.name);
    if (req.body.sku !== undefined) updates.sku = sanitizeString(req.body.sku) || undefined;
    if (req.body.category !== undefined) updates.category = sanitizeString(req.body.category);
    if (req.body.reorderingRule !== undefined) updates.reorderingRule = req.body.reorderingRule;

    const p = await Product.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).select('-__v');
    if (!p) return res.status(404).json({ error: 'Product not found' });
    return res.json(p);
  } catch (err) {
    console.error('PUT /api/products/:id error:', err);
    if (err && err.code === 11000) {
      return res.status(400).json({ error: 'Duplicate field value', details: err.keyValue });
    }
    if (err && err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation error', details: err.errors });
    }
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/products/:id
// Protected: manager+
router.delete('/:id', requireAuth({ role: 'manager' }), async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ error: 'Invalid product ID' });

    // Optional: check for references (StockQuant, StockMove) before deleting.
    // If you want to prevent deletion when stock exists, implement checks here.

    const p = await Product.findByIdAndDelete(id);
    if (!p) return res.status(404).json({ error: 'Product not found' });
    return res.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/products/:id error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
