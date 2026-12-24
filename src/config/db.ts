import mongoose from "mongoose";
import { MongoClient, Db } from "mongodb";
import { env } from "./env";

let mongoClient: MongoClient | null = null;
let nativeDb: Db | null = null;
let isConnected = false;

export async function connectDatabase(): Promise<Db> {
  if (isConnected && nativeDb) {
    return nativeDb;
  }

  await mongoose.connect(env.MONGODB_URI);

  mongoClient = new MongoClient(env.MONGODB_URI);
  await mongoClient.connect();
  nativeDb = mongoClient.db();
  isConnected = true;

  console.log("Connected to MongoDB (Mongoose + BetterAuth native client)");
  return nativeDb;
}

export function getNativeDb(): Db {
  if (!nativeDb) {
    throw new Error("Database not initialized. Call connectDatabase() first.");
  }
  return nativeDb;
}
