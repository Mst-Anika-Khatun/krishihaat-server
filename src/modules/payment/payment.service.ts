import { env } from "../../config/env";
import { IOrder, Order } from "../order/order.model";
import { Batch } from "../batch/batch.model";
import { Payment } from "./payment.model";
import { AppError } from "../../middlewares/error.middleware";

const SSLCOMMERZ_INIT_URL = env.SSLCOMMERZ_IS_LIVE
  ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
  : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

const SSLCOMMERZ_VALIDATION_URL = env.SSLCOMMERZ_IS_LIVE
  ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
  : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

export const paymentService = {
  async initiateSSLCommerz(order: IOrder): Promise<string> {
    const formData = new URLSearchParams({
      store_id: env.SSLCOMMERZ_STORE_ID,
      store_passwd: env.SSLCOMMERZ_STORE_PASSWORD,
      total_amount: String(order.totalAmount),
      currency: "BDT",
      tran_id: order.tranId,
      success_url: `${env.SERVER_URL}/api/payment/success/${order.tranId}`,
      fail_url: `${env.SERVER_URL}/api/payment/fail/${order.tranId}`,
      cancel_url: `${env.SERVER_URL}/api/payment/cancel/${order.tranId}`,
      ipn_url: `${env.SERVER_URL}/api/payment/ipn`,
      shipping_method: "Courier",
      product_name: order.batchTitle,
      product_category: order.cropName,
      product_profile: "physical-goods",
      cus_name: order.buyerName,
      cus_email: order.buyerEmail,
      cus_add1: order.deliveryAddress,
      cus_city: order.deliveryDistrict,
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      cus_phone: order.buyerPhone,
      ship_name: order.buyerName,
      ship_add1: order.deliveryAddress,
      ship_city: order.deliveryDistrict,
      ship_postcode: "1000",
      ship_country: "Bangladesh",
    });

    const response = await fetch(SSLCOMMERZ_INIT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });

    if (!response.ok) {
      throw new AppError("Failed to connect to SSLCommerz payment gateway", 502);
    }

    const data = (await response.json()) as {
      status?: string;
      GatewayPageURL?: string;
      failedreason?: string;
    };

    if (!data.GatewayPageURL) {
      throw new AppError(
        data.failedreason ||
          "SSLCommerz did not return a payment URL. Check your sandbox credentials.",
        502
      );
    }

    return data.GatewayPageURL;
  },

  async validateWithSSLCommerz(valId: string) {
    const url = new URL(SSLCOMMERZ_VALIDATION_URL);
    url.searchParams.set("val_id", valId);
    url.searchParams.set("store_id", env.SSLCOMMERZ_STORE_ID);
    url.searchParams.set("store_passwd", env.SSLCOMMERZ_STORE_PASSWORD);
    url.searchParams.set("format", "json");

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new AppError("SSLCommerz validation API failed", 502);
    }

    return (await response.json()) as {
      status?: string;
      tran_id?: string;
      val_id?: string;
      amount?: string;
      currency?: string;
      card_type?: string;
    };
  },

  async handleSuccessCallback(tranId: string, body: Record<string, string>) {
    const order = await Order.findOne({ tranId });
    if (!order) {
      return `${env.CLIENT_URL}/payment/fail?reason=order_not_found`;
    }

    // Idempotency guard: if already confirmed, redirect directly
    if (order.paymentStatus === "paid" && order.status === "confirmed") {
      return `${env.CLIENT_URL}/payment/success?tranId=${tranId}`;
    }

    const valId = body.val_id;
    if (!valId) {
      order.status = "failed";
      await order.save();
      await Payment.create({
        orderId: order._id,
        batchId: order.batchId,
        tranId: order.tranId,
        valId: "",
        amount: order.totalAmount,
        currency: "BDT",
        status: "FAILED",
        cardType: body.card_type || "Unknown",
        buyerEmail: order.buyerEmail,
        operatorEmail: order.operatorEmail,
        cropName: order.cropName,
      });
      return `${env.CLIENT_URL}/payment/fail?tranId=${tranId}&batchId=${order.batchId}`;
    }

    const validation = await this.validateWithSSLCommerz(valId);
    const isValidStatus =
      validation.status === "VALID" || validation.status === "VALIDATED";
    const validatedAmount = Number(validation.amount);
    const amountMatches = Math.abs(validatedAmount - order.totalAmount) < 0.01;
    const tranMatches = validation.tran_id === order.tranId;

    if (!isValidStatus || !amountMatches || !tranMatches) {
      order.status = "failed";
      await order.save();
      await Payment.create({
        orderId: order._id,
        batchId: order.batchId,
        tranId: order.tranId,
        valId,
        amount: order.totalAmount,
        currency: "BDT",
        status: "FAILED",
        cardType: validation.card_type || body.card_type || "Unknown",
        buyerEmail: order.buyerEmail,
        operatorEmail: order.operatorEmail,
        cropName: order.cropName,
      });
      return `${env.CLIENT_URL}/payment/fail?tranId=${tranId}&batchId=${order.batchId}`;
    }

    // Save VALID payment record
    await Payment.create({
      orderId: order._id,
      batchId: order.batchId,
      tranId: order.tranId,
      valId: validation.val_id || valId,
      amount: order.totalAmount,
      currency: validation.currency || "BDT",
      status: "VALID",
      cardType: validation.card_type || body.card_type || "SSLCommerz",
      buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail,
      cropName: order.cropName,
    });

    // Challenge 4: Atomic conditional update to prevent overselling
    const updatedBatch = await Batch.findOneAndUpdate(
      {
        _id: order.batchId,
        status: "open",
        availableKg: { $gte: order.quantityKg },
      },
      { $inc: { availableKg: -order.quantityKg } },
      { new: true }
    );

    if (!updatedBatch) {
      // Sold out during payment: keep VALID payment record for refund and mark order cancelled/refund_pending
      order.status = "cancelled";
      order.paymentStatus = "refund_pending";
      await order.save();
      return `${env.CLIENT_URL}/payment/success?tranId=${tranId}&oversold=true`;
    }

    order.status = "confirmed";
    order.paymentStatus = "paid";
    await order.save();

    return `${env.CLIENT_URL}/payment/success?tranId=${tranId}`;
  },

  async handleFailOrCancelCallback(
    tranId: string,
    type: "FAILED" | "CANCELLED",
    body: Record<string, string>
  ) {
    const order = await Order.findOne({ tranId });
    if (!order) {
      return `${env.CLIENT_URL}/payment/${type === "FAILED" ? "fail" : "cancel"}`;
    }

    if (order.paymentStatus === "unpaid") {
      order.status = "failed";
      await order.save();

      await Payment.create({
        orderId: order._id,
        batchId: order.batchId,
        tranId: order.tranId,
        valId: "",
        amount: order.totalAmount,
        currency: "BDT",
        status: type,
        cardType: body.card_type || "",
        buyerEmail: order.buyerEmail,
        operatorEmail: order.operatorEmail,
        cropName: order.cropName,
      });
    }

    const route = type === "FAILED" ? "fail" : "cancel";
    return `${env.CLIENT_URL}/payment/${route}?tranId=${tranId}&batchId=${order.batchId}`;
  },

  async listBuyerPayments(buyerEmail: string) {
    return Payment.find({ buyerEmail: buyerEmail.toLowerCase() })
      .populate("batchId", "title cropName")
      .sort({ createdAt: -1 })
      .lean();
  },

  async listAdminPayments(status?: string) {
    const query: Record<string, unknown> = {};
    if (status && ["VALID", "FAILED", "CANCELLED"].includes(status)) {
      query.status = status;
    }

    const [payments, revenueAgg] = await Promise.all([
      Payment.find(query).sort({ createdAt: -1 }).lean(),
      Payment.aggregate([
        { $match: { status: "VALID" } },
        { $group: { _id: null, totalValidRevenue: { $sum: "$amount" } } },
      ]),
    ]);

    return {
      payments,
      totalValidRevenue: revenueAgg[0]?.totalValidRevenue || 0,
    };
  },
};
