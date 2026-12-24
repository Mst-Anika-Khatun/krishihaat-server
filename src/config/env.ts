import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  MONGODB_URI:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/krishihaat",
  CLIENT_URL: (process.env.CLIENT_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  ),
  SERVER_URL: (process.env.SERVER_URL || "http://localhost:5000").replace(
    /\/$/,
    ""
  ),
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ||
    "krishihaat-dev-better-auth-secret-change-in-production-32chars",
  BETTER_AUTH_URL: (
    process.env.BETTER_AUTH_URL ||
    process.env.SERVER_URL ||
    "http://localhost:5000"
  ).replace(/\/$/, ""),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",
  JWT_SECRET:
    process.env.JWT_SECRET ||
    "krishihaat-dev-jwt-secret-change-in-production",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID || "krish67d0000000000",
  SSLCOMMERZ_STORE_PASSWORD:
    process.env.SSLCOMMERZ_STORE_PASSWORD || "krish67d0000000000@ssl",
  SSLCOMMERZ_IS_LIVE: process.env.SSLCOMMERZ_IS_LIVE === "true",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
};
