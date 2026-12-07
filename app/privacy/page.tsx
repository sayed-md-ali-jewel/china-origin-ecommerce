import { BRAND } from "@/lib/constants";

export const metadata = {
  title: `Privacy Policy | ${BRAND.name}`,
  description: "Privacy and data protection protocols for retail and wholesale clients.",
};

export default function PrivacyPage() {
  return (
    <div className="sf-container py-16 space-y-8 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <div>
        <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white mb-2">
          Privacy Policy
        </h1>
        <p className="text-zinc-500">Effective Date: November 2026</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          1. Information We Collect
        </h2>
        <p>
          We collect personal and commercial information that you voluntarily provide to us when you register for a retail account, apply for a wholesale B2B membership, submit a bulk quotation (RFQ), or make a purchase. This includes your name, email, phone number, shipping address, corporate name, and tax identification numbers.
        </p>

        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          2. Payment Security
        </h2>
        <p>
          Payment transactions are processed through encrypted third-party payment gateways (including Stripe and secure bank wire routing). We never store full credit or debit card numbers on our local databases.
        </p>

        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
          3. How We Use Your Data
        </h2>
        <p>
          Data is utilized strictly to fulfill orders, verify corporate wholesale eligibility, generate legal PDF invoices and quotations, and provide transactional notifications regarding order dispatch.
        </p>
      </div>
    </div>
  );
}

