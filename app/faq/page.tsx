import { BRAND } from "@/lib/constants";
import Link from "next/link";
import { HelpCircle } from "lucide-react";

export const metadata = {
  title: `Frequently Asked Questions | ${BRAND.name}`,
  description: "Retail order shipping, B2B wholesale minimums, returns, and payment terms.",
};

export default function FAQPage() {
  const faqs = [
    {
      q: "What is the Minimum Order Quantity (MOQ) for bulk orders?",
      a: "Our baseline MOQ for volume wholesale orders begins at just 20 pieces per style. You can split sizes (e.g. S, M, L, XL) within that quantity in our interactive Bulk Matrix Sheet.",
    },
    {
      q: "How does the B2B advance payment term work?",
      a: "For commercial wholesale orders, buyers can choose to pay a 40% advance deposit upon order confirmation. The remaining 60% balance is payable prior to factory dispatch once pre-shipment quality inspection is signed off.",
    },
    {
      q: "How quickly do you ship retail orders?",
      a: "Retail apparel orders are processed within 24-48 business hours and shipped via express courier. Complimentary express shipping is included on all retail orders over $150.",
    },
    {
      q: "Can I upload a purchase order spreadsheet directly?",
      a: "Yes! In our /bulk-order portal, you can upload any standard .CSV or .XLSX Excel spreadsheet containing SKU/slug and quantities. Our system parses and validates your stock in real-time.",
    },
    {
      q: "How do I become an approved Wholesale Partner?",
      a: "Submit your business details and Tax ID (BIN/TIN/EIN) on our /wholesale/register page. Once approved, wholesale discounted prices are automatically applied across the entire catalog.",
    },
  ];

  return (
    <div className="sf-container py-16 space-y-10">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
          Knowledge Base
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-md mx-auto">
          Clear answers regarding retail fulfillment and commercial manufacturing runs.
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, i) => (
          <div
            key={i}
            className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2 shadow-sm"
          >
            <h3 className="font-serif text-base font-bold text-zinc-950 dark:text-white">
              {faq.q}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {faq.a}
            </p>
          </div>
        ))}
      </div>

      <div className="p-6 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
        <div>
          <p className="font-bold text-amber-950 dark:text-amber-200">
            Have a custom inquiry or special fabric specification?
          </p>
          <p className="text-amber-800 dark:text-amber-300">
            Our manufacturing engineers are ready to assist.
          </p>
        </div>
        <Link
          href="/contact"
          className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded font-bold uppercase tracking-wider"
        >
          Contact Concierge
        </Link>
      </div>
    </div>
  );
}

