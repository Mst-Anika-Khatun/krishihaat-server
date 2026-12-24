import { Request, Response, NextFunction } from "express";
import { getAuth, getBetterAuthNodeHelpers } from "../../config/auth";
import { signAuthToken } from "../../middlewares/auth.middleware";
import { userService } from "./user.service";

export const userController = {
  async issueJwt(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = getAuth();
      const { fromNodeHeaders } = await getBetterAuthNodeHelpers();
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session || !session.user?.email) {
        res.status(401).json({
          success: false,
          message: "No active session found",
        });
        return;
      }

      const dbUser = await userService.getByEmail(session.user.email);
      const token = signAuthToken({
        id: String(dbUser._id),
        email: dbUser.email,
        role: dbUser.role,
      });

      res.json({
        success: true,
        token,
        user: dbUser,
      });
    } catch (error) {
      next(error);
    }
  },

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.getByEmail(req.user!.email);
      res.json({ success: true, user });
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.updateProfile(req.user!.email, req.body);
      res.json({
        success: true,
        message: "Profile updated successfully",
        user,
      });
    } catch (error) {
      next(error);
    }
  },

  async getAdminUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const role = typeof req.query.role === "string" ? req.query.role : undefined;
      const users = await userService.listAllUsers(role);
      res.json({ success: true, users });
    } catch (error) {
      next(error);
    }
  },

  async verifyOperator(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { isVerified } = req.body;
      const user = await userService.setOperatorVerification(
        String(id),
        Boolean(isVerified)
      );
      res.json({
        success: true,
        message: user.isVerified
          ? "Operator verified successfully"
          : "Operator verification revoked",
        user,
      });
    } catch (error) {
      next(error);
    }
  },
};
