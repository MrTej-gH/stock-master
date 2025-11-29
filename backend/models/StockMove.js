const mongoose = require('mongoose');

const stockMoveSchema = new mongoose.Schema(
  {
    moveType: {
      type: String,
      enum: ['receipt', 'delivery', 'internal', 'adjustment'],
      required: [true, "Move type is required"],
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, "Product reference is required"],
    },

    qty: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be greater than 0"],
    },

    fromWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      // required: depends on moveType logic (can be optional)
    },

    toWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      // required: depends on moveType logic (can be optional)
    },

    status: {
      type: String,
      enum: ['draft', 'waiting', 'ready', 'done', 'canceled'],
      default: 'draft',
    },

    note: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StockMove', stockMoveSchema);
