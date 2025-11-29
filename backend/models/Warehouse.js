const mongoose = require('mongoose');

const warehouseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Warehouse name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Warehouse name must be at least 2 characters"],
    },

    locations: [
      {
        type: String,
        trim: true,
        minlength: [1, "Location name cannot be empty"],
      }
    ],
  },
  { timestamps: true }
);

// Ensures unique warehouse names
warehouseSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Warehouse', warehouseSchema);
