const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },

    sku: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },

    reorderingRule: {
      minQty: {
        type: Number,
        required: [true, "Minimum quantity is required"],
        min: [0, "minQty must be greater than or equal to 0"],
      },
      reorderQty: {
        type: Number,
        required: [true, "Reorder quantity is required"],
        min: [1, "reorderQty must be at least 1"],
      }
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
