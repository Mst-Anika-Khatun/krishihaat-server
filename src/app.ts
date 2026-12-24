import express, { Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { connectDatabase } from "./config/db";
import { initAuth, getBetterAuthNodeHelpers } from "./config/auth";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware";
import { userRouter, adminUserRouter } from "./modules/user/user.route";
import { cropRouter } from "./modules/crop/crop.route";
import { batchRouter, adminBatchRouter } from "./modules/batch/batch.route";
import { orderRouter } from "./modules/order/order.route";
import {
  paymentCallbackRouter,
  paymentsRouter,
  adminPaymentRouter,
} from "./modules/payment/payment.route";
import {
  operatorStatsRouter,
  adminStatsRouter,
} from "./modules/analytics/analytics.route";
import { aiRouter } from "./modules/ai/ai.route";
import { runSeed } from "./seed";

const app: Express = express();

const allowedOrigins = Array.from(
  new Set([
    env.CLIENT_URL,
    "http://localhost:3000",
    "http://localhost:3001",
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

let authHandler: ((req: unknown, res: unknown) => unknown) | null = null;
let dbInitPromise: Promise<void> | null = null;

async function ensureInitialized() {
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      const db = await connectDatabase();
      const [auth, { toNodeHandler }] = await Promise.all([
        initAuth(db),
        getBetterAuthNodeHelpers(),
      ]);
      authHandler = toNodeHandler(auth);
    })();
  }
  await dbInitPromise;
}

// Ensure DB & BetterAuth are initialized before any route (supports serverless)
app.use(async (_req, _res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (error) {
    next(error);
  }
});

// Mount BetterAuth BEFORE express.json()
app.all("/api/auth/*", (req, res) => {
  if (!authHandler) {
    res.status(503).json({ success: false, message: "Auth service initializing" });
    return;
  }
  return authHandler(req, res);
});

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (_req, res) => {
  res.json({
    success: true,
    name: "KrishiHaat API",
    message: "Farm-to-Home Harvest Pre-Order Platform Server is running",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok", timestamp: new Date().toISOString() });
});

// Protected one-time database seed endpoint for production initialization
app.post("/api/seed", async (req, res, next) => {
  try {
    if (req.headers["x-seed-secret"] !== env.JWT_SECRET) {
      res.status(403).json({ success: false, message: "Forbidden" });
      return;
    }
    const summary = await runSeed();
    res.json({ success: true, ...summary });
  } catch (error) {
    next(error);
  }
});

// Feature-based modular routes
app.use("/api/users", userRouter);
app.use("/api/crops", cropRouter);
app.use("/api/batches", batchRouter);
app.use("/api/orders", orderRouter);
app.use("/api/payment", paymentCallbackRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/operator", operatorStatsRouter);
app.use("/api/admin/users", adminUserRouter);
app.use("/api/admin/batches", adminBatchRouter);
app.use("/api/admin/payments", adminPaymentRouter);
app.use("/api/admin", adminStatsRouter);
app.use("/api/ai", aiRouter);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export { app, ensureInitialized };
export default app;
