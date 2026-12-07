import Link from "next/link";
import { BRAND } from "@/lib/constants";
import {
  Layers,
  Award,
  Truck,
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  TrendingDown,
  Building,
} from "lucide-react";

export const metadata = {
  title: `B2B Wholesale & Commercial Manufacturing Program | ${BRAND.name}`,
  description:
    "Join the AURA Apparel B2B Wholesale Program. Factory-direct margins, low MOQs, custom labeling, and advance deposit payment terms.",
};

export default function WholesalePage() {
  return (
    <div className="space-y-16 py-12">
      {/* Hero */}
      <section className="sf-container text-center space-y-6">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-bold uppercase tracking-widest">
          <Layers className="w-3.5 h-3.5" /> B2B Partner Network
        </span>
        <h1 className="font-serif text-4xl sm:text-6xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white max-w-4xl mx-auto leading-tight">
          Commercial Wholesale Apparel Made Seamless
        </h1>
        <p className="text-sm sm:text-base text-zinc-500 max-w-2xl mx-auto leading-relaxed">
          Access factory-floor margins across our signature Men, Women, and Kids collections. Verified B2B accounts receive automated wholesale discounts, priority line allocation, and dedicated account managers.
        </p>

        <div className="pt-4 flex flex-wrap justify-center gap-4">
          <Link
            href="/wholesale/register"
            className="px-8 py-4 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold uppercase tracking-widest rounded-lg shadow-lg transition flex items-center gap-2"
          >
            Apply for Wholesale Account <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/bulk-order"
            className="px-8 py-4 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-bold uppercase tracking-widest rounded-lg transition"
          >
            View Bulk Matrix Sheet
          </Link>
        </div>
      </section>

      {/* 4 Pillars of Wholesale */}
      <section className="sf-container">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white dark:bg-zinc-900 p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
            <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold uppercase text-zinc-950 dark:text-white">
              Tiered Volume Savings
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Automated price cuts scaling from 20 to 1,000+ units. Save up to 45% off retail MSRP with transparent tier matrices on every style.
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
            <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-lg flex items-center justify-center">
              <Building className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold uppercase text-zinc-950 dark:text-white">
              Low Entry MOQs
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Test new capsules and styles without massive capital lockup. Minimum order quantities begin at just 20 pieces per style.
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
            <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-lg flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold uppercase text-zinc-950 dark:text-white">
              Commercial Advance Terms
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Pay 40% advance deposit upon order validation with balance due prior to factory dispatch. Bank wire and card options supported.
            </p>
          </div>
        </div>
      </section>

      {/* Comparison table */}
      <section className="sf-container">
        <div className="bg-zinc-950 text-white rounded-2xl p-8 sm:p-12 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Account Tiers
            </span>
            <h2 className="font-serif text-3xl font-bold uppercase">
              Retail vs Wholesale Privileges
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 font-bold uppercase tracking-wider">
                  <th className="py-3">Capability</th>
                  <th className="py-3">Standard Retail</th>
                  <th className="py-3 text-amber-400 font-extrabold">Approved Wholesale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                <tr>
                  <td className="py-3.5 font-semibold">Catalog Pricing</td>
                  <td className="py-3.5">Standard MSRP</td>
                  <td className="py-3.5 text-amber-400 font-bold">Automatic 20-45% Wholesale Off</td>
                </tr>
                <tr>
                  <td className="py-3.5 font-semibold">Minimum Order Quantity</td>
                  <td className="py-3.5">1 piece</td>
                  <td className="py-3.5">Style MOQ (20+ pcs)</td>
                </tr>
                <tr>
                  <td className="py-3.5 font-semibold">Payment Flexibility</td>
                  <td className="py-3.5">Full upfront payment</td>
                  <td className="py-3.5 text-amber-400 font-bold">40% Deposit + Balance Terms</td>
                </tr>
                <tr>
                  <td className="py-3.5 font-semibold">Batch Spreadsheet Upload</td>
                  <td className="py-3.5">No</td>
                  <td className="py-3.5 text-amber-400 font-bold">Yes (CSV / Excel .xlsx)</td>
                </tr>
                <tr>
                  <td className="py-3.5 font-semibold">Official Commercial Invoicing</td>
                  <td className="py-3.5">Standard Receipt</td>
                  <td className="py-3.5 text-amber-400 font-bold">Formal Tax/EIN Invoices & RFQs</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="text-center pt-4">
            <Link
              href="/wholesale/register"
              className="inline-block px-8 py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold uppercase text-xs tracking-widest rounded-lg transition"
            >
              Submit Wholesale Application
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

