const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const StockMove = require('../models/StockMove');
const StockQuant = require('../models/StockQuant');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');

// GET /api/kpis → Inventory Dashboard KPIs
router.get('/kpis', async (req, res) => {
  try {
    const [
      totalProducts,
      totalWarehouses,
      totalStockQty,
      lowStockProducts,
      pendingReceipts,
      pendingDeliveries,
      pendingMoves,
      internalMoves,
      adjustmentMoves,
    ] = await Promise.all([
      // 1. Total products
      Product.countDocuments(),

      // 2. Warehouses count
      Warehouse.countDocuments(),

      // 3. Total quantity across all StockQuants
      StockQuant.aggregate([
        { $group: { _id: null, total: { $sum: '$qty' } } },
      ]),

      // 4. Low stock items based on minQty from Product.reorderingRule
      Product.aggregate([
        {
          $lookup: {
            from: 'stockquants',
            localField: '_id',
            foreignField: 'product',
            as: 'stock',
          },
        },
        { $unwind: { path: '$stock', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            name: 1,
            sku: 1,
            category: 1,
            minQty: '$reorderingRule.minQty',
            qty: '$stock.qty',
          },
        },
        { $match: { $expr: { $lt: ['$qty', '$minQty'] } } },
        { $count: 'count' },
      ]),

      // 5. Pending receipts
      StockMove.countDocuments({
        moveType: 'receipt',
        status: { $in: ['draft', 'waiting', 'ready'] },
      }),

      // 6. Pending deliveries
      StockMove.countDocuments({
        moveType: 'delivery',
        status: { $in: ['draft', 'waiting', 'ready'] },
      }),

      // 7. Pending all moves
      StockMove.countDocuments({
        status: { $in: ['draft', 'waiting', 'ready'] },
      }),

      // 8. Internal moves
      StockMove.countDocuments({ moveType: 'internal' }),

      // 9. Adjustment moves
      StockMove.countDocuments({ moveType: 'adjustment' }),
    ]);

    return res.json({
      totalProducts,
      totalWarehouses,
      totalStockQty: totalStockQty[0]?.total || 0,
      lowStock: lowStockProducts[0]?.count || 0,
      pendingReceipts,
      pendingDeliveries,
      pendingMoves,
      internalMoves,
      adjustmentMoves,
    });
  } catch (err) {
    console.error('KPI error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
