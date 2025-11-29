// backend/db.js
const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ims_db';

  // Mongoose options are already optimized by default in v7+,
  // so we do NOT need useNewUrlParser or useUnifiedTopology
  const options = {
    // retryWrites: true, // optional
    autoIndex: true,     // recommended for development (disable in prod for performance)
  };

  try {
    await mongoose.connect(uri, options);

    console.log('✅ MongoDB connected:', uri);

    // Optional: Log connection state changes
    mongoose.connection.on('connected', () => {
      console.log('🔌 Mongoose reconnected');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  Mongoose disconnected');
    });

  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
