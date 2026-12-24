import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../../config/env";
import { Batch } from "../batch/batch.model";
import { Crop } from "../crop/crop.model";
import { AppError } from "../../middlewares/error.middleware";

function getGeminiModel(systemInstruction: string) {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      "AI Assistant is temporarily unavailable because GEMINI_API_KEY is not configured on the server.",
      503
    );
  }
  const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  return genAI.getGenerativeModel({
    model: "gemini-3.8-flash",
    systemInstruction,
  });
}

function handleGeminiError(error: unknown): never {
  const err = error as { status?: number; message?: string };
  if (err?.status === 429 || err?.message?.includes("429") || err?.message?.includes("quota")) {
    throw new AppError(
      "Our AI assistant has reached its free-tier limit for now. Please try again in a minute.",
      429
    );
  }
  if (error instanceof AppError) throw error;
  throw new AppError(
    "Unable to generate an AI response right now. Please try again shortly.",
    502
  );
}

export const aiService = {
  async askHarvestAssistant(message: string) {
    if (!message?.trim()) {
      throw new AppError("Please enter a question for KrishiHaat AI Assistant", 400);
    }

    const [openBatches, activeCrops] = await Promise.all([
      Batch.find({ status: "open", availableKg: { $gt: 0 } })
        .sort({ harvestDate: 1 })
        .limit(20)
        .lean(),
      Crop.find({ isActive: true }).limit(20).lean(),
    ]);

    const batchContext = openBatches
      .map(
        (b) =>
          `- [${b.title}] (ID: ${b._id}) | Crop: ${b.cropName} (${b.category}) | District: ${b.district} | Price: BDT ${b.pricePerKg}/kg | Min order: ${b.minOrderKg} kg | Delivery: BDT ${b.deliveryCharge} | Available: ${b.availableKg} kg | Harvest: ${new Date(b.harvestDate).toDateString()} | Farm: ${b.farmName}`
      )
      .join("\n");

    const cropContext = activeCrops
      .map((c) => `- ${c.name} (${c.category}, Season: ${c.season})`)
      .join("\n");

    const systemInstruction = `You are KrishiHaat AI, a friendly farm-to-home harvest pre-order assistant for Bangladesh's KrishiHaat platform.
Your job is to help buyers discover upcoming harvests, compare prices, plan pre-orders in kg, and understand seasonal Bangladeshi produce.
Stay strictly on topic (KrishiHaat harvests, Bangladeshi crops, pre-ordering, freshness, delivery, storage, and recipes).
Always recommend real open batches from the live database below when relevant, including exact prices in BDT, available kg, harvest date, and farm name.
If no exact batch matches, suggest the closest available batch or explain what seasonal crops are listed. Keep replies concise, structured, and helpful.

LIVE OPEN HARVEST BATCHES:
${batchContext || "No open batches currently available."}

ACTIVE CROPS ON KRISHIHAAT:
${cropContext || "No active crops listed."}`;

    try {
      const model = getGeminiModel(systemInstruction);
      const result = await model.generateContent(message.trim());
      const reply = result.response.text();
      return {
        reply,
        recommendedBatches: openBatches.slice(0, 3).map((b) => ({
          _id: b._id,
          title: b.title,
          cropName: b.cropName,
          district: b.district,
          pricePerKg: b.pricePerKg,
          availableKg: b.availableKg,
        })),
      };
    } catch (error) {
      handleGeminiError(error);
    }
  },

  async generateBatchDescription(payload: {
    cropName: string;
    district: string;
    keywords?: string;
    farmName?: string;
  }) {
    if (!payload.cropName?.trim() || !payload.district?.trim()) {
      throw new AppError("Crop name and district are required", 400);
    }

    const systemInstruction = `You are an agricultural copywriter for KrishiHaat, a Bangladeshi farm-to-home harvest pre-order platform.
Write a trustworthy, vivid, and concise harvest batch description (80-120 words, plain text, no markdown headings) highlighting origin, freshness, harvesting care, and safe packing for city buyers.`;

    const prompt = `Write a harvest batch description for:
Crop: ${payload.cropName}
District: ${payload.district}
Farm / Cooperative: ${payload.farmName || "Verified Farmer Group"}
Highlights / Keywords: ${payload.keywords || "freshly harvested, naturally ripened, chemical-free, carefully packed"}`;

    try {
      const model = getGeminiModel(systemInstruction);
      const result = await model.generateContent(prompt);
      return { description: result.response.text().trim() };
    } catch (error) {
      handleGeminiError(error);
    }
  },

  async getCropStorageAndRecipeTips(payload: {
    cropName: string;
    category?: string;
    district?: string;
  }) {
    if (!payload.cropName?.trim()) {
      throw new AppError("Crop name is required", 400);
    }

    const systemInstruction = `You are a Bangladeshi culinary and produce-storage expert for KrishiHaat.
Give practical, concise advice for a city buyer who just pre-ordered fresh farm produce.
Format your response with two short sections:
1. Fresh Storage Tips (3 bullet points)
2. Quick Bangladeshi Recipe Ideas (2 short ideas)`;

    const prompt = `Provide storage tips and recipe ideas for fresh ${payload.cropName} (${payload.category || "Farm Produce"}) from ${payload.district || "Bangladesh"}.`;

    try {
      const model = getGeminiModel(systemInstruction);
      const result = await model.generateContent(prompt);
      return { tips: result.response.text().trim() };
    } catch (error) {
      handleGeminiError(error);
    }
  },
};
