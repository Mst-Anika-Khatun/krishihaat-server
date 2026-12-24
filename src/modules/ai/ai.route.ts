import { Router } from "express";
import {
  verifyToken,
  verifyUser,
  verifyOperator,
} from "../../middlewares/auth.middleware";
import { aiController } from "./ai.controller";

export const aiRouter = Router();

aiRouter.post("/assistant", verifyToken, verifyUser, aiController.assistant);
aiRouter.post("/crop-tips", verifyToken, verifyUser, aiController.cropTips);
aiRouter.post(
  "/batch-description",
  verifyToken,
  verifyOperator,
  aiController.batchDescription
);
