"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { BRAND } from "@/lib/constants";
import {
  LayoutDashboard,
  Shirt,
  PlusCircle,
  ShoppingBag,
  Layers,
  FileSpreadsheet,
  Users,
  Tag,
  Image as ImageIcon,
  BarChart3,
  LogOut,
  Menu,
  X,
  Building2,
  Ruler,
  Store,
  PackageCheck,
  Wallet,
  Shield,
  Truck,
  CreditCard,
  Database,
} from "lucide-react";

interface AdminSidebarProps {
  counts?: {
    products?: number;
    orders?: number;
    pendingQuotes?: number;
    bulkRequests?: number;
    pendingWholesale?: number;
  };
}

export default function AdminSidebar({ counts }: AdminSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const NAV_SECTIONS = [
    {
      label: "Main",
      items: [
        {
          name: "Overview",
          href: "/admin",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      label: "Commerce & Catalog",
      items: [
        {
          name: "Products & Stock",
          href: "/admin/products",
          icon: Shirt,
          badge: counts?.products ? counts.products.toLocaleString() : undefined,
          badgeColor: "bg-zinc-800 text-zinc-300 border border-zinc-700",
        },
        {
          name: "New Product",
          href: "/admin/products/new",
          icon: PlusCircle,
        },
        {
          name: "Product Types",
          href: "/admin/product-types",
          icon: Tag,
        },
        {
          name: "Size Guides",
          href: "/admin/size-guides",
          icon: Ruler,
        },
        {
          name: "Orders & Shipping",
          href: "/admin/orders",
          icon: ShoppingBag,
          badge: counts?.orders !== undefined ? String(counts.orders) : undefined,
          badgeColor: "bg-zinc-800 text-zinc-300 border border-zinc-700",
        },
        {
          name: "Courier (Steadfast/Pathao)",
          href: "/admin/courier",
          icon: Truck,
        },
        {
          name: "Shipping Rates",
          href: "/admin/shipping",
          icon: Truck,
        },
        {
          name: "Payments & SSLCommerz",
          href: "/admin/payments",
          icon: CreditCard,
        },
        {
          name: "Online & Offline POS",
          href: "/admin/pos",
          icon: Store,
        },
        {
          name: "Stock & Inventory",
          href: "/admin/inventory",
          icon: PackageCheck,
        },
        {
          name: "Wholesale Partners",
          href: "/admin/wholesale",
          icon: Users,
          badge: counts?.pendingWholesale ? String(counts.pendingWholesale) : undefined,
          badgeTitle: counts?.pendingWholesale ? `${counts.pendingWholesale} Pending Approval` : undefined,
          badgeColor: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
        },
        {
          name: "Wholesale Ledger",
          href: "/admin/wholesale-ledger",
          icon: Wallet,
        },
      ],
    },
    {
      label: "B2B Manufacturing",
      items: [
        {
          name: "Bulk Requests (RFQ)",
          href: "/admin/bulk-requests",
          icon: Layers,
          badge: counts?.bulkRequests ? String(counts.bulkRequests) : undefined,
          badgeTitle: counts?.bulkRequests ? `${counts.bulkRequests} New Requests` : undefined,
          badgeColor: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
        },
        {
          name: "Custom Quotations",
          href: "/admin/quotes",
          icon: FileSpreadsheet,
          badge: counts?.pendingQuotes ? String(counts.pendingQuotes) : undefined,
          badgeTitle: counts?.pendingQuotes ? `${counts.pendingQuotes} Needs Quote` : undefined,
          badgeColor: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
        },
      ],
    },
    {
      label: "Website Content",
      items: [
        {
          name: "Coupons & Discounts",
          href: "/admin/coupons",
          icon: Tag,
        },
        {
          name: "Banners & Promos",
          href: "/admin/banners",
          icon: ImageIcon,
        },
        {
          name: "Header & Footer",
          href: "/admin/site-settings",
          icon: LayoutDashboard,
        },
        {
          name: "Departments",
          href: "/admin/departments",
          icon: Layers,
        },
      ],
    },
    {
      label: "Intelligence",
      items: [
        {
          name: "Reports & Analytics",
          href: "/admin/reports",
          icon: BarChart3,
        },
        {
          name: "Staff & Audit Logs",
          href: "/admin/roles",
          icon: Shield,
        },
        {
          name: "Database Backup",
          href: "/admin/database",
          icon: Database,
        },
      ],
    },
  ];

  const sidebarContent = (
    <div className="admin-sidebar-font flex flex-col h-full bg-[#0B1120] text-slate-300 border-r border-[#1E293B] select-none font-sans">
      {/* Brand Header: Height 56px (h-14) matches Top Navbar */}
      <div className="h-14 px-4 border-b border-[#1E293B] flex items-center justify-between shrink-0">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[6px] bg-indigo-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[13px] font-bold tracking-wide text-white uppercase truncate">
              {BRAND.name}
            </span>
            <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase flex items-center gap-1.5 -mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Admin Portal
            </span>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-[10px] hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav List with Grouping */}
      <nav className="flex-1 py-4 px-3 space-y-5 overflow-y-auto">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            <p
              className={`text-[11.5px] font-semibold uppercase tracking-[0.08em] px-3 mb-1.5 ${
                section.label === "Main" ? "text-slate-500" : "text-cyan-400"
              }`}
            >
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const currentPath = pathname || "";
                const isActive =
                  currentPath === item.href ||
                  (item.href !== "/admin" &&
                    item.href !== "/admin/products" &&
                    item.href !== "/admin/wholesale" &&
                    currentPath.startsWith(item.href)) ||
                  (item.href === "/admin/products" &&
                    currentPath.startsWith("/admin/products/") &&
                    currentPath !== "/admin/products/new");

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={(item as any).badgeTitle || item.name}
                    className={`group flex items-center justify-between h-10 px-3 rounded-lg text-[14.5px] font-medium transition-colors duration-150 ${
                      isActive
                        ? "bg-indigo-600 text-white font-semibold"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-[17px] h-[17px] min-w-[17px] flex-shrink-0 transition-colors ${
                          isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200"
                        }`}
                      />
                      <span className="truncate">{item.name}</span>
                    </div>

                    {item.badge && (
                      <span
                        title={(item as any).badgeTitle}
                        className={`ml-2 h-[20px] px-2 rounded-full font-sans text-[10px] font-medium flex items-center justify-center shrink-0 whitespace-nowrap ${
                          item.badgeColor || "bg-slate-800 text-slate-300 border border-slate-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Utilities */}
      <div className="p-3.5 border-t border-[#1E293B] shrink-0">
        {/* User Card */}
        <div className="p-2.5 rounded-[6px] bg-slate-900/60 border border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[5px] bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center flex-shrink-0">
              {session?.user?.name?.[0]?.toUpperCase() || "A"}
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-slate-200 truncate leading-tight">
                {session?.user?.name || "Alexander Vance"}
              </p>
              <p className="text-[10px] text-slate-400 font-sans truncate mt-0.5">
                Super Administrator
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-[5px] transition"
            title="Sign out of Admin"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar: Width 256px */}
      <aside className="hidden lg:flex w-64 h-screen sticky top-0 flex-col flex-shrink-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex-1 flex flex-col max-w-[260px] w-full bg-[#0B1120] z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Mobile Top Header Toggle button */}
      <div className="lg:hidden fixed top-2.5 left-3 z-40">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-[5px] bg-[#0B1120] text-slate-200 border border-[#1E293B]"
          aria-label="Open sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}
