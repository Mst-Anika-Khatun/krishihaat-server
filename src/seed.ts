import dns from "dns";
import mongoose from "mongoose";

dns.setServers(["8.8.8.8", "1.1.1.1"]);
import { connectDatabase } from "./config/db";
import { initAuth, BetterAuthLike } from "./config/auth";
import { User } from "./modules/user/user.model";
import { Crop } from "./modules/crop/crop.model";
import { Batch } from "./modules/batch/batch.model";
import { Order } from "./modules/order/order.model";
import { Payment } from "./modules/payment/payment.model";

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function createSeedAccount(
  auth: BetterAuthLike,
  account: {
    name: string;
    email: string;
    password: string;
    role: "user" | "operator" | "admin";
    phone: string;
    district: string;
    address: string;
    farmName?: string;
    isVerified?: boolean;
    image?: string;
  }
) {
  const existing = await User.findOne({ email: account.email.toLowerCase() });
  if (!existing) {
    await auth.api.signUpEmail({
      body: {
        name: account.name,
        email: account.email,
        password: account.password,
      },
    });
  }

  return User.findOneAndUpdate(
    { email: account.email.toLowerCase() },
    {
      $set: {
        name: account.name,
        role: account.role,
        phone: account.phone,
        district: account.district,
        address: account.address,
        farmName: account.farmName || "",
        isVerified: Boolean(account.isVerified),
        image: account.image || "",
      },
    },
    { new: true }
  );
}

async function seed() {
  console.log("Starting KrishiHaat database seed...");
  const db = await connectDatabase();
  const auth = await initAuth(db);

  // 1. Seed Users (Admin, 2 Verified Operators, 1 Pending Operator, 2 Buyers)
  await createSeedAccount(auth, {
    name: "Tariqul Islam (Admin)",
    email: "admin@krishihaat.com",
    password: "Admin123",
    role: "admin",
    phone: "01711000001",
    district: "Dhaka",
    address: "House 14, Road 7, Dhanmondi, Dhaka",
    isVerified: true,
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
  });

  const op1 = await createSeedAccount(auth, {
    name: "Kamrul Hasan",
    email: "operator1@krishihaat.com",
    password: "Operator123",
    role: "operator",
    phone: "01711000002",
    district: "Rajshahi",
    address: "Charghat Orchard Road, Rajshahi",
    farmName: "Barind Mango & Orchard Collective",
    isVerified: true,
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80",
  });

  const op2 = await createSeedAccount(auth, {
    name: "Mizanur Rahman",
    email: "operator2@krishihaat.com",
    password: "Operator123",
    role: "operator",
    phone: "01711000003",
    district: "Dinajpur",
    address: "Birol Agro Hub, Dinajpur",
    farmName: "Uttarbanga Organic Growers",
    isVerified: true,
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&q=80",
  });

  await createSeedAccount(auth, {
    name: "Farhana Akter",
    email: "pending.operator@krishihaat.com",
    password: "Operator123",
    role: "operator",
    phone: "01711000004",
    district: "Satkhira",
    address: "Shyamnagar Forest Edge, Satkhira",
    farmName: "Sundarbans Mouali Cooperative",
    isVerified: false,
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
  });

  const buyer1 = await createSeedAccount(auth, {
    name: "Nusrat Jahan",
    email: "buyer@krishihaat.com",
    password: "Buyer123",
    role: "user",
    phone: "01811000010",
    district: "Dhaka",
    address: "Flat 5B, Sector 7, Uttara, Dhaka",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80",
  });

  const buyer2 = await createSeedAccount(auth, {
    name: "Rafiqul Alam",
    email: "buyer2@krishihaat.com",
    password: "Buyer123",
    role: "user",
    phone: "01811000011",
    district: "Chattogram",
    address: "Road 4, Nasirabad Housing, Chattogram",
    image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&q=80",
  });

  // 2. Seed 10 Crops
  const cropsData = [
    {
      name: "Himsagar Mango",
      category: "Fruit",
      image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80",
      season: "May to June",
      description: "Fiberless, richly sweet GI-certified Rajshahi and Chapainawabganj Himsagar mangoes.",
      isActive: true,
    },
    {
      name: "Dinajpur China-3 Lychee",
      category: "Fruit",
      image: "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800&q=80",
      season: "May to June",
      description: "Juicy, thin-skinned aromatic lychees with tiny seeds harvested straight from Dinajpur orchards.",
      isActive: true,
    },
    {
      name: "Chinigura Aromatic Rice",
      category: "Rice & Grain",
      image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80",
      season: "November to February",
      description: "Short-grain traditional Bangladeshi aromatic polao rice milled fresh from Dinajpur paddy.",
      isActive: true,
    },
    {
      name: "Sundarbans Raw Honey",
      category: "Honey & Dairy",
      image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&q=80",
      season: "April to June",
      description: "100% raw, unfiltered multifloral Khalisha honey collected by licensed Sundarbans honey gatherers.",
      isActive: true,
    },
    {
      name: "Padma River Hilsa",
      category: "Fish",
      image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800&q=80",
      season: "August to October",
      description: "Silver Padma and Chandpur Hilsa packed in food-grade ice boxes straight from the ghat.",
      isActive: true,
    },
    {
      name: "Bogura Red Chili",
      category: "Spice",
      image: "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=800&q=80",
      season: "March to May",
      description: "Sun-dried vibrant red chilies from Bogura known for their rich natural color and balanced heat.",
      isActive: true,
    },
    {
      name: "Haribhanga Mango",
      category: "Fruit",
      image: "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=800&q=80",
      season: "June to July",
      description: "GI-tagged Rangpur Haribhanga mangoes prized for thick fleshy pulp and refreshing aroma.",
      isActive: true,
    },
    {
      name: "Pabna A2 Desi Ghee",
      category: "Honey & Dairy",
      image: "https://images.unsplash.com/photo-1631451095765-2c91616fc9e6?w=800&q=80",
      season: "Year-round",
      description: "Slow-simmered granular ghee churned from free-grazing Pabna dairy cooperative milk.",
      isActive: true,
    },
    {
      name: "Tangail Honey Queen Pineapple",
      category: "Fruit",
      image: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&q=80",
      season: "June to August",
      description: "Naturally ripened Madhupur pineapples with golden sweet flesh and zero carbide treatment.",
      isActive: true,
    },
    {
      name: "Organic Winter Cauliflower",
      category: "Vegetable",
      image: "https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=800&q=80",
      season: "November to February",
      description: "Crisp, pesticide-free farm cauliflowers harvested at dawn in Jashore and Bogura.",
      isActive: true,
    },
  ];

  const cropMap = new Map<string, typeof Crop.prototype>();
  for (const c of cropsData) {
    const doc = await Crop.findOneAndUpdate(
      { name: c.name },
      { $setOnInsert: c },
      { upsert: true, new: true }
    );
    cropMap.set(c.name, doc);
  }

  // Clear old seeded batches/orders/payments only if empty to avoid duplicates
  const existingBatchCount = await Batch.countDocuments();
  if (existingBatchCount === 0 && op1 && op2 && buyer1 && buyer2) {
    const batchesSeed = [
      {
        crop: cropMap.get("Himsagar Mango"),
        title: "Rajshahi Himsagar Mango — First Tree-Ripened Pick",
        description:
          "Hand-picked from 25-year-old Charghat orchards without formalin or carbide. Packed in breathable ventilated bamboo-lined crates for safe doorstep delivery.",
        image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80",
        district: "Rajshahi",
        harvestDate: daysFromNow(14),
        totalKg: 1200,
        availableKg: 880,
        pricePerKg: 135,
        minOrderKg: 5,
        deliveryCharge: 120,
        status: "open",
        operator: op1,
      },
      {
        crop: cropMap.get("Dinajpur China-3 Lychee"),
        title: "Dinajpur China-3 Lychee — Dawn Harvest Lot",
        description:
          "Freshly cut clusters with leaves attached to preserve moisture. Sweet, plump, and dispatched in insulated boxes within 6 hours of picking.",
        image: "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800&q=80",
        district: "Dinajpur",
        harvestDate: daysFromNow(10),
        totalKg: 600,
        availableKg: 420,
        pricePerKg: 260,
        minOrderKg: 3,
        deliveryCharge: 150,
        status: "open",
        operator: op2,
      },
      {
        crop: cropMap.get("Chinigura Aromatic Rice"),
        title: "Freshly Milled Dinajpur Chinigura Polao Rice",
        description:
          "Single-origin unpolished aromatic rice milled right before dispatch so every grain retains its natural fragrance.",
        image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80",
        district: "Dinajpur",
        harvestDate: daysFromNow(18),
        totalKg: 2000,
        availableKg: 1540,
        pricePerKg: 145,
        minOrderKg: 5,
        deliveryCharge: 100,
        status: "open",
        operator: op2,
      },
      {
        crop: cropMap.get("Sundarbans Raw Honey"),
        title: "Sundarbans Khalisha Raw Forest Honey — Spring Extraction",
        description:
          "Lab-tested raw honey harvested sustainably from mangrove blossoms. Zero added sugar, packed in sealed food-grade glass jars.",
        image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&q=80",
        district: "Satkhira",
        harvestDate: daysFromNow(20),
        totalKg: 350,
        availableKg: 210,
        pricePerKg: 850,
        minOrderKg: 1,
        deliveryCharge: 100,
        status: "open",
        operator: op1,
      },
      {
        crop: cropMap.get("Padma River Hilsa"),
        title: "Chandpur Padma Silver Hilsa (1kg+ Grade)",
        description:
          "Caught overnight by river fishermen and chilled immediately in crushed ice boxes. Delivered fresh without freezing.",
        image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800&q=80",
        district: "Chandpur",
        harvestDate: daysFromNow(7),
        totalKg: 250,
        availableKg: 140,
        pricePerKg: 1650,
        minOrderKg: 2,
        deliveryCharge: 180,
        status: "open",
        operator: op1,
      },
      {
        crop: cropMap.get("Haribhanga Mango"),
        title: "Rangpur GI Haribhanga Mango — Mid-Season Batch",
        description:
          "Directly from Mithapukur smallholder farms. Thick, juicy, non-fibrous mangoes graded carefully before crating.",
        image: "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=800&q=80",
        district: "Rangpur",
        harvestDate: daysFromNow(25),
        totalKg: 1500,
        availableKg: 1290,
        pricePerKg: 125,
        minOrderKg: 5,
        deliveryCharge: 120,
        status: "open",
        operator: op2,
      },
      {
        crop: cropMap.get("Bogura Red Chili"),
        title: "Sun-Dried Bogura Whole Red Chili — Farm Direct",
        description:
          "Cleaned, stem-trimmed, naturally sun-cured red chilies straight from Bogura char lands. Rich aroma and zero artificial dye.",
        image: "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=800&q=80",
        district: "Bogura",
        harvestDate: daysFromNow(16),
        totalKg: 500,
        availableKg: 390,
        pricePerKg: 380,
        minOrderKg: 2,
        deliveryCharge: 90,
        status: "open",
        operator: op2,
      },
      {
        crop: cropMap.get("Pabna A2 Desi Ghee"),
        title: "Pabna Bathan Grass-Fed Desi Cow Ghee",
        description:
          "Traditional bilona-style cultured ghee made in small batches by Pabna bathan dairy farmers.",
        image: "https://images.unsplash.com/photo-1631451095765-2c91616fc9e6?w=800&q=80",
        district: "Pabna",
        harvestDate: daysFromNow(12),
        totalKg: 200,
        availableKg: 155,
        pricePerKg: 1450,
        minOrderKg: 1,
        deliveryCharge: 110,
        status: "open",
        operator: op1,
      },
      {
        crop: cropMap.get("Tangail Honey Queen Pineapple"),
        title: "Madhupur Honey Queen Pineapple — Organic Lot",
        description:
          "Sweet, golden-fleshed Madhupur pineapples grown without hormone sprays. Harvested ripe for maximum flavor.",
        image: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=800&q=80",
        district: "Tangail",
        harvestDate: daysFromNow(15),
        totalKg: 800,
        availableKg: 610,
        pricePerKg: 75,
        minOrderKg: 6,
        deliveryCharge: 120,
        status: "open",
        operator: op2,
      },
      {
        crop: cropMap.get("Organic Winter Cauliflower"),
        title: "Jashore Pesticide-Free Farm Cauliflower Crate",
        description:
          "Crisp white florets harvested at sunrise and dispatched in ventilated crates directly to city buyers.",
        image: "https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=800&q=80",
        district: "Jashore",
        harvestDate: daysFromNow(9),
        totalKg: 450,
        availableKg: 310,
        pricePerKg: 65,
        minOrderKg: 5,
        deliveryCharge: 90,
        status: "open",
        operator: op1,
      },
      {
        crop: cropMap.get("Himsagar Mango"),
        title: "Chapainawabganj Premium Himsagar — Sold Out Reserve",
        description:
          "Limited early reserve orchard batch from Shibganj. Fully pre-booked by city buyers.",
        image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80",
        district: "Chapainawabganj",
        harvestDate: daysFromNow(11),
        totalKg: 400,
        availableKg: 0, // Sold Out open batch for testing
        pricePerKg: 140,
        minOrderKg: 5,
        deliveryCharge: 120,
        status: "open",
        operator: op1,
      },
      {
        crop: cropMap.get("Chinigura Aromatic Rice"),
        title: "Dinajpur Chinigura Rice — Early Dispatched Lot",
        description:
          "Freshly milled and currently on the way to Dhaka and Chattogram buyers.",
        image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80",
        district: "Dinajpur",
        harvestDate: daysFromNow(2),
        totalKg: 500,
        availableKg: 120,
        pricePerKg: 140,
        minOrderKg: 5,
        deliveryCharge: 100,
        status: "dispatched",
        operator: op2,
      },
      {
        crop: cropMap.get("Sundarbans Raw Honey"),
        title: "Sundarbans Early Spring Honey — Delivered Lot",
        description:
          "Successfully harvested and delivered to all pre-order buyers across Bangladesh.",
        image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&q=80",
        district: "Satkhira",
        harvestDate: daysFromNow(-5),
        totalKg: 150,
        availableKg: 10,
        pricePerKg: 820,
        minOrderKg: 1,
        deliveryCharge: 100,
        status: "delivered",
        operator: op1,
      },
    ];

    const createdBatches = [];
    for (const b of batchesSeed) {
      const created = await Batch.create({
        cropId: b.crop._id,
        cropName: b.crop.name,
        category: b.crop.category,
        title: b.title,
        description: b.description,
        image: b.image,
        district: b.district,
        harvestDate: b.harvestDate,
        totalKg: b.totalKg,
        availableKg: b.availableKg,
        pricePerKg: b.pricePerKg,
        minOrderKg: b.minOrderKg,
        deliveryCharge: b.deliveryCharge,
        status: b.status,
        operatorName: b.operator.name,
        operatorEmail: b.operator.email,
        farmName: b.operator.farmName,
      });
      createdBatches.push(created);
    }

    // 4. Seed Paid Orders & Payments
    const sampleOrders = [
      {
        batch: createdBatches[0],
        buyer: buyer1,
        quantityKg: 10,
        status: "confirmed" as const,
        paymentStatus: "paid" as const,
        cardType: "BKASH-BKash",
        tranId: "KH-SEED-1001",
      },
      {
        batch: createdBatches[1],
        buyer: buyer1,
        quantityKg: 5,
        status: "confirmed" as const,
        paymentStatus: "paid" as const,
        cardType: "VISA-Dutch Bangla",
        tranId: "KH-SEED-1002",
      },
      {
        batch: createdBatches[11],
        buyer: buyer1,
        quantityKg: 15,
        status: "dispatched" as const,
        paymentStatus: "paid" as const,
        cardType: "NAGAD-Nagad",
        tranId: "KH-SEED-1003",
      },
      {
        batch: createdBatches[12],
        buyer: buyer1,
        quantityKg: 3,
        status: "delivered" as const,
        paymentStatus: "paid" as const,
        cardType: "BKASH-BKash",
        tranId: "KH-SEED-1004",
      },
      {
        batch: createdBatches[4],
        buyer: buyer2,
        quantityKg: 4,
        status: "confirmed" as const,
        paymentStatus: "paid" as const,
        cardType: "MASTER-City Bank",
        tranId: "KH-SEED-1005",
      },
      {
        batch: createdBatches[7],
        buyer: buyer2,
        quantityKg: 2,
        status: "confirmed" as const,
        paymentStatus: "paid" as const,
        cardType: "BKASH-BKash",
        tranId: "KH-SEED-1006",
      },
    ];

    for (const o of sampleOrders) {
      const totalAmount = o.quantityKg * o.batch.pricePerKg + o.batch.deliveryCharge;
      const order = await Order.create({
        batchId: o.batch._id,
        batchTitle: o.batch.title,
        cropName: o.batch.cropName,
        image: o.batch.image,
        harvestDate: o.batch.harvestDate,
        operatorEmail: o.batch.operatorEmail,
        farmName: o.batch.farmName,
        buyerName: o.buyer.name,
        buyerEmail: o.buyer.email,
        buyerPhone: o.buyer.phone || "01700000000",
        deliveryAddress: o.buyer.address || "Dhaka",
        deliveryDistrict: o.buyer.district || "Dhaka",
        quantityKg: o.quantityKg,
        pricePerKg: o.batch.pricePerKg,
        deliveryCharge: o.batch.deliveryCharge,
        totalAmount,
        status: o.status,
        paymentStatus: o.paymentStatus,
        tranId: o.tranId,
      });

      await Payment.create({
        orderId: order._id,
        batchId: o.batch._id,
        tranId: o.tranId,
        valId: `VAL-${o.tranId}`,
        amount: totalAmount,
        currency: "BDT",
        status: "VALID",
        cardType: o.cardType,
        buyerEmail: o.buyer.email,
        operatorEmail: o.batch.operatorEmail,
        cropName: o.batch.cropName,
      });

      if (o.status === "delivered") {
        order.rating = 5;
        order.review =
          "Pure raw Sundarbans honey with incredible floral aroma. Packed safely in glass jars and delivered right on time!";
        order.reviewedAt = new Date();
        await order.save();
        await Batch.updateMany(
          { operatorEmail: o.batch.operatorEmail },
          { $set: { ratingAvg: 5, ratingCount: 1 } }
        );
      }
    }
  }

  console.log("KrishiHaat seed complete!");
  console.log("Test Accounts:");
  console.log("  Admin:    admin@krishihaat.com / Admin123");
  console.log("  Operator: operator1@krishihaat.com / Operator123 (Verified)");
  console.log("  Operator: operator2@krishihaat.com / Operator123 (Verified)");
  console.log("  Operator: pending.operator@krishihaat.com / Operator123 (Unverified)");
  console.log("  Buyer:    buyer@krishihaat.com / Buyer123");
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
