import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Coupon from "@/models/Coupon";
import User from "@/models/User";
import SiteSettings from "@/models/SiteSettings";
import {
  calculateProductPrice,
  calculateAdvanceAndBalance,
  resolvePrice,
  calculateBulkTierDiscount,
} from "@/lib/pricing";
import { generateOrderNumber, generateInvoiceNumber } from "@/lib/utils";
import { sendEmail, buildOrderStatusEmail } from "@/lib/email";
import { calculateShippingFee, normalizeShippingConfig } from "@/lib/shipping";

export interface CreateOrderInput {
  items: any[];
  shippingAddress: {
    street: string;
    city: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  paymentMethod: string;
  orderType?: "retail" | "bulk";
  deliveryMethod?: "standard" | "express";
  couponCode?: string;
  fbtSourceProductId?: string;
  quoteId?: string;
  notes?: string;
  payAdvanceOnly?: boolean;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

export interface CreateOrderOptions {
  userId?: string;
  commit?: boolean; // false = validate & calculate only (no DB order, no stock decrement)
  overridePaymentStatus?: "pending" | "paid" | "partial";
  overrideOrderStatus?: "pending" | "processing";
  overrideAdvancePaid?: number;
}

export async function processValidatedOrder(
  body: CreateOrderInput,
  options: CreateOrderOptions = {}
) {
  const {
    userId,
    commit = true,
    overridePaymentStatus,
    overrideOrderStatus,
    overrideAdvancePaid,
  } = options;

  const {
    items,
    shippingAddress,
    paymentMethod,
    orderType = "retail",
    deliveryMethod = "standard",
    couponCode,
    fbtSourceProductId,
    quoteId,
    notes,
    payAdvanceOnly = false,
    customerName,
    customerEmail,
    customerPhone,
  } = body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  if (!shippingAddress || !shippingAddress.street || !shippingAddress.city) {
    throw new Error("Valid shipping address is required");
  }

  await connectToDatabase();

  let userDoc: any = null;
  let finalCustomerName = customerName || "Guest Buyer";
  let finalCustomerEmail = customerEmail || "";
  let finalCustomerPhone = customerPhone || "";

  if (userId) {
    userDoc = await User.findById(userId);
    if (userDoc) {
      finalCustomerName = customerName || userDoc.name;
      finalCustomerEmail = customerEmail || userDoc.email;
      finalCustomerPhone = customerPhone || userDoc.phone || "";
    }
  } else if (!finalCustomerEmail) {
    throw new Error("Customer email is required for placing orders");
  }

  // Server-side verification of Frequently Bought Together bundle discount
  let verifiedFbtCompanionIds = new Set<string>();
  let verifiedFbtDiscountPct = 0;
  if (fbtSourceProductId) {
    const fbtSource: any = await Product.findById(fbtSourceProductId)
      .select("frequentlyBoughtTogether fbtDiscountPercent")
      .lean();
    if (
      fbtSource &&
      Number(fbtSource.fbtDiscountPercent || 0) > 0 &&
      Array.isArray(fbtSource.frequentlyBoughtTogether)
    ) {
      const allowedSet = new Set<string>(
        fbtSource.frequentlyBoughtTogether.map((id: any) => String(id))
      );
      const matchedCount = new Set(
        items
          .map((it) => String(it.product || it.productId || ""))
          .filter((id) => allowedSet.has(id))
      ).size;
      if (matchedCount >= 2) {
        verifiedFbtCompanionIds = allowedSet;
        verifiedFbtDiscountPct = Math.min(
          50,
          Math.max(0, Number(fbtSource.fbtDiscountPercent))
        );
      }
    }
  }

  let subtotal = 0;
  const verifiedItems: any[] = [];
  const decrementedStockRollback: Array<{
    productId: string;
    variantId?: string;
    variantSize?: string;
    variantColor?: string;
    quantity: number;
  }> = [];

  const productQtyMap = new Map<string, number>();
  for (const rawItem of items) {
    const pId = (rawItem.product || rawItem.productId || "").toString();
    const q = Math.max(1, parseInt(rawItem.quantity || rawItem.qty || 1, 10));
    productQtyMap.set(pId, (productQtyMap.get(pId) || 0) + q);
  }

  try {
    for (const rawItem of items) {
      const pId = rawItem.product || rawItem.productId;
      const product = await Product.findById(pId);
      if (!product) {
        throw new Error(`Product not found: ${rawItem.title || pId}`);
      }

      const quantity = Math.max(1, parseInt(rawItem.quantity || rawItem.qty || 1, 10));
      const rawColor = (rawItem.color || rawItem.colorName || "").trim();
      const rawSize = (rawItem.size || "").trim();

      let matchedColorObj: any = null;
      if (product.colors && Array.isArray(product.colors)) {
        matchedColorObj = product.colors.find((c: any) => {
          if (typeof c === "object" && c !== null) {
            return (
              (c._id && c._id.toString() === rawColor) ||
              (c.name && c.name.toLowerCase() === rawColor.toLowerCase())
            );
          }
          return typeof c === "string" && c.toLowerCase() === rawColor.toLowerCase();
        });
      }

      const colorName = matchedColorObj
        ? typeof matchedColorObj === "object"
          ? matchedColorObj.name
          : matchedColorObj
        : rawColor || "Standard";
      const colorId =
        matchedColorObj && typeof matchedColorObj === "object" && matchedColorObj._id
          ? matchedColorObj._id.toString()
          : colorName;

      let unitPrice = resolvePrice(product, colorId, rawSize);

      const totalProductQty = productQtyMap.get(product._id.toString()) || quantity;
      let isBulkTierApplied = false;

      if (product.bulkTiers && product.bulkTiers.length > 0) {
        const bulkCalc = calculateBulkTierDiscount(
          unitPrice,
          totalProductQty,
          product.bulkTiers
        );
        if (bulkCalc.discountPercent > 0) {
          unitPrice = bulkCalc.discountedUnitPrice;
          isBulkTierApplied = true;
        }
      } else if (
        product.isBulkAvailable &&
        product.bulkPricing &&
        product.bulkPricing.length > 0
      ) {
        const legacyPriceCalc = calculateProductPrice(product, totalProductQty, userDoc);
        if (legacyPriceCalc.isBulkRate && legacyPriceCalc.unitPrice < unitPrice) {
          unitPrice = legacyPriceCalc.unitPrice;
          isBulkTierApplied = true;
        }
      }

      if (
        userDoc?.accountType === "wholesale" &&
        userDoc?.wholesaleStatus === "approved"
      ) {
        const wholesalePercent =
          userDoc.customDiscount && userDoc.customDiscount > 0
            ? userDoc.customDiscount
            : 20;
        const wholesalePrice =
          Math.round(unitPrice * (1 - wholesalePercent / 100) * 100) / 100;
        if (wholesalePrice < unitPrice) {
          unitPrice = wholesalePrice;
          isBulkTierApplied = true;
        }
      }

      const moq = product.moq || 1;
      if (orderType === "bulk" && product.isBulkAvailable && totalProductQty < moq) {
        throw new Error(
          `Product "${product.title}" requires a minimum order quantity (MOQ) of ${moq} pcs for bulk orders. Current total: ${totalProductQty}.`
        );
      }

      let sku = "";
      let matchedVariant: any = null;
      if (product.variants && product.variants.length > 0) {
        matchedVariant = product.variants.find((v: any) => {
          const sizeMatch =
            !rawSize || v.size.toLowerCase() === rawSize.toLowerCase();
          const colorMatch =
            !colorId ||
            v.colorId.toLowerCase() === colorId.toLowerCase() ||
            v.colorId.toLowerCase() === colorName.toLowerCase();
          return sizeMatch && colorMatch;
        });
        if (matchedVariant) {
          sku = matchedVariant.sku;
        }
      }
      if (!sku) {
        sku = `${(product.slug || "PRD").toUpperCase().slice(0, 6)}-${colorName
          .slice(0, 3)
          .toUpperCase()}-${rawSize.toUpperCase()}`;
      }

      if (matchedVariant) {
        if (commit) {
          const updatedProduct = await Product.findOneAndUpdate(
            {
              _id: product._id,
              variants: {
                $elemMatch: {
                  _id: matchedVariant._id,
                  stock: { $gte: quantity },
                },
              },
            },
            { $inc: { "variants.$.stock": -quantity } },
            { new: true }
          );
          if (!updatedProduct) {
            throw new Error(
              `Insufficient stock for "${product.title}" (${colorName} / ${rawSize}). Available: ${matchedVariant.stock}, Requested: ${quantity}`
            );
          }
          decrementedStockRollback.push({
            productId: product._id.toString(),
            variantId: matchedVariant._id.toString(),
            quantity,
          });
        } else if ((matchedVariant.stock ?? 0) < quantity) {
          throw new Error(
            `Insufficient stock for "${product.title}" (${colorName} / ${rawSize}). Available: ${matchedVariant.stock}, Requested: ${quantity}`
          );
        }
      } else if (product.variantsStock && product.variantsStock.length > 0) {
        if (commit) {
          const updatedProduct = await Product.findOneAndUpdate(
            {
              _id: product._id,
              variantsStock: {
                $elemMatch: {
                  size: { $regex: new RegExp(`^${rawSize}$`, "i") },
                  color: { $regex: new RegExp(`^${colorName}$`, "i") },
                  stock: { $gte: quantity },
                },
              },
            },
            { $inc: { "variantsStock.$.stock": -quantity } },
            { new: true }
          );
          if (!updatedProduct) {
            throw new Error(
              `Insufficient stock for "${product.title}" (${colorName} / ${rawSize}). Requested: ${quantity}`
            );
          }
          decrementedStockRollback.push({
            productId: product._id.toString(),
            variantSize: rawSize,
            variantColor: colorName,
            quantity,
          });
        }
      }

      if (
        verifiedFbtDiscountPct > 0 &&
        verifiedFbtCompanionIds.has(product._id.toString())
      ) {
        unitPrice =
          Math.round(unitPrice * (1 - verifiedFbtDiscountPct / 100) * 100) / 100;
      }

      const itemTotal = Math.round(unitPrice * quantity * 100) / 100;
      subtotal += itemTotal;

      let itemImg = product.images?.[0] || "/placeholder.jpg";
      if (
        matchedColorObj &&
        typeof matchedColorObj === "object" &&
        matchedColorObj.images?.[0]
      ) {
        itemImg = matchedColorObj.images[0];
      }

      verifiedItems.push({
        product: product._id,
        productId: product._id.toString(),
        title: product.title,
        slug: product.slug,
        image: itemImg,
        price: unitPrice,
        unitPrice,
        quantity,
        qty: quantity,
        size: rawSize || "Standard",
        color: colorName,
        colorName,
        sku,
        isBulkTierApplied,
      });
    }
  } catch (stockOrPriceError: any) {
    if (commit) {
      for (const rollback of decrementedStockRollback) {
        if (rollback.variantId) {
          await Product.updateOne(
            { _id: rollback.productId, "variants._id": rollback.variantId },
            { $inc: { "variants.$.stock": rollback.quantity } }
          );
        } else if (rollback.variantSize && rollback.variantColor) {
          await Product.updateOne(
            {
              _id: rollback.productId,
              "variantsStock.size": rollback.variantSize,
              "variantsStock.color": rollback.variantColor,
            },
            { $inc: { "variantsStock.$.stock": rollback.quantity } }
          );
        }
      }
    }
    throw stockOrPriceError;
  }

  let discountAmount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const coupon = await Coupon.findOne({
      code: couponCode.toUpperCase().trim(),
      isActive: true,
      expiry: { $gt: new Date() },
    });

    if (coupon && subtotal >= (coupon.minPurchase || 0)) {
      appliedCoupon = coupon;
      if (coupon.discountType === "percentage") {
        discountAmount = Math.round(((subtotal * coupon.value) / 100) * 100) / 100;
      } else {
        discountAmount = Math.min(coupon.value, subtotal);
      }
      if (commit) {
        coupon.usedCount = (coupon.usedCount || 0) + 1;
        await coupon.save();
      }
    }
  }

  const settingsDoc: any = await SiteSettings.findOne({ key: "global" })
    .select("shipping")
    .lean();
  const shippingConfig = normalizeShippingConfig(settingsDoc?.shipping);
  const shippingFee = calculateShippingFee({
    district: shippingAddress?.state || shippingAddress?.city || "",
    subtotal,
    deliveryMethod: deliveryMethod === "express" ? "express" : "standard",
    config: shippingConfig,
  });
  const totalPrice = Math.max(
    0,
    Math.round((subtotal - discountAmount + shippingFee) * 100) / 100
  );

  let advancePaid = 0;
  let dueBalance = 0;
  let paymentStatus: "pending" | "paid" | "partial" = "pending";

  if (orderType === "bulk" && payAdvanceOnly) {
    const advanceCalc = calculateAdvanceAndBalance(totalPrice, 40);
    advancePaid = advanceCalc.advanceAmount;
    dueBalance = advanceCalc.balanceDue;
    paymentStatus = paymentMethod === "stripe" ? "partial" : "pending";
  } else if (paymentMethod === "stripe") {
    paymentStatus = "paid";
  }

  if (overridePaymentStatus) paymentStatus = overridePaymentStatus;
  if (typeof overrideAdvancePaid === "number") {
    advancePaid = overrideAdvancePaid;
    dueBalance = Math.max(0, totalPrice - advancePaid);
  }

  if (!commit) {
    return {
      committed: false as const,
      customerName: finalCustomerName,
      customerEmail: finalCustomerEmail,
      customerPhone: finalCustomerPhone,
      items: verifiedItems,
      shippingAddress,
      subtotal,
      shippingFee,
      discountAmount,
      totalPrice,
      advancePaid,
      dueBalance,
      orderType,
    };
  }

  const orderNumber = generateOrderNumber();
  const invoiceNumber = generateInvoiceNumber();

  const order = await Order.create({
    orderNumber,
    user: userDoc ? userDoc._id : undefined,
    customerName: finalCustomerName,
    customerEmail: finalCustomerEmail,
    customerPhone: finalCustomerPhone,
    items: verifiedItems,
    shippingAddress,
    paymentMethod,
    paymentStatus,
    orderStatus: overrideOrderStatus || "pending",
    orderType,
    quoteId: quoteId || undefined,
    advancePaid,
    dueBalance,
    invoiceNumber,
    subtotal,
    shippingFee,
    discountAmount,
    totalPrice,
    couponCode: appliedCoupon ? appliedCoupon.code : "",
    notes: notes || "",
  });

  if (finalCustomerEmail) {
    sendEmail({
      to: finalCustomerEmail,
      subject: `Order Confirmation #${orderNumber} - ${
        process.env.NEXT_PUBLIC_BRAND_NAME || "CHINA ORIGIN"
      }`,
      html: buildOrderStatusEmail(
        orderNumber,
        overrideOrderStatus === "processing"
          ? "Payment Confirmed & Processing"
          : "Confirmed & Pending Processing",
        finalCustomerName
      ),
    }).catch(console.error);
  }

  return {
    committed: true as const,
    order,
  };
}
