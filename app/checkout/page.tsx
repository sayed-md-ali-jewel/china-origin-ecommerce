"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/store/useCartStore";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import {
  CheckoutShippingSection,
  ShippingFormValues,
} from "@/components/checkout/CheckoutShippingSection";
import { CheckoutPaymentSection } from "@/components/checkout/CheckoutPaymentSection";
import { CheckoutOrderSummary } from "@/components/checkout/CheckoutOrderSummary";
import {
  Check,
  Building2,
  ShoppingBag,
  Lock,
  Loader2,
  X,
  AlertTriangle,
  Award,
  Truck,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_SHIPPING_CONFIG,
  IShippingConfig,
  calculateShippingFee,
  normalizeShippingConfig,
} from "@/lib/shipping";

const AUTOSAVE_KEY = "aura_checkout_draft_v1";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAuthenticated = Boolean(session?.user);
  const isWholesaleAccount = (session?.user as any)?.accountType === "wholesale";

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?redirect=/checkout");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && !isWholesaleAccount) {
      setOrderType("retail");
      setPayAdvanceOnly(false);
    }
  }, [status, isWholesaleAccount]);
  const {
    items,
    getSubtotal,
    discountAmount,
    couponCode,
    fbtSourceProductId,
    updateQuantity,
    removeItem,
    updateComboQuantity,
    removeCombo,
    setCoupon,
    removeCoupon,
    clearCart,
  } = useCartStore();

  const subtotal = getSubtotal();
  const totalUnits = items.reduce((acc, it) => acc + it.quantity, 0);
  const isBulkEligible =
    totalUnits >= 20 ||
    items.some((it) => it.isBulkAvailable && it.quantity >= it.moq);

  const [orderType, setOrderType] = useState<"retail" | "bulk">(
    isBulkEligible ? "bulk" : "retail"
  );
  const [payAdvanceOnly, setPayAdvanceOnly] = useState<boolean>(isBulkEligible);
  const [termsDrawerOpen, setTermsDrawerOpen] = useState(false);

  const [shipping, setShipping] = useState<ShippingFormValues>({
    name: session?.user?.name || "",
    phone: "",
    email: session?.user?.email || "",
    district: "Dhaka",
    area: "Gulshan",
    street: "",
    postalCode: "",
    notes: "",
  });

  const [touched, setTouched] = useState<
    Partial<Record<keyof ShippingFormValues, boolean>>
  >({});
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express">(
    "standard"
  );
  const [paymentMethod, setPaymentMethod] = useState<string>("cod");
  const [trxId, setTrxId] = useState("");
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingAddress, setBillingAddress] = useState({
    street: "",
    city: "",
    postalCode: "",
  });

  const [b2bCompany, setB2bCompany] = useState({
    companyName: "",
    tradeLicense: "",
    taxId: "",
    poNumber: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [gatewayBanner, setGatewayBanner] = useState<"failed" | "cancelled" | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pStatus = params.get("payment");
    if (pStatus === "failed") setGatewayBanner("failed");
    else if (pStatus === "cancelled") setGatewayBanner("cancelled");
  }, []);

  // Restore draft from sessionStorage (excluding sensitive payment data)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(AUTOSAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.shipping) {
          setShipping((prev) => ({ ...prev, ...parsed.shipping }));
        }
        if (parsed.b2bCompany) {
          setB2bCompany((prev) => ({ ...prev, ...parsed.b2bCompany }));
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  // Prefill from session if empty
  useEffect(() => {
    if (session?.user) {
      setShipping((prev) => ({
        ...prev,
        name: prev.name || session.user?.name || "",
        email: prev.email || session.user?.email || "",
      }));
    }
  }, [session]);

  // Autosave form to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        AUTOSAVE_KEY,
        JSON.stringify({ shipping, b2bCompany })
      );
    } catch {
      // Ignore
    }
  }, [shipping, b2bCompany]);

  // Disable COD if switching to B2B
  useEffect(() => {
    if (orderType === "bulk" && paymentMethod === "cod") {
      setPaymentMethod("bank_transfer");
    }
  }, [orderType, paymentMethod]);

  const [shippingConfig, setShippingConfig] = useState<IShippingConfig>(
    DEFAULT_SHIPPING_CONFIG
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/shipping-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setShippingConfig(normalizeShippingConfig(data));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const shippingFee = useMemo(() => {
    return calculateShippingFee({
      district: shipping.district,
      subtotal,
      deliveryMethod,
      config: shippingConfig,
    });
  }, [subtotal, deliveryMethod, shipping.district, shippingConfig]);

  const total = Math.max(0, Math.round(subtotal - discountAmount + shippingFee));
  const advanceAmount = Math.round(total * 0.4);
  const balanceDue = Math.max(0, total - advanceAmount);
  const dueNow = orderType === "bulk" && payAdvanceOnly ? advanceAmount : total;

  // Field validation
  const errors = useMemo(() => {
    const e: Partial<Record<keyof ShippingFormValues, string>> = {};
    if (!shipping.name.trim()) e.name = "Full name is required";
    const cleanPhone = shipping.phone.replace(/^\+?880/, "").replace(/[\s-]/g, "");
    const normalizedPhone = cleanPhone.startsWith("1") && cleanPhone.length === 10 ? `0${cleanPhone}` : cleanPhone;
    if (!normalizedPhone) e.phone = "Mobile number is required for courier dispatch";
    else if (!/^01[3-9]\d{8}$/.test(normalizedPhone))
      e.phone = "Enter a valid Bangladesh mobile number (e.g. 01711000000)";
    if (!shipping.email.trim()) e.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email.trim()))
      e.email = "Enter a valid email address";
    if (!shipping.street.trim()) e.street = "Street address is required";
    return e;
  }, [shipping]);

  const isDetailsComplete = Object.keys(errors).length === 0;
  const currentStep = !isDetailsComplete ? 1 : !paymentMethod ? 2 : 3;

  const belowMoqItems = useMemo(
    () =>
      orderType === "bulk"
        ? items.filter((it) => it.moq > 1 && it.quantity < it.moq)
        : [],
    [orderType, items]
  );

  const handleSubmitOrder = async () => {
    setSubmitAttempted(true);
    setTouched({ name: true, phone: true, email: true, street: true });

    if (status === "loading" || !isAuthenticated) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 xl:px-12 py-24 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-900">
          {status === "loading" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Lock className="h-6 w-6" />
          )}
        </div>
        <h2 className="font-serif text-xl font-bold text-zinc-950 dark:text-white">
          {status === "loading" ? "Checking your session..." : "Sign In Required for Checkout"}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500">
          {status === "loading"
            ? "Please wait while we verify your account."
            : "Redirecting you to sign in before completing your order."}
        </p>
        {status !== "loading" && (
          <Link
            href="/login?redirect=/checkout"
            className="inline-flex h-10 items-center !rounded-[5px] bg-zinc-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
          >
            Sign In to Continue
          </Link>
        )}
      </div>
    );
  }

  if (items.length === 0) {
      toast.error("Your shopping bag is empty");
      return;
    }

    if (!isDetailsComplete) {
      toast.error("Please fix the highlighted shipping details");
      const firstErrField = errors.name
        ? "checkout-name"
        : errors.phone
        ? "checkout-phone"
        : errors.email
        ? "checkout-email"
        : "checkout-street";
      const el = document.getElementById(firstErrField);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const b2bMeta =
        orderType === "bulk" && b2bCompany.companyName
          ? `[B2B: ${b2bCompany.companyName}${
              b2bCompany.tradeLicense ? ` | BIN: ${b2bCompany.tradeLicense}` : ""
            }${b2bCompany.poNumber ? ` | PO: ${b2bCompany.poNumber}` : ""}] `
          : "";
      const trxMeta = trxId ? `[TrxID: ${trxId.toUpperCase()}] ` : "";
      const notesCombined = `${b2bMeta}${trxMeta}${shipping.notes || ""}`.trim();

      const orderPayload = {
        orderType,
        deliveryMethod,
        customerName: shipping.name.trim(),
        customerEmail: shipping.email.trim(),
        customerPhone: shipping.phone.trim(),
        shippingAddress: {
          street: shipping.street.trim(),
          city: `${shipping.area}, ${shipping.district}`,
          state: shipping.district,
          postalCode: shipping.postalCode.trim() || "1200",
          country: "Bangladesh",
        },
        items: items.map((it) => ({
          productId: it.productId,
          title: it.title,
          quantity: it.quantity,
          size: it.size,
          color: it.color,
          price: it.activePrice,
        })),
        paymentMethod,
        couponCode,
        fbtSourceProductId,
        notes: notesCombined,
        payAdvanceOnly: orderType === "bulk" && payAdvanceOnly,
      };

      if (paymentMethod === "sslcommerz") {
        const sslRes = await fetch("/api/payments/sslcommerz/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderPayload,
            isAdvance: orderType === "bulk" && payAdvanceOnly,
          }),
        });
        const sslData = await sslRes.json();
        if (!sslRes.ok || !sslData.gatewayPageUrl) {
          throw new Error(sslData.error || "Unable to initiate SSLCommerz payment");
        }
        window.location.href = sslData.gatewayPageUrl;
        return;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to place order");

      sessionStorage.removeItem(AUTOSAVE_KEY);
      clearCart();

      if (paymentMethod === "stripe") {
        const stripeRes = await fetch("/api/payments/stripe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: data.orderId,
            orderNumber: data.orderNumber,
            amount: dueNow,
            customerEmail: shipping.email,
            isAdvance: orderType === "bulk" && payAdvanceOnly,
          }),
        });
        const stripeData = await stripeRes.json();
        if (stripeData.checkoutUrl) {
          window.location.href = stripeData.checkoutUrl;
          return;
        }
      }

      router.push(`/order-confirmation/${data.orderId}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to place order");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "loading" || !isAuthenticated) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 xl:px-12 py-24 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-900">
          {status === "loading" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Lock className="h-6 w-6" />
          )}
        </div>
        <h2 className="font-serif text-xl font-bold text-zinc-950 dark:text-white">
          {status === "loading" ? "Checking your session..." : "Sign In Required for Checkout"}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500">
          {status === "loading"
            ? "Please wait while we verify your account."
            : "Redirecting you to sign in before completing your order."}
        </p>
        {status !== "loading" && (
          <Link
            href="/login?redirect=/checkout"
            className="inline-flex h-10 items-center !rounded-[5px] bg-zinc-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
          >
            Sign In to Continue
          </Link>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 xl:px-12 py-20 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 dark:bg-zinc-900">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-bold text-zinc-950 dark:text-white">
            Your shopping bag is empty
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Add garments to your bag before proceeding to checkout.
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-xl bg-zinc-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 xl:px-12 py-6 lg:py-10 pb-28 lg:pb-12 space-y-8">
      {/* Header & 3-Step Progress Stepper */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
            Checkout &amp; Dispatch Order
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Bangladesh-first express delivery · Retail &amp; B2B commercial terms.
          </p>
        </div>

        <ol className="flex items-center gap-2 sm:gap-4 text-xs">
          {[
            { num: 1, label: "Details" },
            { num: 2, label: "Delivery & Payment" },
            { num: 3, label: "Review & Place order" },
          ].map((st, idx) => {
            const done = currentStep > st.num;
            const active = currentStep === st.num;
            return (
              <React.Fragment key={st.num}>
                <li className="flex items-center gap-1.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                      done
                        ? "bg-emerald-600 text-white"
                        : active
                        ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                        : "bg-zinc-200 text-zinc-500 dark:bg-zinc-800"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : st.num}
                  </span>
                  <span
                    className={`font-semibold hidden sm:inline ${
                      active
                        ? "text-zinc-950 dark:text-white"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {st.label}
                  </span>
                </li>
                {idx < 2 && <span className="h-px w-5 bg-zinc-300 dark:bg-zinc-700" />}
              </React.Fragment>
            );
          })}
        </ol>
      </div>

      {/* Payment Gateway Failure / Cancellation Banner */}
      {gatewayBanner && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {gatewayBanner === "cancelled"
                ? "Payment was cancelled at SSLCommerz. You can retry or choose another payment method."
                : "Payment could not be completed at SSLCommerz. Please try again or choose another payment method."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setGatewayBanner(null)}
            className="p-1 hover:opacity-75"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Error Summary on Submit */}
      {submitAttempted && !isDetailsComplete && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2.5 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Please complete all required shipping fields ({Object.values(errors).join(" · ")}).
          </span>
        </div>
      )}

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left 7 Cols: Checkout Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Mobile Summary Bar */}
          <div className="lg:hidden">
            <CheckoutOrderSummary
              items={items}
              subtotal={subtotal}
              discountAmount={discountAmount}
              couponCode={couponCode}
              shippingFee={shippingFee}
              total={total}
              orderType={orderType}
              payAdvanceOnly={payAdvanceOnly}
              advanceAmount={advanceAmount}
              balanceDue={balanceDue}
              isSubmitting={isSubmitting}
              canSubmit={isDetailsComplete}
              missingHint={Object.values(errors)[0]}
              onUpdateQuantity={updateQuantity}
              onRemoveItem={removeItem}
              onUpdateComboQuantity={updateComboQuantity}
              onRemoveCombo={removeCombo}
              onApplyCoupon={setCoupon}
              onRemoveCoupon={removeCoupon}
              onPlaceOrder={handleSubmitOrder}
            />
          </div>

          {/* Express Checkout Strip (Retail) */}
          {orderType === "retail" && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[5px] border border-zinc-200/90 bg-white px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                Express Checkout
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("sslcommerz");
                    document
                      .getElementById("checkout-payment-section")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className={`h-9 !rounded-[5px] px-4 text-xs font-bold border transition-all ${
                    paymentMethod === "sslcommerz"
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-emerald-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                  }`}
                >
                  SSLCommerz
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("bkash");
                    document
                      .getElementById("checkout-payment-section")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className={`h-9 !rounded-[5px] px-4 text-xs font-bold border transition-all ${
                    paymentMethod === "bkash"
                      ? "border-[#E2136E] bg-[#E2136E] text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-[#E2136E] dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                  }`}
                >
                  bKash
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("nagad");
                    document
                      .getElementById("checkout-payment-section")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className={`h-9 !rounded-[5px] px-4 text-xs font-bold border transition-all ${
                    paymentMethod === "nagad"
                      ? "border-[#EC1C24] bg-[#EC1C24] text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-[#EC1C24] dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                  }`}
                >
                  Nagad
                </button>
              </div>
            </div>
          )}

          {/* 1. Order Type Segmented Control (Wholesale Accounts Only) */}
          {isWholesaleAccount && (
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
                Order Type &amp; Terms
              </h2>
              <button
                type="button"
                onClick={() => setTermsDrawerOpen(true)}
                className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                View terms
              </button>
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => {
                  setOrderType("retail");
                  setPayAdvanceOnly(false);
                }}
                className={`h-10 rounded-lg text-xs font-bold transition-all ${
                  orderType === "retail"
                    ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Standard Retail Order
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderType("bulk");
                  setPayAdvanceOnly(true);
                }}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${
                  orderType === "bulk"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                B2B Commercial Bulk
              </button>
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {orderType === "retail"
                ? "Full upfront payment or Cash on Delivery with instant fulfillment."
                : "40% advance deposit due now; 60% balance due upon pre-shipment quality review."}
            </p>

            {/* B2B Company Details + MOQ Check */}
            {orderType === "bulk" && (
              <div className="space-y-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                {belowMoqItems.length > 0 && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      MOQ Notice: {belowMoqItems.map((i) => `${i.title} (MOQ ${i.moq})`).join(", ")}{" "}
                      is below wholesale MOQ. Standard retail pricing applies to those lines.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={b2bCompany.companyName}
                    onChange={(e) =>
                      setB2bCompany((p) => ({ ...p, companyName: e.target.value }))
                    }
                    placeholder="Company / Boutique Name"
                    className="h-11 rounded-xl border border-zinc-200 px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <input
                    type="text"
                    value={b2bCompany.tradeLicense}
                    onChange={(e) =>
                      setB2bCompany((p) => ({ ...p, tradeLicense: e.target.value }))
                    }
                    placeholder="Trade License / BIN (Optional)"
                    className="h-11 rounded-xl border border-zinc-200 px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <input
                    type="text"
                    value={b2bCompany.taxId}
                    onChange={(e) =>
                      setB2bCompany((p) => ({ ...p, taxId: e.target.value }))
                    }
                    placeholder="TIN / Tax ID (Optional)"
                    className="h-11 rounded-xl border border-zinc-200 px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <input
                    type="text"
                    value={b2bCompany.poNumber}
                    onChange={(e) =>
                      setB2bCompany((p) => ({ ...p, poNumber: e.target.value }))
                    }
                    placeholder="Purchase Order (PO) # (Optional)"
                    className="h-11 rounded-xl border border-zinc-200 px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  <input
                    type="checkbox"
                    checked={payAdvanceOnly}
                    onChange={(e) => setPayAdvanceOnly(e.target.checked)}
                    className="h-4 w-4 rounded accent-amber-600"
                  />
                  <span>
                    Pay 40% Advance Deposit now ({formatBDT(advanceAmount)}) and remaining 60% before shipment
                  </span>
                </label>
              </div>
            )}
          </section>
          )}

          {/* 2. Shipping & Delivery Section */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    isDetailsComplete
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                  }`}
                >
                  {isDetailsComplete ? <Check className="h-3.5 w-3.5" /> : "1"}
                </span>
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
                  Shipping &amp; Delivery
                </h2>
              </div>
              {isDetailsComplete && (
                <span className="text-[11px] text-zinc-500 hidden sm:inline truncate max-w-[260px]">
                  {shipping.name} · {shipping.district} · {shipping.phone}
                </span>
              )}
            </div>

            <CheckoutShippingSection
              values={shipping}
              onChange={(field, val) =>
                setShipping((prev) => ({ ...prev, [field]: val }))
              }
              errors={errors}
              touched={touched}
              onBlurField={(field) =>
                setTouched((prev) => ({ ...prev, [field]: true }))
              }
              isAuthenticated={isAuthenticated}
              deliveryMethod={deliveryMethod}
              onChangeDeliveryMethod={setDeliveryMethod}
              subtotal={subtotal}
              orderType={orderType}
              shippingConfig={shippingConfig}
            />
          </section>

          {/* 3. Payment & Billing Section */}
          <section
            id="checkout-payment-section"
            className="rounded-2xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white dark:bg-white dark:text-zinc-950">
                2
              </span>
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
                Payment Gateway &amp; Billing
              </h2>
            </div>

            <CheckoutPaymentSection
              paymentMethod={paymentMethod}
              onChangePaymentMethod={setPaymentMethod}
              trxId={trxId}
              onChangeTrxId={setTrxId}
              orderType={orderType}
              total={total}
              billingSameAsShipping={billingSameAsShipping}
              onToggleBillingSame={setBillingSameAsShipping}
              billingAddress={billingAddress}
              onChangeBillingAddress={(f, v) =>
                setBillingAddress((prev) => ({ ...prev, [f]: v }))
              }
            />
          </section>
        </div>

        {/* Right 5 Cols: Desktop Sticky Order Summary */}
        <div className="hidden lg:block lg:col-span-5">
          <CheckoutOrderSummary
            items={items}
            subtotal={subtotal}
            discountAmount={discountAmount}
            couponCode={couponCode}
            shippingFee={shippingFee}
            total={total}
            orderType={orderType}
            payAdvanceOnly={payAdvanceOnly}
            advanceAmount={advanceAmount}
            balanceDue={balanceDue}
            isSubmitting={isSubmitting}
            canSubmit={isDetailsComplete}
            missingHint={Object.values(errors)[0]}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeItem}
            onUpdateComboQuantity={updateComboQuantity}
            onRemoveCombo={removeCombo}
            onApplyCoupon={setCoupon}
            onRemoveCoupon={removeCoupon}
            onPlaceOrder={handleSubmitOrder}
          />
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur border-t border-zinc-200 dark:border-zinc-800 p-3 lg:hidden flex items-center justify-between gap-3 shadow-2xl">
        <div>
          <p className="text-[11px] text-zinc-500">
            {orderType === "bulk" && payAdvanceOnly ? "40% Deposit Due" : "Total Due"}
          </p>
          <p className="text-base font-bold tabular-nums text-zinc-950 dark:text-white">
            {formatBDT(dueNow)}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSubmitOrder}
          disabled={isSubmitting}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-zinc-950 px-5 text-xs font-bold uppercase tracking-wider text-white dark:bg-amber-600"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
          Place Order
        </button>
      </div>

      {/* B2B Terms Drawer */}
      {termsDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="B2B Wholesale Terms"
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setTermsDrawerOpen(false)}
        >
          <div
            className="h-full w-full max-w-md bg-white p-6 space-y-5 overflow-y-auto dark:bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <h3 className="font-serif text-lg font-bold">Commercial Wholesale Terms</h3>
              <button
                type="button"
                onClick={() => setTermsDrawerOpen(false)}
                className="rounded-full p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              <p>
                <strong>1. 40% Advance Deposit:</strong> B2B commercial orders require a 40% advance deposit via Corporate Bank Wire, Stripe Card, or bKash/Nagad merchant transfer to initiate carton allocation.
              </p>
              <p>
                <strong>2. Pre-Shipment Inspection:</strong> Once garments pass QC at our Dhaka hub, we share packing lists and inspection photos before the 60% balance is due.
              </p>
              <p>
                <strong>3. Freight &amp; Dispatch:</strong> Commercial cartons ship via dedicated freight forwarding across Bangladesh with full VAT &amp; commercial invoice PDFs.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
