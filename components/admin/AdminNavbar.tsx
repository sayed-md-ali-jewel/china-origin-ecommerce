"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import {
  Search,
  Bell,
  Plus,
  ExternalLink,
  ChevronRight,
  LogOut,
  AlertTriangle,
  UserCheck,
  FileSpreadsheet,
} from "lucide-react";

export default function AdminNavbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const pathSegments = (pathname || "").split("/").filter(Boolean);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/admin/products?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  const NOTIFICATIONS = [
    {
      id: "1",
      title: "Pending Wholesale Applicant",
      desc: "BexiWear Brands Ltd submitted company verification tax docs.",
      time: "20 min ago",
      icon: UserCheck,
      color: "text-amber-500 bg-amber-500/10",
      href: "/admin/wholesale",
    },
    {
      id: "2",
      title: "New B2B RFQ Submitted",
      desc: "Apex Tech requested quotation for 200 Heavyweight Polo shirts.",
      time: "1 hour ago",
      icon: FileSpreadsheet,
      color: "text-blue-500 bg-blue-500/10",
      href: "/admin/bulk-requests",
    },
    {
      id: "3",
      title: "Variant Inventory Low",
      desc: "Signature Egyptian Cotton Shirt has 3 units remaining.",
      time: "3 hours ago",
      icon: AlertTriangle,
      color: "text-red-500 bg-red-500/10",
      href: "/admin/products",
    },
  ];

  return (
    <header className="h-14 bg-white dark:bg-zinc-950 border-b border-slate-200 dark:border-zinc-800 pl-14 pr-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Left + Center: Breadcrumbs & Flexible Search Bar */}
      <div className="flex items-center gap-4 flex-1 min-w-0">
        {/* Dynamic Breadcrumbs */}
        <nav className="hidden md:flex items-center gap-1.5 text-[13px] font-medium text-slate-500 shrink-0">
          <Link href="/admin" className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors">
            Admin
          </Link>
          {pathSegments.slice(1).map((segment, idx) => {
            const isLast = idx === pathSegments.length - 2;
            const href = "/" + pathSegments.slice(0, idx + 2).join("/");
            const isMongoId = /^[0-9a-fA-F]{24}$/.test(segment);
            const formatted = isMongoId
              ? segment
              : segment
                  .replace(/-/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase());

            return (
              <div key={segment} className="flex items-center gap-1.5">
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                {isLast ? (
                  <span
                    className={`font-semibold text-slate-900 dark:text-zinc-100 ${
                      isMongoId ? "font-mono text-xs" : ""
                    }`}
                  >
                    {formatted}
                  </span>
                ) : (
                  <Link href={href} className="hover:text-slate-900 dark:hover:text-zinc-100 transition-colors">
                    {formatted}
                  </Link>
                )}
              </div>
            );
          })}
        </nav>

        {/* Global Admin Search Bar (fills middle space cleanly) */}
        <form onSubmit={handleSearchSubmit} className="relative hidden lg:block flex-1 max-w-xl">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search catalog, orders, SKUs, Style IDs..."
            className="w-full h-9 pl-9 pr-14 text-[13px]"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <kbd className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded">
            Enter
          </kbd>
        </form>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Quick Add Product Button */}
        <Link
          href="/admin/products/new"
          aria-label="New Product"
          className="sm:hidden inline-flex items-center justify-center h-8 w-8 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
        </Link>
        <Link
          href="/admin/products/new"
          className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shadow-none"
        >
          <Plus className="w-4 h-4" />
          <span>New Product</span>
        </Link>

        {/* Live Storefront Link */}
        <Link
          href="/"
          target="_blank"
          className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors shadow-none"
        >
          <span>Storefront</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </Link>

        <ThemeToggle />

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-[5px] text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#d97706]" />
          </button>

          {notificationsOpen && (
            <div
              onMouseLeave={() => setNotificationsOpen(false)}
              className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg py-3 z-50 shadow-none overflow-hidden"
            >
              <div className="px-4 pb-2 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                  Operations Alerts
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  {NOTIFICATIONS.length} New
                </span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-80 overflow-y-auto">
                {NOTIFICATIONS.map((n) => {
                  const Icon = n.icon;
                  return (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => setNotificationsOpen(false)}
                      className="p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-start gap-3 transition"
                    >
                      <div className={`p-1.5 rounded-sm ${n.color} flex-shrink-0 mt-0.5`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {n.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                          {n.desc}
                        </p>
                        <span className="text-[10px] text-zinc-400 mt-1 block font-mono">
                          {n.time}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="pt-2 px-4 border-t border-zinc-100 dark:border-zinc-800">
                <Link
                  href="/admin/orders"
                  onClick={() => setNotificationsOpen(false)}
                  className="block text-center text-xs font-semibold text-amber-600 hover:text-amber-500 transition py-1"
                >
                  View All Operations &rarr;
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen(!profileOpen);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-[5px] hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
          >
            <div className="w-8 h-8 rounded-[5px] bg-indigo-600 text-white flex items-center justify-center font-bold text-xs font-sans">
              {session?.user?.name?.[0]?.toUpperCase() || "A"}
            </div>
            <div className="hidden lg:block text-left text-xs leading-none">
              <p className="font-semibold text-[#0F172A] dark:text-zinc-100 max-w-[120px] truncate font-sans">
                {session?.user?.name || "Alexander Vance"}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-zinc-400 font-sans mt-0.5">
                Super Admin
              </p>
            </div>
          </button>

          {profileOpen && (
            <div
              onMouseLeave={() => setProfileOpen(false)}
              className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg py-2 z-50 shadow-none"
            >
              <div className="px-4 py-2.5 border-b border-[#E5E7EB] dark:border-zinc-800">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-zinc-100 truncate font-sans">
                  {session?.user?.name || "Alexander Vance"}
                </p>
                <p className="text-[11px] text-[#64748B] truncate font-sans">{session?.user?.email || "admin@auraapparel.com"}</p>
                <span className="inline-block mt-1 text-[10px] font-sans font-semibold uppercase tracking-wider text-[#d97706] bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-[999px] border border-amber-200 dark:border-amber-800">
                  Super Admin
                </span>
              </div>

              <Link
                href="/admin"
                onClick={() => setProfileOpen(false)}
                className="block px-4 py-2 text-xs font-sans text-[#334155] dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition"
              >
                Executive Dashboard
              </Link>
              <Link
                href="/admin/products"
                onClick={() => setProfileOpen(false)}
                className="block px-4 py-2 text-xs font-sans text-[#334155] dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition"
              >
                Manage Inventory
              </Link>
              <Link
                href="/"
                target="_blank"
                onClick={() => setProfileOpen(false)}
                className="block px-4 py-2 text-xs font-sans text-[#334155] dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition"
              >
                Open Storefront
              </Link>

              <div className="border-t border-[#E5E7EB] dark:border-zinc-800 mt-1 pt-1">
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-sans text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
