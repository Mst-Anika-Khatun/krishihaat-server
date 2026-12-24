import { Request, Response, NextFunction } from "express";
import { orderService } from "./order.service";

export const orderController = {
  async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await orderService.createPreOrder(req.dbUser!, req.body);
      res.status(201).json({
        success: true,
        message: "Order created and SSLCommerz payment session initiated",
        ...result,
      });
    } catch (error) {
      next(error);
    }
  },

  async getMyOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const status =
        typeof req.query.status === "string" ? req.query.status : undefined;
      const orders = await orderService.listBuyerOrders(req.user!.email, status);
      res.json({ success: true, orders });
    } catch (error) {
      next(error);
    }
  },

  async getOrderByTranId(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.getBuyerOrderByTranId(
        req.user!.email,
        String(req.params.tranId)
      );
      res.json({ success: true, order });
    } catch (error) {
      next(error);
    }
  },

  async getMyStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await orderService.getBuyerStats(req.user!.email);
      res.json({ success: true, stats });
    } catch (error) {
      next(error);
    }
  },

  async submitReview(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.submitOrderReview(
        req.user!.email,
        String(req.params.id),
        req.body
      );
      res.json({
        success: true,
        message: "Thank you for rating this harvest!",
        order,
      });
    } catch (error) {
      next(error);
    }
  },
};
