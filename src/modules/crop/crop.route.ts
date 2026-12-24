import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.middleware";
import { cropController } from "./crop.controller";

export const cropRouter = Router();

cropRouter.get("/", cropController.getCrops);
cropRouter.post("/", verifyToken, verifyAdmin, cropController.createCrop);
cropRouter.patch("/:id", verifyToken, verifyAdmin, cropController.updateCrop);
cropRouter.delete("/:id", verifyToken, verifyAdmin, cropController.deleteCrop);
