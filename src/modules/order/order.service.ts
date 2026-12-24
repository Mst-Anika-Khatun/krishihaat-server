import mongoose from "mongoose";
import crypto from "crypto";
import { Order } from "./order.model";
import { Batch } from "../batch/batch.model";
import { IUser } from "../user/user.model";
import { paymentService } from "../payment/payment.service";
import { AppError } from "../../middlewares/error.middleware";

export const orderService = {
  async createPreOrder(
    buyer: IUser,
    payload: {
      batchId: string;
      quantityKg: number;
      buyerPhone: string;
      deliveryDistrict: string;
      deliveryAddress: string;
    }
  ) {
    if (!mongoose.Types.ObjectId.isValid(payload.batchId)) {
      throw new AppError("Invalid batch ID", 400);
    }

    const batch = await Batch.findById(payload.batchId);
    if (!batch) {
      throw new AppError("Harvest batch not found", 404);
    }

    if (batch.status !== "open") {
      throw new AppError("This harvest batch is no longer open for pre-orders", 400);
    }

    if (new Date(batch.harvestDate) <= new Date()) {
      throw new AppError("Pre-orders are closed because the harvest date has passed", 400);
    }

    const quantityKg = Number(payload.quantityKg);
    if (!Number.isInteger(quantityKg) || quantityKg <= 0) {
      throw new AppError("Quantity (kg) must be a positive whole number", 400);
    }

    if (quantityKg < batch.minOrderKg) {
      throw new AppError(
        `Minimum order for this batch is ${batch.minOrderKg} kg`,
        400
      );
    }

    if (quantityKg > batch.availableKg) {
      throw new AppError(
        batch.availableKg === 0
          ? "This harvest batch is sold out"
          : `Only ${batch.availableKg} kg available in this batch`,
        400
      );
    }

    if (!payload.buyerPhone?.trim() || !payload.deliveryAddress?.trim() || !payload.deliveryDistrict?.trim()) {
      throw new AppError("Phone, delivery district, and delivery address are required", 400);
    }

    // Server-side total calculation (never trusted from client)
    const totalAmount = quantityKg * batch.pricePerKg + batch.deliveryCharge;
    const tranId = `KH-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const order = await Order.create({
      batchId: batch._id,
      batchTitle: batch.title,
      cropName: batch.cropName,
      image: batch.image,
      harvestDate: batch.harvestDate,
      operatorEmail: batch.operatorEmail,
      farmName: batch.farmName,
      buyerName: buyer.name,
      buyerEmail: buyer.email.toLowerCase(),
      buyerPhone: payload.buyerPhone.trim(),
      deliveryAddress: payload.deliveryAddress.trim(),
      deliveryDistrict: payload.deliveryDistrict.trim(),
      quantityKg,
      pricePerKg: batch.pricePerKg,
      deliveryCharge: batch.deliveryCharge,
      totalAmount,
      status: "pending",
      paymentStatus: "unpaid",
      tranId,
    });

    const gatewayUrl = await paymentService.initiateSSLCommerz(order);

    return {
      order: order.toObject(),
      tranId,
      GatewayPageURL: gatewayUrl,
    };
  },

  async listBuyerOrders(buyerEmail: string, status?: string) {
    const query: Record<string, unknown> = {
      buyerEmail: buyerEmail.toLowerCase(),
    };
    if (
      status &&
      ["pending", "confirmed", "dispatched", "delivered", "failed", "cancelled"].includes(
        status
      )
    ) {
      query.status = status;
    }
    return Order.find(query).sort({ createdAt: -1 }).lean();
  },

  async getBuyerOrderByTranId(buyerEmail: string, tranId: string) {
    const order = await Order.findOne({
      tranId,
      buyerEmail: buyerEmail.toLowerCase(),
    }).lean();
    if (!order) {
      throw new AppError("Order not found", 404);
    }
    return order;
  },

  async getBuyerStats(buyerEmail: string) {
    const email = buyerEmail.toLowerCase();
    const [stats] = await Order.aggregate([
      { $match: { buyerEmail: email } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          activeOrders: {
            $sum: {
              $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0],
            },
          },
          totalKgPurchased: {
            $sum: {
              $cond: [
                { $in: ["$status", ["confirmed", "dispatched", "delivered"]] },
                "$quantityKg",
                0,
              ],
            },
          },
          totalSpent: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0],
            },
          },
        },
      },
    ]);

    return {
      totalOrders: stats?.totalOrders || 0,
      activeOrders: stats?.activeOrders || 0,
      totalKgPurchased: stats?.totalKgPurchased || 0,
      totalSpent: stats?.totalSpent || 0,
    };
  },

  async submitOrderReview(
    buyerEmail: string,
    orderId: string,
    payload: { rating: number; review?: string }
  ) {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      throw new AppError("Invalid order ID", 400);
    }

    const order = await Order.findOne({
      _id: orderId,
      buyerEmail: buyerEmail.toLowerCase(),
    });
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.status !== "delivered") {
      throw new AppError("You can only rate and review a delivered order", 400);
    }

    const rating = Number(payload.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError("Rating must be a whole number between 1 and 5", 400);
    }

    order.rating = rating;
    order.review = (payload.review || "").trim().slice(0, 400);
    order.reviewedAt = new Date();
    await order.save();

    // Recompute farm average rating across all reviewed orders for this operator and update their batches
    const [farmAgg] = await Order.aggregate([
      {
        $match: {
          operatorEmail: order.operatorEmail,
          rating: { $gte: 1, $lte: 5 },
        },
      },
      {
        $group: {
          _id: null,
          avg: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]);

    const ratingAvg = farmAgg ? Math.round(farmAgg.avg * 10) / 10 : rating;
    const ratingCount = farmAgg ? farmAgg.count : 1;

    await Batch.updateMany(
      { operatorEmail: order.operatorEmail },
      { $set: { ratingAvg, ratingCount } }
    );

    return order.toObject();
  },
};
