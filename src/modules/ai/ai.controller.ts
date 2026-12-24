import { Request, Response, NextFunction } from "express";
import { aiService } from "./ai.service";

export const aiController = {
  async assistant(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await aiService.askHarvestAssistant(req.body.message);
      res.json({ success: true, ...data });
    } catch (error) {
      next(error);
    }
  },

  async batchDescription(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await aiService.generateBatchDescription({
        ...req.body,
        farmName: req.dbUser?.farmName || req.body.farmName,
      });
      res.json({ success: true, ...data });
    } catch (error) {
      next(error);
    }
  },

  async cropTips(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await aiService.getCropStorageAndRecipeTips(req.body);
      res.json({ success: true, ...data });
    } catch (error) {
      next(error);
    }
  },
};
