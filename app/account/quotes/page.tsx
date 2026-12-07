import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkQuote from "@/models/BulkQuote";
import MyQuotesClient from "@/components/bulk/MyQuotesClient";
import Link from "next/link";
import { Layers } from "lucide-react";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: { [key: string]: string | undefined };
}

export default async function AccountQuotesPage({ searchParams }: Props) {
  const session = await getServerSession(authOptions);

  await connectToDatabase();

  let query: any = {};
  if (session?.user) {
    query.$or = [
      { user: (session.user as any).id },
      { guestEmail: (session.user as any).email },
    ];
  } else if (searchParams.newQuote) {
    query.quoteNumber = searchParams.newQuote;
  } else {
    return (
      <div className="sf-container py-20 text-center space-y-4">
        <h2 className="text-xl font-bold uppercase">Sign In Required</h2>
        <p className="text-xs text-zinc-500">Please sign in to view your commercial bulk quotations.</p>
        <Link
          href="/login?redirect=/account/quotes"
          className="inline-block px-6 py-2.5 bg-zinc-950 text-white rounded text-xs font-bold uppercase"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const quotes = await BulkQuote.find(query)
    .populate("items.product", "title slug images price bulkPricing moq")
    .sort({ createdAt: -1 })
    .lean();

  return (
    <div className="sf-container py-10 space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex justify-between items-end">
        <div>
          <Link
            href="/account"
            className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 uppercase font-semibold block mb-1"
          >
            &larr; Back to Account
          </Link>
          <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
            Commercial Quotations (RFQ)
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Track status, review prices, negotiate rates, and convert accepted quotes to manufacturing orders.
          </p>
        </div>
        <Link
          href="/bulk-order"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition"
        >
          <Layers className="w-4 h-4" /> New Quote Request
        </Link>
      </div>

      <MyQuotesClient initialQuotes={JSON.parse(JSON.stringify(quotes))} />
    </div>
  );
}

