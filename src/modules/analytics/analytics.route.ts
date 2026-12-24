import { Router } from "express";
import {
  verifyToken,
  verifyOperator,
  verifyAdmin,
} from "../../middlewares/auth.middleware";
import { analyticsController } from "./analytics.controller";

export const operatorStatsRouter = Router();
export const adminStatsRouter = Router();

operatorStatsRouter.get(
  "/stats",
  verifyToken,
  verifyOperator,
  analyticsController.getOperatorStats
);

adminStatsRouter.get(
  "/stats",
  verifyToken,
  verifyAdmin,
  analyticsController.getAdminStats
);
