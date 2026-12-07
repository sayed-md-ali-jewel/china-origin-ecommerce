import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";
import BulkQuote from "@/models/BulkQuote";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import {
  Package,
  FileSpreadsheet,
  Heart,
  ShieldCheck,
  Building,
  Clock,
  ArrowRight,
  Truck,
  Sparkles,
  Wallet,
  Calendar,
  Mail,
  User as UserIcon,
  ShoppingBag,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return (
      <div className="sf-container py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-zinc-500">
          <UserIcon className="w-6 h-6" />
        </div>
        <h2 className="font-serif text-2xl font-bold uppercase tracking-wide">
          Sign In Required
        </h2>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
          Please sign in to access your profile, order history, and wholesale quotations.
        </p>
        <Link
          href="/login?redirect=/account"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-zinc-950 text-white rounded-lg text-xs uppercase font-bold tracking-wider hover:bg-zinc-800 transition"
        >
          Sign In <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const sessionUser = session.user as any;
  const userId = sessionUser.id;
  const userEmail = sessionUser.email;

  await connectToDatabase();

  const [dbUser, allOrders, quoteCount] = await Promise.all([
    User.findById(userId)
      .select("name email accountType wholesaleStatus customDiscount businessName wishlist createdAt")
      .lean() as Promise<any>,
    Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .select("orderNumber totalPrice orderStatus paymentStatus createdAt items")
      .lean() as Promise<any[]>,
    BulkQuote.countDocuments({
      $or: [{ user: userId }, ...(userEmail ? [{ guestEmail: userEmail }] : [])],
    }),
  ]);

  const name = dbUser?.name || sessionUser.name || "Member";
  const email = dbUser?.email || userEmail || "";
  const isWholesale = (dbUser?.accountType || sessionUser.accountType) === "wholesale";
  const wholesaleStatus = dbUser?.wholesaleStatus || sessionUser.wholesaleStatus || "none";
  const customDiscount = dbUser?.customDiscount || sessionUser.customDiscount || 0;
  const businessName = dbUser?.businessName || sessionUser.businessName || "";
  const wishlistCount = Array.isArray(dbUser?.wishlist) ? dbUser.wishlist.length : 0;

  const totalOrders = allOrders.length;
  const totalSpent = allOrders
    .filter((o) => o.orderStatus !== "cancelled")
    .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
  const recentOrders = allOrders.slice(0, 4);

  return (
    <div className="sf-container py-8 sm:py-10 space-y-7">
      {/* Editorial Profile Hero */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950 text-white p-6 sm:p-8 border border-amber-900/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center font-bold text-2xl sm:text-3xl font-serif shrink-0">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              <Sparkles className="w-3 h-3" /> Personal Account
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-wide text-white">
              {name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-zinc-400" /> {email}
              </span>
              {dbUser?.createdAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" /> Member since{" "}
                  {formatDate(dbUser.createdAt)}
                </span>
              )}
              {businessName && (
                <span className="inline-flex items-center gap-1.5 text-amber-200 font-medium">
                  <Building className="w-3.5 h-3.5" /> {businessName}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2.5 shrink-0">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest">
            Membership Tier
          </span>
          {isWholesale && wholesaleStatus === "approved" ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" /> Approved Wholesale ({customDiscount}% Off)
            </span>
          ) : isWholesale && wholesaleStatus === "pending" ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500/20 border border-amber-400/30 text-amber-300 rounded-full text-xs font-bold uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" /> Wholesale Verification Pending
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center px-3 py-1 bg-white/10 border border-white/15 text-white rounded-full text-xs font-semibold uppercase tracking-wider">
                Retail Member
              </span>
              <Link
                href="/wholesale/register"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-full text-xs font-bold uppercase tracking-wider transition"
              >
                Apply for Wholesale <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Live Account Stats Strip */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          isWholesale ? "lg:grid-cols-4" : "lg:grid-cols-3"
        } gap-4`}
      >
        <Link
          href="/account/orders"
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-5 hover:border-amber-500/50 transition flex items-start justify-between gap-3 group"
        >
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Total Orders
            </span>
            <p className="text-2xl font-bold text-zinc-950 dark:text-white mt-1">
              {totalOrders}
            </p>
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1 mt-1 group-hover:translate-x-0.5 transition">
              View history <ArrowRight className="w-3 h-3" />
            </span>
          </div>
          <span className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0 group-hover:bg-amber-600 group-hover:text-white transition">
            <Package className="w-4 h-4" />
          </span>
        </Link>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Total Spent
            </span>
            <p className="text-2xl font-bold text-zinc-950 dark:text-white mt-1">
              {formatCurrency(totalSpent)}
            </p>
            <span className="text-[11px] text-zinc-400 mt-1 block">
              Completed &amp; active orders
            </span>
          </div>
          <span className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </span>
        </div>

        {isWholesale && (
          <Link
            href="/account/quotes"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-5 hover:border-amber-500/50 transition flex items-start justify-between gap-3 group"
          >
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Bulk Quotes (RFQ)
              </span>
              <p className="text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                {quoteCount}
              </p>
              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1 mt-1 group-hover:translate-x-0.5 transition">
                Review quotes <ArrowRight className="w-3 h-3" />
              </span>
            </div>
            <span className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0 group-hover:bg-amber-600 group-hover:text-white transition">
              <FileSpreadsheet className="w-4 h-4" />
            </span>
          </Link>
        )}

        <Link
          href="/account/wishlist"
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-5 hover:border-amber-500/50 transition flex items-start justify-between gap-3 group"
        >
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Saved Wishlist
            </span>
            <p className="text-2xl font-bold text-zinc-950 dark:text-white mt-1">
              {wishlistCount}
            </p>
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1 mt-1 group-hover:translate-x-0.5 transition">
              View saved <ArrowRight className="w-3 h-3" />
            </span>
          </div>
          <span className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center shrink-0 group-hover:bg-rose-600 group-hover:text-white transition">
            <Heart className="w-4 h-4" />
          </span>
        </Link>
      </div>

      {/* Main 2-Column Content: Recent Orders + Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Orders */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-bold text-zinc-950 dark:text-white">
                Recent Orders
              </h2>
              <p className="text-xs text-zinc-500">
                Your latest retail purchases and wholesale dispatches
              </p>
            </div>
            <Link
              href="/account/orders"
              className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
            >
              All Orders <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-zinc-400">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                No orders placed yet
              </p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                Explore our latest collections or configure a wholesale bulk order to get started.
              </p>
              <div className="pt-1 flex justify-center gap-2.5">
                <Link
                  href="/shop"
                  className="px-4 py-2 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-lg text-xs font-bold uppercase tracking-wider hover:opacity-90 transition"
                >
                  Browse Shop
                </Link>
                <Link
                  href="/bulk-order"
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                >
                  Bulk Matrix
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {recentOrders.map((order) => (
                <div
                  key={String(order._id)}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        #{order.orderNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          order.orderStatus === "delivered"
                            ? "bg-emerald-100 text-emerald-800"
                            : order.orderStatus === "cancelled"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {order.orderStatus || "pending"}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      {formatDate(order.createdAt)} &bull; {order.items?.length || 0} item(s)
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm font-bold text-zinc-900 dark:text-white">
                      {formatCurrency(order.totalPrice || 0)}
                    </span>
                    <Link
                      href="/account/orders"
                      className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                    >
                      Details <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Quick Access Modules */}
        <div className="lg:col-span-5 space-y-3">
          <Link
            href="/account/orders"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 hover:border-amber-500/60 transition flex items-center justify-between gap-4 group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-white group-hover:bg-amber-600 group-hover:text-white transition shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Order History &amp; Invoices
                </h3>
                <p className="text-xs text-zinc-500 truncate">
                  Download PDF invoices and track delivery updates
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 group-hover:translate-x-1 transition" />
          </Link>

          {isWholesale && (
            <Link
              href="/account/quotes"
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 hover:border-amber-500/60 transition flex items-center justify-between gap-4 group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-white group-hover:bg-amber-600 group-hover:text-white transition shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-base font-bold text-zinc-900 dark:text-zinc-100">
                    Bulk Quotations (RFQ)
                  </h3>
                  <p className="text-xs text-zinc-500 truncate">
                    Review custom unit rates and convert quotes to orders
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 group-hover:translate-x-1 transition" />
            </Link>
          )}

          <Link
            href="/account/wishlist"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 hover:border-amber-500/60 transition flex items-center justify-between gap-4 group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-white group-hover:bg-amber-600 group-hover:text-white transition shrink-0">
                <Heart className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Saved Wishlist
                </h3>
                <p className="text-xs text-zinc-500 truncate">
                  Curate favorite garments for upcoming purchases
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 group-hover:translate-x-1 transition" />
          </Link>

          <Link
            href="/order-tracking"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 hover:border-amber-500/60 transition flex items-center justify-between gap-4 group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-white group-hover:bg-amber-600 group-hover:text-white transition shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Track Live Shipment
                </h3>
                <p className="text-xs text-zinc-500 truncate">
                  Check courier status using your order number
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 group-hover:translate-x-1 transition" />
          </Link>
        </div>
      </div>
    </div>
  );
}
