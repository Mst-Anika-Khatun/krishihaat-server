import { Request, Response, NextFunction } from "express";
import { paymentService } from "./payment.service";

export const paymentController = {
  async successCallback(req: Request, res: Response, next: NextFunction) {
    try {
      const redirectUrl = await paymentService.handleSuccessCallback(
        String(req.params.tranId),
        (req.body || {}) as Record<string, string>
      );
      res.redirect(303, redirectUrl);
    } catch (error) {
      next(error);
    }
  },

  async failCallback(req: Request, res: Response, next: NextFunction) {
    try {
      const redirectUrl = await paymentService.handleFailOrCancelCallback(
        String(req.params.tranId),
        "FAILED",
        (req.body || {}) as Record<string, string>
      );
      res.redirect(303, redirectUrl);
    } catch (error) {
      next(error);
    }
  },

  async cancelCallback(req: Request, res: Response, next: NextFunction) {
    try {
      const redirectUrl = await paymentService.handleFailOrCancelCallback(
        String(req.params.tranId),
        "CANCELLED",
        (req.body || {}) as Record<string, string>
      );
      res.redirect(303, redirectUrl);
    } catch (error) {
      next(error);
    }
  },

  async ipnCallback(_req: Request, res: Response) {
    res.status(200).json({ received: true });
  },

  async getMyPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const payments = await paymentService.listBuyerPayments(req.user!.email);
      res.json({ success: true, payments });
    } catch (error) {
      next(error);
    }
  },

  async getAdminPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const status =
        typeof req.query.status === "string" ? req.query.status : undefined;
      const data = await paymentService.listAdminPayments(status);
      res.json({ success: true, ...data });
    } catch (error) {
      next(error);
    }
  },
};
