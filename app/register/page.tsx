"use client";

import { useState } from "react";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { toast } from "sonner";
import { ArrowRight, Lock, Mail, User, Phone, Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams?.get("redirect") || "/login";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    accountType: "retail" as "retail" | "wholesale",
    businessName: "",
    taxId: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.password) {
      toast.error("Please fill in name, email, and password");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to register account");

      toast.success("Account created successfully! Please sign in.");
      router.push(`/login?redirect=${encodeURIComponent(redirect)}`);
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="font-serif text-2xl font-bold uppercase tracking-widest">
            {BRAND.name}
          </Link>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wide">
            Create an Account
          </h2>
          <p className="text-xs text-zinc-500">
            Join {BRAND.name} to track orders, save wishlists, and unlock volume rates.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Full Name *
            </label>
            <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Jane Doe"
              required
              className="w-full h-11 pl-9 pr-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Email Address *
            </label>
            <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="jane@example.com"
              required
              className="w-full h-11 pl-9 pr-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Password (min. 6 characters) *
            </label>
            <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
              minLength={6}
              className="w-full h-11 pl-9 pr-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Phone Number
            </label>
            <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+1 (555) 000-0000"
              className="w-full h-11 pl-9 pr-3 !bg-transparent !border-0 !ring-0 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative">
            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500">
              Account Membership Type
            </label>
            <ModernSelect
              value={formData.accountType}
              onChange={(val) =>
                setFormData((p) => ({
                  ...p,
                  accountType: val as "retail" | "wholesale",
                }))
              }
              className="w-full"
              triggerClassName="w-full h-11 !rounded-[5px] border-zinc-300 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
              options={[
                { value: "retail", label: "Individual Retail Shopper" },
                { value: "wholesale", label: "B2B Wholesale / Commercial Buyer" },
              ]}
            />
          </div>

          {formData.accountType === "wholesale" && (
            <div className="p-3.5 bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-[5px] space-y-3.5">
              <div className="relative rounded-[5px] border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-900 focus-within:border-amber-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-bold uppercase text-amber-800 dark:text-amber-200">
                  Business Legal Name
                </label>
                <input
                  type="text"
                  name="businessName"
                  value={formData.businessName}
                  onChange={handleChange}
                  placeholder="e.g. Satorial Retail Concepts LLC"
                  className="w-full h-10 px-3 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                />
              </div>
              <div className="relative rounded-[5px] border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-900 focus-within:border-amber-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-bold uppercase text-amber-800 dark:text-amber-200">
                  Tax ID / BIN / TIN
                </label>
                <input
                  type="text"
                  name="taxId"
                  value={formData.taxId}
                  onChange={handleChange}
                  placeholder="e.g. XX-XXXXXXX"
                  className="w-full h-10 px-3 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 !rounded-[5px] text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Registering Account...
              </>
            ) : (
              <>
                Create Account <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 text-center text-xs text-zinc-500">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-zinc-900 dark:text-zinc-100 underline">
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
}

