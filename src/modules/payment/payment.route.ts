import { Router } from "express";
import {
  verifyToken,
  verifyUser,
  verifyAdmin,
} from "../../middlewares/auth.middleware";
import { paymentController } from "./payment.controller";

export const paymentCallbackRouter = Router();
export const paymentsRouter = Router();
export const adminPaymentRouter = Router();

// SSLCommerz server callbacks
paymentCallbackRouter.post("/success/:tranId", paymentController.successCallback);
paymentCallbackRouter.post("/fail/:tranId", paymentController.failCallback);
paymentCallbackRouter.post("/cancel/:tranId", paymentController.cancelCallback);
paymentCallbackRouter.post("/ipn", paymentController.ipnCallback);

// Buyer payment history
paymentsRouter.get("/my", verifyToken, verifyUser, paymentController.getMyPayments);

// Admin transactions
adminPaymentRouter.get(
  "/",
  verifyToken,
  verifyAdmin,
  paymentController.getAdminPayments
);
