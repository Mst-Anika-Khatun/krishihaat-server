import { Request, Response, NextFunction } from "express";
import { analyticsService } from "./analytics.service";

export const analyticsController = {
  async getOperatorStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await analyticsService.getOperatorStats(req.user!.email);
      res.json({ success: true, stats });
    } catch (error) {
      next(error);
    }
  },

  async getAdminStats(_req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await analyticsService.getAdminStats();
      res.json({ success: true, stats });
    } catch (error) {
      next(error);
    }
  },
};
