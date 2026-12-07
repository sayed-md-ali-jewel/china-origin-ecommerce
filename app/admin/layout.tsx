import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { Outfit, Poppins } from "next/font/google";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import BulkQuote from "@/models/BulkQuote";
import BulkRequest from "@/models/BulkRequest";
import User from "@/models/User";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminNavbar from "@/components/admin/AdminNavbar";

export const dynamic = "force-dynamic";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-outfit",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user || !isStaffRole((session.user as any).role)) {
    redirect("/login?redirect=/admin");
  }

  await connectToDatabase();

  // Fetch operational badge counts for the sidebar
  const [
    productsCount,
    ordersCount,
    pendingQuotesCount,
    bulkRequestsCount,
    pendingWholesaleCount,
  ] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    BulkQuote.countDocuments({ status: "pending" }),
    BulkRequest.countDocuments({ status: "new" }),
    User.countDocuments({ wholesaleStatus: "pending" }),
  ]);

  const counts = {
    products: productsCount,
    orders: ordersCount,
    pendingQuotes: pendingQuotesCount,
    bulkRequests: bulkRequestsCount,
    pendingWholesale: pendingWholesaleCount,
  };

  return (
    <div className={`${outfit.variable} ${poppins.variable} ${poppins.className} admin-portal h-screen flex bg-[#F7F8FA] dark:bg-zinc-950 text-[#111827] dark:text-zinc-100 antialiased overflow-hidden`}>
      <AdminSidebar counts={counts} />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <AdminNavbar />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
