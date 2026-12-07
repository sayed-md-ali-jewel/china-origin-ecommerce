import AdminWholesaleLedgerClient from "@/components/admin/AdminWholesaleLedgerClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminWholesaleLedgerPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Wholesale Customer Due & Payment Ledger"
        description="Track customer balances, record full/partial due payments, generate receipts, and download statements."
      />

      <AdminWholesaleLedgerClient />
    </AdminPage>
  );
}
