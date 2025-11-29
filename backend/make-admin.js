// backend/make-admin.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function makeAdmin() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ims_db';

  try {
    // Connect to DB (Mongoose 7+ → no deprecated options needed)
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    const emailArg = process.argv[2];
    if (!emailArg) {
      console.error('❌ Usage: node make-admin.js user@example.com');
      return process.exit(1);
    }

    const email = emailArg.trim().toLowerCase();

    let user = await User.findOne({ email });

    if (!user) {
      console.error(`❌ User not found: ${email}`);
      return process.exit(1);
    }

    // Update role
    user.role = 'admin';
    await user.save();

    console.log(`✅ User "${user.email}" is now an admin.`);
    return process.exit(0);

  } catch (err) {
    console.error('❌ Error:', err.message || err);
    return process.exit(1);
  }
}

makeAdmin();
