import { Router } from "express";
import {
  verifyToken,
  verifyOperator,
  verifyVerifiedOperator,
  verifyAdmin,
} from "../../middlewares/auth.middleware";
import { batchController } from "./batch.controller";

export const batchRouter = Router();
export const adminBatchRouter = Router();

batchRouter.get("/", batchController.getPublicBatches);
batchRouter.get(
  "/operator/my",
  verifyToken,
  verifyOperator,
  batchController.getMyBatches
);
batchRouter.get("/:id", batchController.getBatchById);
batchRouter.post(
  "/",
  verifyToken,
  verifyVerifiedOperator,
  batchController.createBatch
);
batchRouter.patch(
  "/:id",
  verifyToken,
  verifyVerifiedOperator,
  batchController.updateBatch
);
batchRouter.delete(
  "/:id",
  verifyToken,
  verifyOperator,
  batchController.deleteBatch
);
batchRouter.patch(
  "/:id/status",
  verifyToken,
  verifyOperator,
  batchController.updateBatchStatus
);
batchRouter.get(
  "/:id/orders",
  verifyToken,
  verifyOperator,
  batchController.getBatchOrders
);

adminBatchRouter.get(
  "/",
  verifyToken,
  verifyAdmin,
  batchController.getAdminBatches
);
