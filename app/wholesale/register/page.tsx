"use client";

import { useState } from "react";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Loader2,
  ArrowRight,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

export default function WholesaleRegisterPage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  const [formData, setFormData] = useState({
    businessName: "",
    taxId: "",
    phone: "",
    businessType: "boutique",
    annualVolume: "20k_50k",
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!session?.user) {
      toast.error("Please sign in or create an account first");
      router.push("/register?redirect=/wholesale/register");
      return;
    }

    if (!formData.businessName || !formData.taxId || !formData.phone) {
      toast.error("Please complete all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/wholesale/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit wholesale application");

      setIsSuccess(true);
      toast.success("Wholesale application submitted for administrative review!");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit application");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
          Application Submitted
        </h1>
        <p className="text-sm text-zinc-500 leading-relaxed">
          Thank you for applying to the China Origin B2B Wholesale Network. Our commercial review team will verify your tax ID (BIN/TIN) and notify you via email within 24-48 hours.
        </p>
        <div className="pt-4 flex justify-center gap-4">
          <Link
            href="/account"
            className="px-6 py-3 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-lg text-xs font-bold uppercase tracking-widest transition"
          >
            My Account Dashboard
          </Link>
          <Link
            href="/bulk-order"
            className="px-6 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg text-xs font-bold uppercase tracking-widest transition"
          >
            Explore Bulk Matrix
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-container py-12 space-y-8">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
          Corporate Credentials
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
          B2B Wholesale Account Application
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-lg mx-auto">
          Approved accounts unlock automatic wholesale discounts, custom negotiated lines, and priority line reservations.
        </p>
      </div>

      {status === "unauthenticated" && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
          <span>You need an account to link your corporate credentials.</span>
          <Link
            href="/register?redirect=/wholesale/register"
            className="font-bold underline"
          >
            Register / Log In
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-[5px] p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Registered Business / Company Legal Name *
            </label>
            <input
              type="text"
              name="businessName"
              value={formData.businessName}
              onChange={handleChange}
              placeholder="e.g. Satorial Retail Concepts LLC"
              required
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Tax ID / BIN / TIN / EIN *
            </label>
            <input
              type="text"
              name="taxId"
              value={formData.taxId}
              onChange={handleChange}
              placeholder="e.g. XX-XXXXXXX or BIN-100293"
              required
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Business Contact Phone *
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+1 (555) 000-0000"
              required
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative">
            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Primary Business Model
            </label>
            <ModernSelect
              value={formData.businessType}
              onChange={(val) => setFormData((p) => ({ ...p, businessType: val }))}
              className="w-full"
              triggerClassName="w-full h-11 !rounded-[5px] border-zinc-300 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
              options={[
                { value: "boutique", label: "Independent Boutique Store" },
                { value: "department_store", label: "Department Store Chain" },
                { value: "ecommerce_label", label: "Online E-commerce Fashion Brand" },
                { value: "corporate_uniform", label: "Corporate / Hospitality Uniforms" },
                { value: "distributor", label: "Regional Wholesaler / Distributor" },
              ]}
            />
          </div>

          <div className="relative">
            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Estimated Annual Apparel Volume
            </label>
            <ModernSelect
              value={formData.annualVolume}
              onChange={(val) => setFormData((p) => ({ ...p, annualVolume: val }))}
              className="w-full"
              triggerClassName="w-full h-11 !rounded-[5px] border-zinc-300 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
              options={[
                { value: "under_20k", label: "Under ৳25,00,000 / year" },
                { value: "20k_50k", label: "৳25,00,000 – ৳1,00,00,000 / year" },
                { value: "100k_500k", label: "৳1,00,00,000 – ৳5,00,00,000 / year" },
                { value: "500k_plus", label: "৳5,00,00,000+ Enterprise" },
              ]}
            />
          </div>

          <div className="sm:col-span-2 relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors p-2.5">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Specialized Requirements or Categories of Interest
            </label>
            <textarea
              name="notes"
              rows={3}
              value={formData.notes}
              onChange={handleChange}
              placeholder="e.g. Primarily looking for organic cotton shirts and denim jackets with custom tag insertion..."
              className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 !rounded-[5px] text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Verifying Credentials...
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" /> Submit B2B Wholesale Application
            </>
          )}
        </button>
      </form>
    </div>
  );
}

