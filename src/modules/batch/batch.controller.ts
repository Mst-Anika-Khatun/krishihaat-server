import { Request, Response, NextFunction } from "express";
import { batchService } from "./batch.service";
import { BatchStatus } from "./batch.model";

export const batchController = {
  async getPublicBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await batchService.listPublicBatches({
        search: typeof req.query.search === "string" ? req.query.search : undefined,
        category:
          typeof req.query.category === "string" ? req.query.category : undefined,
        district:
          typeof req.query.district === "string" ? req.query.district : undefined,
        sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 9,
        featured: req.query.featured === "true",
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },

  async getBatchById(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await batchService.getBatchById(String(req.params.id));
      res.json({ success: true, batch });
    } catch (error) {
      next(error);
    }
  },

  async getMyBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const batches = await batchService.listOperatorBatches(req.user!.email);
      res.json({ success: true, batches });
    } catch (error) {
      next(error);
    }
  },

  async createBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await batchService.createBatch(req.dbUser!, req.body);
      res.status(201).json({
        success: true,
        message: "Harvest batch created successfully",
        batch,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await batchService.updateBatch(
        String(req.params.id),
        req.user!.email,
        req.body
      );
      res.json({
        success: true,
        message: "Harvest batch updated successfully",
        batch,
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await batchService.deleteBatch(
        String(req.params.id),
        req.user!.email
      );
      res.json({
        success: true,
        message: "Harvest batch deleted successfully",
        ...result,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateBatchStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.body.status as BatchStatus;
      const batch = await batchService.updateBatchStatus(
        String(req.params.id),
        req.user!.email,
        status
      );
      res.json({
        success: true,
        message: `Batch status updated to ${status}`,
        batch,
      });
    } catch (error) {
      next(error);
    }
  },

  async getBatchOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await batchService.getBatchOrdersForOperator(
        String(req.params.id),
        req.user!.email
      );
      res.json({ success: true, ...data });
    } catch (error) {
      next(error);
    }
  },

  async getAdminBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const batches = await batchService.listAllBatchesForAdmin(status);
      res.json({ success: true, batches });
    } catch (error) {
      next(error);
    }
  },
};
