import mongoose, { Schema, Document } from "mongoose";
import { CROP_CATEGORIES, CropCategory } from "../../constants/districts";

export interface ICrop extends Document {
  name: string;
  category: CropCategory;
  image: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
}

const cropSchema = new Schema<ICrop>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: {
      type: String,
      enum: CROP_CATEGORIES,
      required: true,
    },
    image: { type: String, required: true, trim: true },
    season: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "crops",
  }
);

export const Crop = mongoose.models.Crop || mongoose.model<ICrop>("Crop", cropSchema);
