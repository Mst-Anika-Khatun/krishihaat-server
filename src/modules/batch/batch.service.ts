import mongoose from "mongoose";
import { Batch, BatchStatus, IBatch } from "./batch.model";
import { Crop } from "../crop/crop.model";
import { Order } from "../order/order.model";
import { IUser } from "../user/user.model";
import { AppError } from "../../middlewares/error.middleware";

export const batchService = {
  async listPublicBatches(params: {
    search?: string;
    category?: string;
    district?: string;
    sort?: string;
    page?: number;
    limit?: number;
    featured?: boolean;
  }) {
    const query: Record<string, unknown> = { status: "open" };

    if (params.featured) {
      query.availableKg = { $gt: 0 };
      const batches = await Batch.find(query)
        .sort({ createdAt: -1 })
        .limit(6)
        .lean();
      return {
        batches,
        total: batches.length,
        page: 1,
        totalPages: 1,
      };
    }

    if (params.search && params.search.trim()) {
      const regex = new RegExp(params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ title: regex }, { cropName: regex }];
    }

    if (params.category && params.category !== "all") {
      query.category = params.category;
    }

    if (params.district && params.district !== "all") {
      query.district = params.district;
    }

    let sortBy: Record<string, 1 | -1> = { createdAt: -1 };
    if (params.sort === "price-asc") sortBy = { pricePerKg: 1 };
    else if (params.sort === "price-desc") sortBy = { pricePerKg: -1 };
    else if (params.sort === "harvest-asc") sortBy = { harvestDate: 1 };

    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.limit) || 9));

    const [batches, total] = await Promise.all([
      Batch.find(query)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Batch.countDocuments(query),
    ]);

    return {
      batches,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async getBatchById(id: string) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Batch not found", 404);
    }
    const batch = await Batch.findById(id).lean<IBatch>();
    if (!batch) {
      throw new AppError("Batch not found", 404);
    }
    const reviews = await Order.find({
      operatorEmail: batch.operatorEmail,
      rating: { $gte: 1, $lte: 5 },
    })
      .select("buyerName cropName rating review reviewedAt")
      .sort({ reviewedAt: -1 })
      .limit(8)
      .lean();

    return { ...batch, reviews };
  },

  async listOperatorBatches(operatorEmail: string) {
    const batches = await Batch.find({
      operatorEmail: operatorEmail.toLowerCase(),
    })
      .sort({ createdAt: -1 })
      .lean();

    const batchIds = batches.map((b) => b._id);
    const confirmedCounts = await Order.aggregate([
      {
        $match: {
          batchId: { $in: batchIds },
          status: { $in: ["confirmed", "dispatched", "delivered"] },
        },
      },
      {
        $group: {
          _id: "$batchId",
          confirmedOrdersCount: { $sum: 1 },
        },
      },
    ]);

    const countMap = new Map(
      confirmedCounts.map((c) => [String(c._id), c.confirmedOrdersCount as number])
    );

    return batches.map((b) => ({
      ...b,
      soldKg: b.totalKg - b.availableKg,
      confirmedOrdersCount: countMap.get(String(b._id)) || 0,
    }));
  },

  async createBatch(
    operator: IUser,
    payload: {
      cropId: string;
      title: string;
      description: string;
      image: string;
      district: string;
      harvestDate: string;
      totalKg: number;
      pricePerKg: number;
      minOrderKg: number;
      deliveryCharge: number;
    }
  ) {
    if (!operator.isVerified) {
      throw new AppError("Your account is waiting for admin verification.", 403);
    }

    if (!mongoose.Types.ObjectId.isValid(payload.cropId)) {
      throw new AppError("Invalid crop selected", 400);
    }

    const crop = await Crop.findById(payload.cropId);
    if (!crop || !crop.isActive) {
      throw new AppError("Selected crop is not available or inactive", 400);
    }

    const harvestDate = new Date(payload.harvestDate);
    if (isNaN(harvestDate.getTime()) || harvestDate <= new Date()) {
      throw new AppError("Harvest date must be a valid future date", 400);
    }

    const totalKg = Number(payload.totalKg);
    const pricePerKg = Number(payload.pricePerKg);
    const minOrderKg = Number(payload.minOrderKg);
    const deliveryCharge = Number(payload.deliveryCharge);

    if (
      !Number.isFinite(totalKg) ||
      totalKg <= 0 ||
      !Number.isFinite(pricePerKg) ||
      pricePerKg <= 0 ||
      !Number.isFinite(minOrderKg) ||
      minOrderKg <= 0 ||
      !Number.isFinite(deliveryCharge) ||
      deliveryCharge < 0
    ) {
      throw new AppError("All numeric quantities and prices must be positive", 400);
    }

    if (minOrderKg > totalKg) {
      throw new AppError("Minimum order cannot exceed total harvest kg", 400);
    }

    const batch = await Batch.create({
      cropId: crop._id,
      cropName: crop.name,
      category: crop.category,
      title: payload.title.trim(),
      description: payload.description.trim(),
      image: payload.image?.trim() || crop.image,
      district: payload.district.trim(),
      harvestDate,
      totalKg,
      availableKg: totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
      status: "open",
      operatorName: operator.name,
      operatorEmail: operator.email.toLowerCase(),
      farmName: operator.farmName || `${operator.name}'s Farm`,
    });

    return batch.toObject();
  },

  async updateBatch(
    batchId: string,
    operatorEmail: string,
    payload: {
      title?: string;
      description?: string;
      image?: string;
      district?: string;
      harvestDate?: string;
      totalKg?: number;
      pricePerKg?: number;
      minOrderKg?: number;
      deliveryCharge?: number;
    }
  ) {
    if (!mongoose.Types.ObjectId.isValid(batchId)) {
      throw new AppError("Batch not found", 404);
    }

    const batch = await Batch.findOne({
      _id: batchId,
      operatorEmail: operatorEmail.toLowerCase(),
    });
    if (!batch) {
      throw new AppError("Batch not found or not owned by you", 404);
    }

    if (batch.status !== "open") {
      throw new AppError("Only open batches can be edited", 400);
    }

    const soldKg = batch.totalKg - batch.availableKg;

    if (payload.totalKg !== undefined) {
      const newTotalKg = Number(payload.totalKg);
      if (!Number.isFinite(newTotalKg) || newTotalKg < soldKg || newTotalKg <= 0) {
        throw new AppError(
          `Total kg cannot be set lower than already sold kg (${soldKg} kg)`,
          400
        );
      }
      batch.totalKg = newTotalKg;
      batch.availableKg = newTotalKg - soldKg;
    }

    if (payload.title !== undefined) batch.title = payload.title.trim();
    if (payload.description !== undefined) batch.description = payload.description.trim();
    if (payload.image !== undefined) batch.image = payload.image.trim();
    if (payload.district !== undefined) batch.district = payload.district.trim();

    if (payload.harvestDate !== undefined) {
      const newDate = new Date(payload.harvestDate);
      if (isNaN(newDate.getTime()) || newDate <= new Date()) {
        throw new AppError("Harvest date must be a valid future date", 400);
      }
      batch.harvestDate = newDate;
    }

    if (payload.pricePerKg !== undefined) {
      const p = Number(payload.pricePerKg);
      if (!Number.isFinite(p) || p <= 0) {
        throw new AppError("Price per kg must be positive", 400);
      }
      batch.pricePerKg = p;
    }

    if (payload.minOrderKg !== undefined) {
      const m = Number(payload.minOrderKg);
      if (!Number.isFinite(m) || m <= 0 || m > batch.totalKg) {
        throw new AppError("Minimum order must be positive and not exceed total kg", 400);
      }
      batch.minOrderKg = m;
    }

    if (payload.deliveryCharge !== undefined) {
      const d = Number(payload.deliveryCharge);
      if (!Number.isFinite(d) || d < 0) {
        throw new AppError("Delivery charge cannot be negative", 400);
      }
      batch.deliveryCharge = d;
    }

    await batch.save();
    return batch.toObject();
  },

  async deleteBatch(batchId: string, operatorEmail: string) {
    if (!mongoose.Types.ObjectId.isValid(batchId)) {
      throw new AppError("Batch not found", 404);
    }

    const batch = await Batch.findOne({
      _id: batchId,
      operatorEmail: operatorEmail.toLowerCase(),
    });
    if (!batch) {
      throw new AppError("Batch not found or not owned by you", 404);
    }

    const hasConfirmedOrders = await Order.exists({
      batchId: batch._id,
      status: { $in: ["confirmed", "dispatched", "delivered"] },
    });

    if (hasConfirmedOrders) {
      throw new AppError(
        "Cannot delete a batch that has confirmed orders. You may cancel it instead.",
        400
      );
    }

    await Batch.findByIdAndDelete(batch._id);
    return { deletedId: batchId };
  },

  async updateBatchStatus(
    batchId: string,
    operatorEmail: string,
    nextStatus: BatchStatus
  ) {
    if (!mongoose.Types.ObjectId.isValid(batchId)) {
      throw new AppError("Batch not found", 404);
    }

    const batch = await Batch.findOne({
      _id: batchId,
      operatorEmail: operatorEmail.toLowerCase(),
    });
    if (!batch) {
      throw new AppError("Batch not found or not owned by you", 404);
    }

    const current = batch.status;
    const isValidTransition =
      (current === "open" && nextStatus === "dispatched") ||
      (current === "open" && nextStatus === "cancelled") ||
      (current === "dispatched" && nextStatus === "delivered");

    if (!isValidTransition) {
      throw new AppError(
        `Invalid status transition from '${current}' to '${nextStatus}'`,
        400
      );
    }

    batch.status = nextStatus;
    await batch.save();

    if (nextStatus === "dispatched") {
      await Order.updateMany(
        { batchId: batch._id, status: "confirmed" },
        { $set: { status: "dispatched" } }
      );
    } else if (nextStatus === "delivered") {
      await Order.updateMany(
        { batchId: batch._id, status: "dispatched" },
        { $set: { status: "delivered" } }
      );
    } else if (nextStatus === "cancelled") {
      await Order.updateMany(
        { batchId: batch._id, status: "confirmed" },
        { $set: { status: "cancelled", paymentStatus: "refund_pending" } }
      );
    }

    return batch.toObject();
  },

  async getBatchOrdersForOperator(batchId: string, operatorEmail: string) {
    if (!mongoose.Types.ObjectId.isValid(batchId)) {
      throw new AppError("Batch not found", 404);
    }

    const batch = await Batch.findOne({
      _id: batchId,
      operatorEmail: operatorEmail.toLowerCase(),
    }).lean<IBatch>();

    if (!batch) {
      throw new AppError("Batch not found or not owned by you", 404);
    }

    const orders = await Order.find({ batchId: batch._id })
      .sort({ createdAt: -1 })
      .lean();

    const paidOrders = orders.filter(
      (o) =>
        o.paymentStatus === "paid" ||
        ["confirmed", "dispatched", "delivered"].includes(o.status)
    );

    const summary = {
      totalOrders: orders.length,
      confirmedOrders: paidOrders.length,
      totalKgSold: batch.totalKg - batch.availableKg,
      kgLeft: batch.availableKg,
      revenue: paidOrders.reduce((acc, o) => acc + o.totalAmount, 0),
    };

    return { batch, orders, summary };
  },

  async listAllBatchesForAdmin(status?: string) {
    const query: Record<string, unknown> = {};
    if (status && ["open", "dispatched", "delivered", "cancelled"].includes(status)) {
      query.status = status;
    }
    const batches = await Batch.find(query).sort({ createdAt: -1 }).lean();
    return batches.map((b) => ({
      ...b,
      soldKg: b.totalKg - b.availableKg,
    }));
  },
};
