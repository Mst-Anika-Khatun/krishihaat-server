import mongoose from "mongoose";
import { Crop } from "./crop.model";
import { Batch } from "../batch/batch.model";
import { AppError } from "../../middlewares/error.middleware";
import { CROP_CATEGORIES } from "../../constants/districts";

export const cropService = {
  async listCrops(activeOnly = false) {
    const query = activeOnly ? { isActive: true } : {};
    return Crop.find(query).sort({ createdAt: -1 }).lean();
  },

  async createCrop(payload: {
    name: string;
    category: string;
    image: string;
    season: string;
    description: string;
    isActive?: boolean;
  }) {
    if (!payload.name?.trim()) throw new AppError("Crop name is required", 400);
    if (!CROP_CATEGORIES.includes(payload.category as (typeof CROP_CATEGORIES)[number])) {
      throw new AppError("Invalid crop category", 400);
    }
    if (!payload.image?.trim()) throw new AppError("Crop image URL is required", 400);
    if (!payload.season?.trim()) throw new AppError("Crop season is required", 400);
    if (!payload.description?.trim()) {
      throw new AppError("Crop description is required", 400);
    }

    const crop = await Crop.create({
      name: payload.name.trim(),
      category: payload.category,
      image: payload.image.trim(),
      season: payload.season.trim(),
      description: payload.description.trim(),
      isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
    });

    return crop.toObject();
  },

  async updateCrop(
    id: string,
    payload: {
      name?: string;
      category?: string;
      image?: string;
      season?: string;
      description?: string;
      isActive?: boolean;
    }
  ) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid crop ID", 400);
    }

    const crop = await Crop.findById(id);
    if (!crop) throw new AppError("Crop not found", 404);

    if (payload.name !== undefined) crop.name = payload.name.trim();
    if (payload.category !== undefined) {
      if (!CROP_CATEGORIES.includes(payload.category as (typeof CROP_CATEGORIES)[number])) {
        throw new AppError("Invalid crop category", 400);
      }
      crop.category = payload.category as typeof crop.category;
    }
    if (payload.image !== undefined) crop.image = payload.image.trim();
    if (payload.season !== undefined) crop.season = payload.season.trim();
    if (payload.description !== undefined) crop.description = payload.description.trim();
    if (payload.isActive !== undefined) crop.isActive = Boolean(payload.isActive);

    await crop.save();
    return crop.toObject();
  },

  async deleteCrop(id: string) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid crop ID", 400);
    }

    const crop = await Crop.findById(id);
    if (!crop) throw new AppError("Crop not found", 404);

    const usedInBatch = await Batch.exists({ cropId: crop._id });
    if (usedInBatch) {
      throw new AppError(
        "This crop is used by existing harvest batches and cannot be deleted. Deactivate it instead.",
        400
      );
    }

    await Crop.findByIdAndDelete(id);
    return { deletedId: id };
  },
};
