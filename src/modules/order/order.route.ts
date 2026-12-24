import { Router } from "express";
import { verifyToken, verifyUser } from "../../middlewares/auth.middleware";
import { orderController } from "./order.controller";

export const orderRouter = Router();

orderRouter.post("/", verifyToken, verifyUser, orderController.createOrder);
orderRouter.get("/my", verifyToken, verifyUser, orderController.getMyOrders);
orderRouter.get(
  "/my/stats",
  verifyToken,
  verifyUser,
  orderController.getMyStats
);
orderRouter.get(
  "/by-tran/:tranId",
  verifyToken,
  verifyUser,
  orderController.getOrderByTranId
);
orderRouter.post(
  "/:id/review",
  verifyToken,
  verifyUser,
  orderController.submitReview
);
