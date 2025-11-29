// backend/server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// --- middleware
app.use(express.json()); // IMPORTANT - enables req.body
app.use(cors({ origin: 'http://localhost:5173', credentials: true })); // adapt origin if needed

// --- route mounts (ensure these files exist)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/warehouses', require('./routes/warehouses'));
app.use('/api/products', require('./routes/products'));
app.use('/api/receipts', require('./routes/stock')); // adjust if your receipts route filename differs
// add other routes similarly

// --- simple health check
app.get('/health', (req, res) => res.json({ ok: true }));

// --- connect DB then start server
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ims_db';
mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log('MongoDB connected');
    const port = process.env.PORT || 4000;
    app.listen(port, () => console.log(`Server listening on ${port}`));
  })
  .catch(err => {
    console.error('DB connect error', err && err.stack ? err.stack : err);
    process.exit(1);
  });
