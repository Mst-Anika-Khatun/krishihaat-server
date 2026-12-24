import { User, IUser } from "./user.model";
import { AppError } from "../../middlewares/error.middleware";

export const userService = {
  async getByEmail(email: string) {
    const user = await User.findOne({ email: email.toLowerCase() }).lean<IUser>();
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return user;
  },

  async updateProfile(
    email: string,
    payload: {
      name?: string;
      image?: string;
      phone?: string;
      district?: string;
      address?: string;
      farmName?: string;
    }
  ) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (typeof payload.name === "string" && payload.name.trim()) {
      user.name = payload.name.trim();
    }
    if (typeof payload.image === "string") {
      user.image = payload.image.trim();
    }
    if (typeof payload.phone === "string") {
      user.phone = payload.phone.trim();
    }
    if (typeof payload.district === "string" && payload.district.trim()) {
      user.district = payload.district.trim();
    }
    if (typeof payload.address === "string") {
      user.address = payload.address.trim();
    }
    if (user.role === "operator" && typeof payload.farmName === "string") {
      user.farmName = payload.farmName.trim();
    }

    await user.save();
    return user.toObject();
  },

  async listAllUsers(role?: string) {
    const query: Record<string, unknown> = {};
    if (role && ["user", "operator", "admin"].includes(role)) {
      query.role = role;
    }
    return User.find(query).sort({ createdAt: -1 }).lean();
  },

  async setOperatorVerification(userId: string, isVerified: boolean) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }
    if (user.role !== "operator") {
      throw new AppError("Only operator accounts can be verified or unverified", 400);
    }
    user.isVerified = Boolean(isVerified);
    await user.save();
    return user.toObject();
  },
};
