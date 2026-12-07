"use client";

import React, { useEffect, useState } from "react";
import {
  Banknote,
  Smartphone,
  Building,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import { toast } from "sonner";
import {
  DEFAULT_MANUAL_PAYMENT_ACCOUNTS,
  IManualPaymentAccounts,
  normalizeManualPaymentAccounts,
} from "@/lib/paymentAccounts";

interface CheckoutPaymentSectionProps {
  paymentMethod: string;
  onChangePaymentMethod: (method: string) => void;
  trxId: string;
  onChangeTrxId: (val: string) => void;
  orderType: "retail" | "bulk";
  total: number;
  billingSameAsShipping: boolean;
  onToggleBillingSame: (same: boolean) => void;
  billingAddress: { street: string; city: string; postalCode: string };
  onChangeBillingAddress: (field: "street" | "city" | "postalCode", val: string) => void;
}

const COD_LIMIT = 25000;

export function CheckoutPaymentSection({
  paymentMethod,
  onChangePaymentMethod,
  trxId,
  onChangeTrxId,
  orderType,
  total,
  billingSameAsShipping,
  onToggleBillingSame,
  billingAddress,
  onChangeBillingAddress,
}: CheckoutPaymentSectionProps) {
  const [copiedBank, setCopiedBank] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [accounts, setAccounts] = useState<IManualPaymentAccounts>(
    DEFAULT_MANUAL_PAYMENT_ACCOUNTS
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/payments/accounts")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setAccounts(normalizeManualPaymentAccounts(data));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const codDisabled = orderType === "bulk" || total > COD_LIMIT;

  const methods = [
    {
      id: "sslcommerz",
      label: "SSLCommerz (Cards, bKash, Nagad, Rocket, NetBanking)",
      helper: "Official Bangladesh hosted payment gateway",
      badge: "Recommended",
      disabled: false,
      icon: ShieldCheck,
    },
    {
      id: "cod",
      label: "Cash on Delivery (COD)",
      helper: "Pay in cash when the courier arrives",
      badge: !codDisabled ? "Popular" : undefined,
      disabled: codDisabled,
      disabledReason:
        orderType === "bulk"
          ? "COD is not available for B2B Bulk orders"
          : `COD is available up to ${formatBDT(COD_LIMIT)}`,
      icon: Banknote,
    },
    {
      id: "bkash",
      label: "bKash Manual Transfer",
      helper: "Send to merchant wallet & enter TrxID",
      disabled: false,
      icon: Smartphone,
    },
    {
      id: "nagad",
      label: "Nagad Manual Transfer",
      helper: "Pay via Nagad merchant wallet",
      disabled: false,
      icon: Smartphone,
    },
    {
      id: "bank_transfer",
      label: "Direct Corporate Bank Wire",
      helper: "Ideal for B2B deposits & commercial invoices",
      badge: orderType === "bulk" ? "B2B Preferred" : undefined,
      disabled: false,
      icon: Building,
    },
  ];

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(accounts.bankAccountNumber);
      setCopiedBank(true);
      toast.success("Bank account number copied");
      setTimeout(() => setCopiedBank(false), 1500);
    } catch {
      // Ignore
    }
  };

  const handleCopyWallet = async (number: string, label: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedWallet(true);
      toast.success(`${label} number copied`);
      setTimeout(() => setCopiedWallet(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Radio Rows */}
      <div role="radiogroup" aria-label="Payment method" className="divide-y divide-zinc-200 rounded-[5px] border border-zinc-200 overflow-hidden dark:divide-zinc-800 dark:border-zinc-800">
        {methods.map((m) => {
          const Icon = m.icon;
          const selected = paymentMethod === m.id;
          return (
            <div
              key={m.id}
              className={`transition-colors ${
                selected
                  ? "bg-zinc-50/90 dark:bg-zinc-900/90"
                  : "bg-white dark:bg-zinc-950"
              }`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={m.disabled}
                onClick={() => onChangePaymentMethod(m.id)}
                className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left ${
                  m.disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? "border-zinc-950 bg-zinc-950 dark:border-amber-500 dark:bg-amber-500"
                        : "border-zinc-300 dark:border-zinc-600"
                    }`}
                  >
                    {selected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950" />
                    )}
                  </span>
                  <Icon className="h-4 w-4 text-zinc-600 dark:text-zinc-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {m.label}
                      </span>
                      {m.badge && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          {m.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {m.disabled ? m.disabledReason : m.helper}
                    </p>
                  </div>
                </div>
              </button>

              {/* Expanded Details Only for Selected Method */}
              {selected && !m.disabled && (
                <div className="px-4 pb-4 pt-1 pl-11 text-xs space-y-2.5">
                  {m.id === "sslcommerz" && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>
                        You will be redirected to SSLCommerz&apos;s official hosted payment page (Cards, bKash, Nagad, Rocket &amp; NetBanking).
                      </span>
                    </div>
                  )}

                  {m.id === "cod" && (
                    <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 p-3 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-200">
                      You can inspect your garments when the courier agent arrives before paying in cash.
                    </div>
                  )}

                  {(m.id === "bkash" || m.id === "nagad") && (() => {
                    const isBkash = m.id === "bkash";
                    const walletNumber = isBkash
                      ? accounts.bkashNumber
                      : accounts.nagadNumber;
                    const walletType = isBkash
                      ? accounts.bkashAccountType
                      : accounts.nagadAccountType;
                    const walletLabel = isBkash ? "bKash" : "Nagad";
                    return (
                      <div className="rounded-[5px] border border-zinc-200 bg-white p-3.5 space-y-3 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-zinc-600 dark:text-zinc-300">
                            Send Payment to {walletLabel} {walletType}:{" "}
                            <strong className="font-mono text-zinc-950 dark:text-white">
                              {walletNumber}
                            </strong>
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyWallet(walletNumber, walletLabel)}
                            className="inline-flex h-7 items-center gap-1 !rounded-[5px] border border-zinc-200 px-2 text-[11px] font-semibold hover:bg-zinc-50 dark:border-zinc-700 shrink-0"
                          >
                            {copiedWallet ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Copy
                          </button>
                        </div>
                        <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
                          <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-zinc-500">
                            Transaction ID (TrxID)
                          </label>
                          <input
                            type="text"
                            value={trxId}
                            onChange={(e) => onChangeTrxId(e.target.value)}
                            placeholder="e.g. 9G7H2K1L"
                            className="h-10 w-full px-3 !bg-transparent !border-0 !ring-0 text-xs font-mono uppercase text-zinc-900 dark:text-zinc-100 focus:!outline-none"
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {m.id === "bank_transfer" && (
                    <div className="rounded-[5px] border border-zinc-200 bg-white p-3.5 space-y-3 dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {accounts.bankName} · {accounts.bankAccountName}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-500">
                            A/C: {accounts.bankAccountNumber} · {accounts.bankBranch}
                            {accounts.bankRoutingNumber
                              ? ` · Routing: ${accounts.bankRoutingNumber}`
                              : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="inline-flex h-8 items-center gap-1 !rounded-[5px] border border-zinc-200 px-2.5 text-[11px] font-semibold hover:bg-zinc-50 dark:border-zinc-700"
                        >
                          {copiedBank ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          Copy
                        </button>
                      </div>
                      <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
                        <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-zinc-500">
                          Bank Reference / Wire Slip No. (Optional)
                        </label>
                        <input
                          type="text"
                          value={trxId}
                          onChange={(e) => onChangeTrxId(e.target.value)}
                          placeholder="e.g. EBL-WIRE-2026"
                          className="h-10 w-full px-3 !bg-transparent !border-0 !ring-0 text-xs font-mono uppercase text-zinc-900 dark:text-zinc-100 focus:!outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Billing Address Same as Shipping */}
      <div className="space-y-3 pt-1">
        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={billingSameAsShipping}
            onChange={(e) => onToggleBillingSame(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-300 accent-zinc-950 dark:accent-amber-500"
          />
          <span>Billing address is the same as shipping address</span>
        </label>

        {!billingSameAsShipping && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-[5px] border border-zinc-200 p-4 dark:border-zinc-800">
            <div className="sm:col-span-2 relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-zinc-500">
                Billing Street Address
              </label>
              <input
                type="text"
                value={billingAddress.street}
                onChange={(e) => onChangeBillingAddress("street", e.target.value)}
                placeholder="House, Road, Block"
                className="h-11 w-full px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-zinc-500">
                Billing City
              </label>
              <input
                type="text"
                value={billingAddress.city}
                onChange={(e) => onChangeBillingAddress("city", e.target.value)}
                placeholder="Dhaka"
                className="h-11 w-full px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-zinc-500">
                Postal Code
              </label>
              <input
                type="text"
                value={billingAddress.postalCode}
                onChange={(e) => onChangeBillingAddress("postalCode", e.target.value)}
                placeholder="1212"
                className="h-11 w-full px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
