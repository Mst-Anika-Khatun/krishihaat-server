import { Request, Response, NextFunction } from "express";
import { cropService } from "./crop.service";

export const cropController = {
  async getCrops(req: Request, res: Response, next: NextFunction) {
    try {
      const activeOnly = req.query.activeOnly === "true";
      const crops = await cropService.listCrops(activeOnly);
      res.json({ success: true, crops });
    } catch (error) {
      next(error);
    }
  },

  async createCrop(req: Request, res: Response, next: NextFunction) {
    try {
      const crop = await cropService.createCrop(req.body);
      res.status(201).json({
        success: true,
        message: "Crop created successfully",
        crop,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateCrop(req: Request, res: Response, next: NextFunction) {
    try {
      const crop = await cropService.updateCrop(String(req.params.id), req.body);
      res.json({
        success: true,
        message: "Crop updated successfully",
        crop,
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteCrop(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cropService.deleteCrop(String(req.params.id));
      res.json({
        success: true,
        message: "Crop deleted successfully",
        ...result,
      });
    } catch (error) {
      next(error);
    }
  },
};
