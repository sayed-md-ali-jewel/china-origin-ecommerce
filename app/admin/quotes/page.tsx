import connectToDatabase from "@/lib/db";
import BulkQuote from "@/models/BulkQuote";
import AdminQuotesClient from "@/components/admin/AdminQuotesClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminQuotesPage() {
  await connectToDatabase();
  const quotes = await BulkQuote.find({})
    .populate("items.product", "title slug price bulkPricing")
    .sort({ createdAt: -1 })
    .lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="Commercial B2B Quotations (RFQ)"
        description="Review batch orders, set unit costs, issue valid quotations, and negotiate terms with corporate accounts."
      />

      <AdminQuotesClient initialQuotes={JSON.parse(JSON.stringify(quotes))} />
    </AdminPage>
  );
}

