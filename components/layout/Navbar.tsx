"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { BRAND } from "@/lib/constants";
import {
  DEFAULT_SITE_SETTINGS,
  ISiteSettingsData,
  INavItem,
  NavBadgeColor,
} from "@/lib/siteSettingsDefaults";

const NAV_BADGE_CLASSES: Record<NavBadgeColor, string> = {
  amber: "bg-amber-600 text-white",
  indigo: "bg-indigo-600 text-white",
  emerald: "bg-emerald-600 text-white",
  rose: "bg-rose-600 text-white",
  slate: "bg-slate-800 text-white",
};
import { formatCurrency } from "@/lib/utils";
import MegaMenu, { MegaMenuDepartment } from "./MegaMenu";
import ThemeToggle from "./ThemeToggle";
import {
  ShoppingBag,
  Search,
  User as UserIcon,
  Heart,
  Menu,
  X,
  ChevronDown,
  Layers,
  ShieldCheck,
  Package,
  FileText,
  LogOut,
  Truck,
  ArrowRight,
  Loader2,
} from "lucide-react";

let cachedDepartments: MegaMenuDepartment[] | null = null;
let inFlightDepartments: Promise<MegaMenuDepartment[] | null> | null = null;

function fetchDepartmentsOnce(): Promise<MegaMenuDepartment[] | null> {
  if (cachedDepartments) return Promise.resolve(cachedDepartments);
  if (!inFlightDepartments) {
    inFlightDepartments = fetch("/api/departments?activeOnly=true")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.departments)) {
          cachedDepartments = data.departments;
          return data.departments as MegaMenuDepartment[];
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inFlightDepartments = null;
      });
  }
  return inFlightDepartments;
}

export default function Navbar({
  settings = DEFAULT_SITE_SETTINGS,
  isLoading = false,
}: {
  settings?: ISiteSettingsData;
  isLoading?: boolean;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { getItemCount, toggleCartDrawer } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const cartCount = mounted ? getItemCount() : 0;
  const isAuthenticated = Boolean(session?.user);
  const wishlistCount = useWishlistStore((s) =>
    mounted ? (isAuthenticated ? s.authIds.length : s.guestIds.length) : 0
  );
  const header = settings.header || DEFAULT_SITE_SETTINGS.header;
  const rawNavItems = [...(header.navItems || [])];
  if (!rawNavItems.some((i) => i.label?.toLowerCase() === "teen")) {
    rawNavItems.push({
      id: "nav-teen",
      label: "Teen",
      href: "/shop?category=teen",
      enabled: true,
      order: 3.5,
      megaMenuKey: "",
      children: [],
    });
  }
  if (!rawNavItems.some((i) => i.label?.toLowerCase() === "sports")) {
    rawNavItems.push({
      id: "nav-sports",
      label: "Sports",
      href: "/shop?category=sports",
      enabled: true,
      order: 3.6,
      megaMenuKey: "",
      children: [],
    });
  }
  const activeNavItems = rawNavItems
    .filter((item) => item.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const [activeMegaMenuItem, setActiveMegaMenuItem] = useState<INavItem | null>(null);
  const [departments, setDepartments] = useState<MegaMenuDepartment[]>(
    () => cachedDepartments || []
  );

  useEffect(() => {
    if (cachedDepartments) return;
    let cancelled = false;
    fetchDepartmentsOnce().then((depts) => {
      if (!cancelled && depts) {
        setDepartments(depts);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const isAdmin = session?.user && (session.user as any).role === "admin";
  const isWholesale = session?.user && (session.user as any).accountType === "wholesale";

  // Debounced live search
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await fetch(`/api/products?search=${encodeURIComponent(searchQuery.trim())}&limit=5`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.products || []);
        }
      } catch (err) {
        console.error("Search fetch error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/shop?search=${encodeURIComponent(searchQuery.trim())}`;
      setSearchOpen(false);
    }
  };

  return (
    <>
      {/* Top Banner Notice */}
      {header.showAnnouncementBar !== false && (
        <div className="w-full bg-zinc-950 text-zinc-300 text-[11px] font-medium py-2 tracking-wider uppercase">
          <div className="sf-container flex justify-between items-center text-center">
            <span className="hidden md:inline">{header.announcementText}</span>
            <div className="mx-auto md:mx-0 flex items-center gap-4">
              {header.announcementTrackLabel && (
                <Link
                  href={header.announcementTrackHref || "/order-tracking"}
                  className="hover:text-amber-400 text-zinc-300 inline-flex items-center gap-1 transition"
                >
                  <Truck className="w-3 h-3 text-amber-400" /> {header.announcementTrackLabel}
                </Link>
              )}
              {header.announcementWholesaleLabel && (
                <>
                  <span className="text-zinc-600">|</span>
                  <Link
                    href={header.announcementWholesaleHref || "/wholesale"}
                    className="hover:text-amber-400 text-amber-300 font-semibold transition"
                  >
                    {header.announcementWholesaleLabel}
                  </Link>
                </>
              )}
              {header.announcementPhone && (
                <>
                  <span className="hidden sm:inline text-zinc-600">|</span>
                  <span className="hidden sm:inline">Concierge: {header.announcementPhone}</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Navbar */}
      <header
        className="sticky top-0 z-40 bg-[var(--sf-header-bg)] dark:bg-zinc-950/95 backdrop-blur-md border-b border-[var(--sf-border)] dark:border-zinc-800 transition-colors"
        onMouseLeave={() => {
          setActiveMegaMenuItem(null);
          setOpenDropdownId(null);
        }}
      >
        <div className="sf-container">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-2">
            {/* Mobile menu trigger */}
            <div className="flex items-center lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-zinc-700 dark:text-zinc-200"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            {/* Brand Logo (Dynamic Image or Wordmark) */}
            <div className="flex-shrink-0 flex items-center">
              <Link href="/" className="group flex flex-col">
                {header.logoUrl || header.mobileLogoUrl ? (
                  <>
                    {header.mobileLogoUrl && (
                      <img
                        src={header.mobileLogoUrl}
                        alt={header.brandName || BRAND.name}
                        style={{ height: `${header.logoHeight || 36}px` }}
                        className="sm:hidden w-auto object-contain"
                      />
                    )}
                    <img
                      src={header.logoUrl || header.mobileLogoUrl}
                      alt={header.brandName || BRAND.name}
                      style={{ height: `${header.logoHeight || 36}px` }}
                      className={`${header.mobileLogoUrl ? "hidden sm:block" : "block"} w-auto object-contain`}
                    />
                  </>
                ) : (
                  <>
                    <span className="text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[var(--sf-title)] dark:text-white uppercase transition">
                      {header.brandName || BRAND.name}
                    </span>
                    {header.brandTagline && (
                      <span className="text-[10px] tracking-[0.22em] text-[var(--sf-subtitle)] group-hover:text-[var(--sf-menu-hover)] dark:group-hover:text-amber-400 uppercase -mt-0.5 transition">
                        {header.brandTagline}
                      </span>
                    )}
                  </>
                )}
              </Link>
            </div>

            {/* Dynamic Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-7">
              {isLoading ? (
                <div className="flex items-center space-x-6" aria-label="Loading navigation">
                  {[44, 58, 42, 46, 54, 78].map((w, idx) => (
                    <div
                      key={idx}
                      style={{ width: `${w}px` }}
                      className="h-3.5 rounded-full bg-zinc-200 dark:bg-zinc-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                activeNavItems.map((item) => {
                const enabledChildren = (item.children || []).filter((c) => c.enabled !== false);
                const hasMega = Boolean(item.megaMenuKey);
                const hasDropdown = !hasMega && enabledChildren.length > 0;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname?.startsWith(item.href);
                const isMenuOpen =
                  (hasMega && activeMegaMenuItem?.id === item.id) ||
                  (hasDropdown && openDropdownId === item.id);

                if (item.highlight) {
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                      className="relative group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-semibold tracking-wider uppercase hover:bg-amber-100 dark:hover:bg-amber-900 transition"
                    >
                      <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>{item.label}</span>
                      {item.badge && (
                        <span
                          className={`${
                            NAV_BADGE_CLASSES[item.badgeColor || "amber"] ||
                            NAV_BADGE_CLASSES.amber
                          } text-[9px] px-1.5 py-0.5 rounded-full font-bold`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => {
                      if (hasMega && item.megaMenuKey) {
                        setActiveMegaMenuItem(item);
                        setOpenDropdownId(null);
                      } else if (hasDropdown) {
                        setActiveMegaMenuItem(null);
                        setOpenDropdownId(item.id);
                      } else {
                        setActiveMegaMenuItem(null);
                        setOpenDropdownId(null);
                      }
                    }}
                  >
                    <Link
                      href={item.href}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                      className={`group/nav relative sf-nav tracking-wider uppercase transition-colors duration-200 py-2 inline-flex items-center gap-1 ${
                        isActive || isMenuOpen
                          ? "text-[var(--sf-menu-hover)] dark:text-amber-400 font-semibold"
                          : "text-[var(--sf-title)] dark:text-zinc-200 hover:text-[var(--sf-menu-hover)] dark:hover:text-amber-400"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span
                          className={`${
                            NAV_BADGE_CLASSES[item.badgeColor || "amber"] ||
                            NAV_BADGE_CLASSES.amber
                          } text-[9px] px-1.5 py-0.5 rounded-full font-bold ml-1`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {(hasMega || hasDropdown) && (
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isMenuOpen
                              ? "rotate-180 opacity-100 text-[var(--sf-menu-hover)] dark:text-amber-400"
                              : "opacity-60 group-hover/nav:opacity-100"
                          }`}
                        />
                      )}
                      <span
                        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--sf-menu-hover)] dark:bg-amber-400 origin-left transition-transform duration-200 ${
                          isActive || isMenuOpen
                            ? "scale-x-100"
                            : "scale-x-0 group-hover/nav:scale-x-100"
                        }`}
                      />
                    </Link>

                    {/* Standard Child Dropdown */}
                    {hasDropdown && openDropdownId === item.id && (
                      <div className="absolute left-0 top-full pt-1 w-56 z-50">
                        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg py-1.5">
                          {enabledChildren.map((sub) => (
                            <Link
                              key={sub.id}
                              href={sub.href}
                              target={sub.openInNewTab ? "_blank" : undefined}
                              rel={sub.openInNewTab ? "noopener noreferrer" : undefined}
                              onClick={() => setOpenDropdownId(null)}
                              className="flex items-center justify-between gap-2 px-4 py-2 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-amber-700"
                            >
                              <span>{sub.label}</span>
                              {sub.badge && (
                                <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-semibold uppercase">
                                  {sub.badge}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
              )}
            </nav>

            {/* Right Action Icons */}
            <div className="flex items-center space-x-1.5 sm:space-x-3">
              {/* Search Toggle */}
              {header.showSearch !== false && (
                <button
                  onClick={() => setSearchOpen(!searchOpen)}
                  className="p-2 rounded-lg text-[var(--sf-title)] dark:text-zinc-300 hover:text-[var(--sf-menu-hover)] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                  aria-label="Search catalog"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              <ThemeToggle />

              {/* Wishlist Link with Live Count */}
              {header.showWishlist !== false && (
                <Link
                  href="/wishlist"
                  className="relative w-9 h-9 rounded-lg text-[var(--sf-title)] dark:text-zinc-300 hover:text-[var(--sf-menu-hover)] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition inline-flex items-center justify-center"
                  aria-label="Wishlist"
                  title="Saved Wishlist"
                >
                  <Heart className="w-4 h-4" />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-[var(--sf-accent)] text-white text-[10px] leading-none rounded-full inline-flex items-center justify-center font-semibold shadow-sm">
                      {wishlistCount > 99 ? "99+" : wishlistCount}
                    </span>
                  )}
                </Link>
              )}

              {/* User Account Dropdown */}
              {header.showAccount !== false && (
                <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="p-2 text-[var(--sf-title)] dark:text-zinc-300 hover:text-[var(--sf-menu-hover)] dark:hover:text-white transition flex items-center gap-1"
                  aria-label="User account"
                >
                  <UserIcon className="w-4 h-4" />
                  {session?.user && (
                    <span className="hidden xl:inline text-xs font-medium max-w-[90px] truncate">
                      {session.user.name?.split(" ")[0]}
                    </span>
                  )}
                </button>

                {userDropdownOpen && (
                  <div
                    onMouseLeave={() => setUserDropdownOpen(false)}
                    className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    {session?.user ? (
                      <>
                        <div className="px-4 py-2 border-b border-zinc-100 dark:border-zinc-800">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {session.user.name}
                          </p>
                          <p className="text-[11px] text-zinc-500 truncate">{session.user.email}</p>
                          {isWholesale && (
                            <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded">
                              Wholesale Partner
                            </span>
                          )}
                        </div>

                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            Admin Control Panel
                          </Link>
                        )}

                        <Link
                          href="/account"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          <UserIcon className="w-4 h-4" />
                          My Account Profile
                        </Link>
                        <Link
                          href="/account/orders"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          <Package className="w-4 h-4" />
                          Order History
                        </Link>
                        <Link
                          href="/order-tracking"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          Track Shipment
                        </Link>
                        {(session.user as any)?.accountType === "wholesale" && (
                          <Link
                            href="/account/quotes"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                          >
                            <FileText className="w-4 h-4" />
                            My Bulk Quotes
                          </Link>
                        )}
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            signOut({ callbackUrl: "/" });
                          }}
                          className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-red-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition border-t border-zinc-100 dark:border-zinc-800 mt-1"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/login"
                          onClick={() => setUserDropdownOpen(false)}
                          className="block px-4 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          Log In
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setUserDropdownOpen(false)}
                          className="block px-4 py-2 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                        >
                          Create Retail Account
                        </Link>
                        <Link
                          href="/wholesale/register"
                          onClick={() => setUserDropdownOpen(false)}
                          className="block px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition border-t border-zinc-100 dark:border-zinc-800"
                        >
                          Register B2B Wholesale
                        </Link>
                      </>
                    )}
                  </div>
                )}
                </div>
              )}

              {/* Shopping Bag Trigger (Fixed Badge Alignment) */}
              {header.showCart !== false && (
                <button
                  type="button"
                  onClick={() => toggleCartDrawer(true)}
                  className="relative w-10 h-10 inline-flex items-center justify-center rounded-lg text-[var(--sf-title)] dark:text-zinc-100 hover:text-[var(--sf-menu-hover)] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                  aria-label="View shopping bag"
                >
                  <ShoppingBag className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[var(--sf-btn-bg)] text-[var(--sf-btn-text)] text-[10px] leading-none rounded-full inline-flex items-center justify-center font-semibold shadow-sm">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Search Overlay with Live Suggestions */}
        {searchOpen && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 shadow-xl animate-in fade-in duration-150">
            <div className="max-w-3xl mx-auto space-y-3">
              <form onSubmit={handleSearchSubmit} className="flex gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cashmere sweaters, tailored blazers, kurtis, polo, kids..."
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-500 dark:text-white"
                    autoFocus
                  />
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                  {isSearching && (
                    <Loader2 className="w-4 h-4 text-amber-600 animate-spin absolute right-3.5 top-3.5" />
                  )}
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs uppercase tracking-wider font-semibold rounded-md hover:opacity-90 transition"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>

              {/* Live Search Suggestions Dropdown */}
              {searchQuery.trim().length >= 2 && (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl overflow-hidden mt-2">
                  {searchResults.length > 0 ? (
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      <div className="px-4 py-2 bg-zinc-50 dark:bg-zinc-800/50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 flex justify-between items-center">
                        <span>Suggested Matches ({searchResults.length})</span>
                        <span className="text-[10px] lowercase text-zinc-400">press enter for all</span>
                      </div>
                      {searchResults.map((product) => {
                        const price = product.salePrice || product.discountPrice || product.basePrice || product.price;
                        const originalPrice = product.basePrice || product.price;
                        const hasDiscount = (product.salePrice && product.salePrice < product.basePrice) || (product.discountPrice && product.discountPrice < product.price);
                        const image = product.images?.[0] || product.media?.[0]?.url || "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=800&auto=format&fit=crop";

                        return (
                          <Link
                            key={product._id}
                            href={`/products/${product.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3.5 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition group"
                          >
                            <div className="relative w-12 h-14 bg-zinc-100 dark:bg-zinc-800 rounded overflow-hidden flex-shrink-0">
                              <Image
                                src={image}
                                alt={product.title}
                                fill
                                className="object-cover group-hover:scale-105 transition"
                                sizes="48px"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 truncate transition">
                                {product.title}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-500">
                                <span className="capitalize">{product.category}</span>
                                {product.subCategory && <span>&bull; {product.subCategory}</span>}
                                {product.isBulkAvailable && (
                                  <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 font-semibold px-1.5 py-0.2 rounded">
                                    Bulk Tier
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <span className="text-xs font-bold text-zinc-950 dark:text-white">
                                {formatCurrency(price)}
                              </span>
                              {hasDiscount && (
                                <span className="block text-[10px] text-zinc-400 line-through">
                                  {formatCurrency(originalPrice)}
                                </span>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                      <button
                        onClick={handleSearchSubmit}
                        className="w-full text-center py-2.5 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center justify-center gap-1.5 transition"
                      >
                        View all results for &ldquo;{searchQuery}&rdquo; <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : !isSearching ? (
                    <div className="p-6 text-center text-sm text-zinc-500">
                      No matching products found for &ldquo;<span className="font-semibold text-zinc-800 dark:text-zinc-200">{searchQuery}</span>&rdquo;.
                      <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
                        <span className="text-xs text-zinc-400">Popular:</span>
                        {["Men", "Women", "Shirts", "Polo", "Hoodies"].map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setSearchQuery(tag)}
                            className="text-xs px-2.5 py-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:text-amber-600 rounded text-zinc-600 dark:text-zinc-400 transition"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mega Menu Dropdown */}
        {activeMegaMenuItem && activeMegaMenuItem.megaMenuKey && (
          <MegaMenu
            categorySlug={activeMegaMenuItem.megaMenuKey}
            department={
              departments.find(
                (d) =>
                  d.slug?.toLowerCase() ===
                  activeMegaMenuItem.megaMenuKey?.toLowerCase()
              ) || null
            }
            config={activeMegaMenuItem.megaMenuConfig}
            onClose={() => setActiveMegaMenuItem(null)}
          />
        )}
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col bg-white dark:bg-zinc-950 overflow-y-auto p-6">
          <div className="flex justify-between items-center pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <span className="text-lg font-semibold uppercase tracking-wider">
              {header.brandName || BRAND.name}
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-zinc-600 dark:text-zinc-400"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="py-6 space-y-4">
            {activeNavItems.map((item) => {
              const enabledChildren = (item.children || []).filter((c) => c.enabled !== false);
              return (
                <div key={item.id} className="space-y-2">
                  <Link
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block text-base font-medium ${
                      item.highlight
                        ? "text-amber-700 dark:text-amber-400 font-semibold"
                        : "text-zinc-900 dark:text-zinc-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                  {enabledChildren.length > 0 && (
                    <div className="pl-4 border-l border-zinc-200 dark:border-zinc-800 space-y-1.5">
                      {enabledChildren.map((sub) => (
                        <Link
                          key={sub.id}
                          href={sub.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block text-sm text-zinc-600 dark:text-zinc-400"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <Link
              href={header.announcementTrackHref || "/order-tracking"}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400 pt-2"
            >
              <Truck className="w-4 h-4" /> {header.announcementTrackLabel || "Track Order"}
            </Link>
          </div>

          <div className="mt-auto pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
            {session?.user ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold">{session.user.name}</p>
                <Link
                  href="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm text-zinc-600 dark:text-zinc-400"
                >
                  My Account Profile
                </Link>
                <Link
                  href="/account/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm text-zinc-600 dark:text-zinc-400"
                >
                  Order History
                </Link>
                {(session.user as any)?.accountType === "wholesale" && (
                  <Link
                    href="/account/quotes"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block text-sm text-zinc-600 dark:text-zinc-400"
                  >
                    My Bulk Quotes
                  </Link>
                )}
                <button
                  onClick={() => signOut()}
                  className="text-sm text-red-600 font-medium"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center py-2.5 bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-semibold uppercase tracking-wider rounded"
                >
                  Log In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center py-2.5 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold uppercase tracking-wider rounded"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

