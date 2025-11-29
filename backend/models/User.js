const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },

    passwordHash: {
      type: String,
      required: [true, "Password hash required"],
    },

    role: {
      type: String,
      enum: ['admin', 'manager', 'staff'],
      default: 'manager',
    },

    resetOtpHash: {
      type: String,
      default: null,
    },

    resetOtpExpires: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Index for faster login + avoiding dupes
userSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);
