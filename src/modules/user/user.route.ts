import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.middleware";
import { userController } from "./user.controller";

export const userRouter = Router();
export const adminUserRouter = Router();

userRouter.post("/jwt", userController.issueJwt);
userRouter.get("/me", verifyToken, userController.getMe);
userRouter.patch("/profile", verifyToken, userController.updateProfile);

adminUserRouter.get("/", verifyToken, verifyAdmin, userController.getAdminUsers);
adminUserRouter.patch(
  "/:id/verify",
  verifyToken,
  verifyAdmin,
  userController.verifyOperator
);
