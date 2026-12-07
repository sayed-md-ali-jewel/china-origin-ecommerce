import { BRAND } from "@/lib/constants";

export const metadata = {
  title: `Terms of Sale & Wholesale Policy | ${BRAND.name}`,
  description: "Commercial terms of sale, returns, refunds, and wholesale agreements.",
};

export default function TermsPage() {
  return (
    <div className="sf-container py-16 space-y-8 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <div>
        <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white mb-2">
          Terms of Sale & Wholesale Governance
        </h1>
        <p className="text-zinc-500">Effective Date: November 2026</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          1. Retail Sales & 30-Day Returns
        </h2>
        <p>
          Individual retail orders can be returned within 30 days of receipt provided garments remain unworn, unwashed, and in original packaging with tags attached. Return courier labels are provided via our concierge portal.
        </p>

        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          2. Wholesale Minimum Order Quantities (MOQ)
        </h2>
        <p>
          Wholesale volume pricing tiers apply when order volume satisfies the minimum order quantity (MOQ) designated on each product line (typically 20 pcs). Size assortments within the same colorway are permitted.
        </p>

        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          3. Commercial Advance Payments & Balance
        </h2>
        <p>
          Wholesale orders placed under B2B commercial terms require a 40% non-refundable advance production deposit upon confirmation. The remaining 60% balance is due upon notification of completion prior to warehouse release.
        </p>

        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          4. Quotation Validity
        </h2>
        <p>
          Official PDF quotations issued through our RFQ desk remain valid for fourteen (14) business days from the date of issuance unless explicitly negotiated otherwise in writing.
        </p>
      </div>
    </div>
  );
}

