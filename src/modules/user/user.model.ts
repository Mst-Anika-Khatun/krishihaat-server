import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "user" | "operator" | "admin";

export interface IUser extends Document {
  name: string;
  email: string;
  image?: string;
  role: UserRole;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified: boolean;
  emailVerified?: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: { type: String, default: "" },
    role: {
      type: String,
      enum: ["user", "operator", "admin"],
      default: "user",
    },
    phone: { type: String, default: "" },
    district: { type: String, default: "Dhaka" },
    address: { type: String, default: "" },
    farmName: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    collection: "user", // Shares BetterAuth's MongoDB 'user' collection
  }
);

export const User = mongoose.models.User || mongoose.model<IUser>("User", userSchema);
