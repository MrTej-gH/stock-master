const mongoose = require('mongoose');

const stockQuantSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, "Product reference is required"],
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: [true, "Warehouse reference is required"],
    },

    location: {
      type: String,
      trim: true,
      default: "Main",
    },

    qty: {
      type: Number,
      default: 0,
      min: [0, "Quantity cannot be negative"],
    },
  },
  { timestamps: true }
);

// Prevent duplicate StockQuant for same product + warehouse + location
stockQuantSchema.index(
  { product: 1, warehouse: 1, location: 1 },
  { unique: true }
);

module.exports = mongoose.model("StockQuant", stockQuantSchema);
