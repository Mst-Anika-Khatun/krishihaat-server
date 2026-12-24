import { User } from "../user/user.model";
import { Batch } from "../batch/batch.model";
import { Payment } from "../payment/payment.model";
import { Order } from "../order/order.model";

export const analyticsService = {
  async getOperatorStats(operatorEmail: string) {
    const email = operatorEmail.toLowerCase();

    const [batchAgg, revenueAgg] = await Promise.all([
      Batch.aggregate([
        { $match: { operatorEmail: email } },
        {
          $group: {
            _id: null,
            totalBatches: { $sum: 1 },
            openBatches: {
              $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
            },
            totalKgSold: {
              $sum: { $subtract: ["$totalKg", "$availableKg"] },
            },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { operatorEmail: email, status: "VALID" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    return {
      totalBatches: batchAgg[0]?.totalBatches || 0,
      openBatches: batchAgg[0]?.openBatches || 0,
      totalKgSold: batchAgg[0]?.totalKgSold || 0,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    };
  },

  async getAdminStats() {
    const [userAgg, batchCount, revenueAgg, revenueByCategory, ordersByMonth] =
      await Promise.all([
        User.aggregate([
          {
            $group: {
              _id: null,
              totalUsers: {
                $sum: { $cond: [{ $eq: ["$role", "user"] }, 1, 0] },
              },
              totalOperators: {
                $sum: { $cond: [{ $eq: ["$role", "operator"] }, 1, 0] },
              },
              pendingOperators: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$role", "operator"] },
                        { $ne: ["$isVerified", true] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ]),
        Batch.countDocuments(),
        Payment.aggregate([
          { $match: { status: "VALID" } },
          { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
        ]),
        Payment.aggregate([
          { $match: { status: "VALID" } },
          {
            $lookup: {
              from: "batches",
              localField: "batchId",
              foreignField: "_id",
              as: "batch",
            },
          },
          { $unwind: { path: "$batch", preserveNullAndEmptyArrays: true } },
          {
            $group: {
              _id: { $ifNull: ["$batch.category", "Other"] },
              revenue: { $sum: "$amount" },
              transactions: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1 } },
          {
            $project: {
              _id: 0,
              category: "$_id",
              revenue: 1,
              transactions: 1,
            },
          },
        ]),
        Order.aggregate([
          {
            $match: {
              status: { $in: ["confirmed", "dispatched", "delivered"] },
            },
          },
          {
            $group: {
              _id: {
                year: { $year: "$createdAt" },
                month: { $month: "$createdAt" },
              },
              orders: { $sum: 1 },
              kgSold: { $sum: "$quantityKg" },
              revenue: { $sum: "$totalAmount" },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
          { $limit: 12 },
        ]),
      ]);

    return {
      totalUsers: userAgg[0]?.totalUsers || 0,
      totalOperators: userAgg[0]?.totalOperators || 0,
      pendingOperators: userAgg[0]?.pendingOperators || 0,
      totalBatches: batchCount,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      revenueByCategory,
      ordersByMonth: ordersByMonth.map((m) => ({
        month: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
        orders: m.orders,
        kgSold: m.kgSold,
        revenue: m.revenue,
      })),
    };
  },
};
