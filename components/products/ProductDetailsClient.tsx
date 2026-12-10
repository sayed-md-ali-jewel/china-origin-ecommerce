"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  IProduct,
  IProductColor,
  IProductSize,
  IProductVariant,
  IProductMedia,
  IReview,
} from "@/types";
import { resolvePrice } from "@/lib/pricing";
import { STANDARD_COLORS } from "@/lib/constants";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import ProductCard from "./ProductCard";
import { ProductGallery } from "./pdp/ProductGallery";
import { Lightbox } from "./pdp/Lightbox";
import { PriceBlock } from "./pdp/PriceBlock";
import { SizeGuideDrawer } from "./pdp/SizeGuideDrawer";
import { DeliveryEstimator } from "./pdp/DeliveryEstimator";
import { ProductAccordions } from "./pdp/ProductAccordions";
import { BulkPricingPanel } from "./pdp/BulkPricingPanel";
import { ReviewsSection } from "./pdp/ReviewsSection";
import { FrequentlyBoughtTogether } from "./pdp/FrequentlyBoughtTogether";
import { RecentlyViewed } from "./pdp/RecentlyViewed";
import { formatBDT } from "./pdp/formatBDT";
import {
  ShoppingBag,
  Heart,
  Share2,
  Ruler,
  Star,
  Plus,
  Minus,
  Zap,
  ChevronRight,
  ArrowLeft,
  Bell,
  ShieldCheck,
  Award,
  Truck,
  RotateCcw,
  Building2,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

interface ProductDetailsClientProps {
  product: IProduct;
  relatedProducts: IProduct[];
  fbtProducts?: IProduct[];
  initialReviews: IReview[];
}

const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111111",
  "jet black": "#111111",
  white: "#FFFFFF",
  "crisp white": "#FFFFFF",
  navy: "#1B2A4A",
  "navy blue": "#1B2A4A",
  gray: "#8E9196",
  grey: "#8E9196",
  "heather gray": "#8E9196",
  sand: "#D2BBA0",
  "desert sand": "#D2BBA0",
  khaki: "#C3B091",
  olive: "#4B5320",
  "olive green": "#4B5320",
  burgundy: "#631A24",
  camel: "#C19A6B",
  brown: "#5c4033",
  blue: "#2563eb",
  red: "#dc2626",
  green: "#16a34a",
  yellow: "#eab308",
  pink: "#ec4899",
  beige: "#f5f5dc",
};

function getHex(name: string): string {
  const norm = name.toLowerCase().trim();
  if (COLOR_HEX_MAP[norm]) return COLOR_HEX_MAP[norm];
  const found = STANDARD_COLORS.find((c) => c.name.toLowerCase() === norm);
  return found ? found.hex : "#333333";
}

export default function ProductDetailsClient({
  product,
  relatedProducts,
  fbtProducts = [],
  initialReviews,
}: ProductDetailsClientProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { addItem, setFbtSourceProductId } = useCartStore();

  const normalizedColors: IProductColor[] = useMemo(() => {
    if (!product.colors || product.colors.length === 0) {
      return [
        {
          _id: "col-default",
          name: "Standard",
          hex: "#111111",
          images: product.images || [],
          order: 0,
        },
      ];
    }
    return product.colors.map((c, i) => {
      if (typeof c === "string") {
        return {
          _id: `col-${i}`,
          name: c,
          hex: getHex(c),
          images:
            product.images && product.images[i]
              ? [product.images[i]]
              : product.images || [],
          order: i,
        };
      }
      return {
        _id: c._id || `col-${i}`,
        name: c.name,
        hex: c.hex || getHex(c.name),
        images:
          c.images && c.images.length > 0 ? c.images : product.images || [],
        order: c.order ?? i,
        priceOverride: c.priceOverride,
      };
    });
  }, [product.colors, product.images]);

  const normalizedSizes: IProductSize[] = useMemo(() => {
    if (!product.sizes || product.sizes.length === 0) {
      return [{ _id: "sz-default", name: "Standard", order: 0 }];
    }
    return product.sizes.map((s, i) => {
      if (typeof s === "string") {
        return { _id: `sz-${i}`, name: s, order: i };
      }
      return {
        _id: s._id || `sz-${i}`,
        name: s.name,
        order: s.order ?? i,
        priceOverride: s.priceOverride,
      };
    });
  }, [product.sizes]);

  const [selectedColor, setSelectedColor] = useState<IProductColor | null>(
    normalizedColors[0] || null,
  );
  const [selectedSize, setSelectedSize] = useState<IProductSize | null>(
    normalizedSizes.length === 1 ? normalizedSizes[0] : null,
  );
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [notifyContact, setNotifyContact] = useState("");
  const [notifySubmitted, setNotifySubmitted] = useState(false);
  const [outOfStockNotifySize, setOutOfStockNotifySize] = useState<
    string | null
  >(null);

  const [highlightMissing, setHighlightMissing] = useState<{
    color?: boolean;
    size?: boolean;
  }>({});

  const ctaRef = useRef<HTMLDivElement>(null);
  const [showStickyMobileBar, setShowStickyMobileBar] = useState(false);

  useEffect(() => {
    if (!ctaRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyMobileBar(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(ctaRef.current);
    return () => observer.disconnect();
  }, []);

  const isAuthenticated = Boolean(session?.user);
  const isVerifiedB2B = Boolean(
    (session?.user as any)?.role === "b2b" ||
    (session?.user as any)?.isWholesaleApproved,
  );

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isWishlisted = useWishlistStore((s) =>
    mounted
      ? isAuthenticated
        ? s.authIds.includes(String(product._id))
        : s.guestIds.includes(String(product._id))
      : false,
  );
  const toggleWishlistItem = useWishlistStore((s) => s.toggleItem);

  const galleryMedia: IProductMedia[] = useMemo(() => {
    if (product.media && product.media.length > 0) {
      if (selectedColor) {
        const colorMedia = product.media.filter(
          (m) =>
            m.colorId === selectedColor._id ||
            m.colorId === selectedColor.name ||
            !m.colorId,
        );
        if (colorMedia.length > 0) return colorMedia;
      }
      return product.media;
    }

    const imgs =
      selectedColor?.images && selectedColor.images.length > 0
        ? selectedColor.images
        : product.images && product.images.length > 0
          ? product.images
          : [
              "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900",
            ];

    return imgs.map((img, i) => ({
      _id: `med-${i}`,
      type: "image",
      url: img,
      provider: "upload",
      poster: img,
      order: i,
    }));
  }, [product.media, product.images, selectedColor]);

  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  const activePrice = useMemo(() => {
    return resolvePrice(
      product,
      selectedColor ? selectedColor._id || selectedColor.name : null,
      selectedSize ? selectedSize.name : null,
    );
  }, [product, selectedColor, selectedSize]);

  const basePrice = Number(product.basePrice || product.price || activePrice);

  const getSizeStock = (sizeName: string): number => {
    if (!selectedColor) return 10;
    if (product.variants && product.variants.length > 0) {
      const v = product.variants.find((variant) => {
        const colMatch =
          variant.colorId === selectedColor._id ||
          variant.colorId.toLowerCase() === selectedColor.name.toLowerCase();
        const szMatch = variant.size.toLowerCase() === sizeName.toLowerCase();
        return colMatch && szMatch;
      });
      return v ? v.stock : 0;
    }
    if (product.variantsStock && product.variantsStock.length > 0) {
      const vs = product.variantsStock.find(
        (v) =>
          v.color.toLowerCase() === selectedColor.name.toLowerCase() &&
          v.size.toLowerCase() === sizeName.toLowerCase(),
      );
      return vs ? vs.stock : 0;
    }
    return 25;
  };

  const isColorOutOfStock = (color: IProductColor) => {
    if (!product.variants || product.variants.length === 0) return false;
    const cid = color._id || color.name;
    const colorVariants = product.variants.filter(
      (v) =>
        v.colorId === cid ||
        v.colorId.toLowerCase() === color.name.toLowerCase(),
    );
    return (
      colorVariants.length > 0 &&
      colorVariants.every((v) => (v.stock || 0) <= 0)
    );
  };

  const activeVariant = useMemo<IProductVariant | undefined>(() => {
    if (!product.variants || !selectedColor || !selectedSize) return undefined;
    return product.variants.find((v) => {
      const colMatch =
        v.colorId === selectedColor._id ||
        v.colorId.toLowerCase() === selectedColor.name.toLowerCase();
      const szMatch = v.size.toLowerCase() === selectedSize.name.toLowerCase();
      return colMatch && szMatch;
    });
  }, [product.variants, selectedColor, selectedSize]);

  const isCurrentSelectionOutOfStock = activeVariant
    ? activeVariant.stock <= 0
    : selectedSize
      ? getSizeStock(selectedSize.name) <= 0
      : false;
  const lowStockCount =
    activeVariant && activeVariant.stock > 0 && activeVariant.stock <= 5
      ? activeVariant.stock
      : null;

  const validateOptionsSelected = (): boolean => {
    const missing: { color?: boolean; size?: boolean } = {};
    if (!selectedColor) missing.color = true;
    if (!selectedSize) missing.size = true;

    if (missing.color || missing.size) {
      setHighlightMissing(missing);
      toast.error(
        missing.size
          ? "Please select your Size before adding to bag"
          : "Please choose a Color",
      );
      return false;
    }
    setHighlightMissing({});
    return true;
  };

  const handleAddToCart = () => {
    if (!validateOptionsSelected()) return;
    if (isCurrentSelectionOutOfStock) {
      toast.error("This color and size combination is currently out of stock");
      return;
    }

    addItem({
      productId: product._id,
      title: product.title,
      slug: product.slug,
      image:
        selectedColor?.images?.[0] ||
        galleryMedia[0]?.url ||
        "/placeholder.jpg",
      basePrice: activePrice,
      quantity,
      size: selectedSize!.name,
      color: selectedColor!.name,
      moq: product.moq || 1,
      bulkPricing: product.bulkPricing || [],
      isBulkAvailable: product.isBulkAvailable || false,
    });

    toast.success(
      `Added ${quantity}× ${product.title} (${selectedColor!.name} / ${selectedSize!.name}) to bag`,
    );
  };

  const handleBuyNow = () => {
    if (!validateOptionsSelected()) return;
    if (isCurrentSelectionOutOfStock) {
      toast.error("This color and size combination is currently out of stock");
      return;
    }

    addItem({
      productId: product._id,
      title: product.title,
      slug: product.slug,
      image:
        selectedColor?.images?.[0] ||
        galleryMedia[0]?.url ||
        "/placeholder.jpg",
      basePrice: activePrice,
      quantity,
      size: selectedSize!.name,
      color: selectedColor!.name,
      moq: product.moq || 1,
      bulkPricing: product.bulkPricing || [],
      isBulkAvailable: product.isBulkAvailable || false,
    });
    router.push("/checkout");
  };

  const handleToggleWishlist = async () => {
    const res = await toggleWishlistItem(String(product._id), isAuthenticated);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(
        res.isWishlisted ? "Saved to wishlist" : "Removed from wishlist",
      );
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Product link copied");
      setTimeout(() => setCopiedLink(false), 1500);
    } catch {
      // Ignore
    }
    setShareOpen(false);
  };

  const discountPct =
    basePrice > activePrice && activePrice > 0
      ? Math.round(((basePrice - activePrice) / basePrice) * 100)
      : 0;

  const hasBulk =
    product.isBulkAvailable ||
    (product.bulkTiers && product.bulkTiers.length > 0) ||
    (product.bulkPricing && product.bulkPricing.length > 0);

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 xl:px-12 py-6 lg:py-10 space-y-12">
      {/* Top Breadcrumb + Back + Share */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5"
        >
          <Link
            href="/"
            className="text-[var(--sf-subtitle)] hover:text-[var(--sf-accent)] dark:hover:text-white transition-colors"
          >
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[var(--sf-subtitle)] opacity-60" />
          <Link
            href={`/${product.category || "shop"}`}
            className="capitalize text-[var(--sf-subtitle)] hover:text-[var(--sf-accent)] dark:hover:text-white transition-colors"
          >
            {product.category}
          </Link>
          {product.subCategory && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--sf-subtitle)] opacity-60" />
              <Link
                href={`/shop?category=${encodeURIComponent(product.subCategory)}`}
                className="text-[var(--sf-subtitle)] hover:text-[var(--sf-accent)] dark:hover:text-white transition-colors"
              >
                {product.subCategory}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 text-[var(--sf-subtitle)] opacity-60" />
          <span className="font-semibold text-[var(--sf-accent)] dark:text-zinc-100 truncate max-w-[200px]">
            {product.title}
          </span>
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to results
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShareOpen((p) => !p)}
              aria-label="Share product"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            {shareOpen && (
              <div className="absolute right-0 top-full z-30 mt-1.5 w-44 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : null}
                  Copy link
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `${product.title} — ${typeof window !== "undefined" ? window.location.href : ""}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg px-3 py-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                    typeof window !== "undefined" ? window.location.href : "",
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg px-3 py-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  Facebook
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Above-The-Fold 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Cols: Gallery */}
        <div className="lg:col-span-7">
          <ProductGallery
            title={product.title}
            media={galleryMedia}
            activeIndex={activeMediaIndex}
            onSelectIndex={setActiveMediaIndex}
            onOpenLightbox={() => setLightboxOpen(true)}
            discountBadge={discountPct > 0 ? `${discountPct}% OFF` : null}
          />
        </div>

        {/* Right 5 Cols: Sticky Buy Box */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="max-w-[560px] space-y-5">
            {/* Brand + Rating */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--sf-accent)] dark:text-amber-400">
                  {product.brand || "China Origin"} · {product.category} /{" "}
                  {product.subCategory || "Apparel"}
                </span>
                <a
                  href="#customer-reviews"
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    {(
                      (product as any).ratings?.average ||
                      (product as any).rating ||
                      5.0
                    ).toFixed(1)}
                  </span>
                  <span>({initialReviews.length} reviews)</span>
                </a>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[var(--sf-title)] dark:text-white leading-tight">
                {product.title}
              </h1>
            </div>

            {/* Price Block */}
            <PriceBlock activePrice={activePrice} basePrice={basePrice} />

            {/* Short Description */}
            {product.description && (
              <p className="text-sm leading-relaxed text-[var(--sf-subtitle)] dark:text-zinc-300 line-clamp-3">
                {product.description}
              </p>
            )}

            {/* Color Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  Color:{" "}
                  <span className="font-medium normal-case text-zinc-600 dark:text-zinc-400">
                    {selectedColor?.name || "Select"}
                  </span>
                </span>
                <span className="text-[11px] text-zinc-400">
                  {normalizedColors.length} color
                  {normalizedColors.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {normalizedColors.map((color) => {
                  const active =
                    selectedColor?._id === color._id ||
                    selectedColor?.name === color.name;
                  const oos = isColorOutOfStock(color);
                  return (
                    <button
                      key={color._id || color.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(color);
                        setActiveMediaIndex(0);
                        setHighlightMissing((p) => ({ ...p, color: false }));
                      }}
                      title={oos ? `${color.name} (Out of stock)` : color.name}
                      aria-label={`Select color ${color.name}`}
                      className={`relative h-10 w-10 rounded-full border p-0.5 transition-all ${
                        active
                          ? "ring-2 ring-[var(--sf-accent)] ring-offset-2 border-[var(--sf-accent)] dark:ring-white dark:ring-offset-zinc-950"
                          : "border-zinc-300 hover:scale-105 dark:border-zinc-700"
                      } ${oos ? "opacity-45" : ""}`}
                    >
                      <span
                        className="block h-full w-full rounded-full overflow-hidden border border-black/10"
                        style={{ backgroundColor: color.hex || "#222" }}
                      >
                        {color.images?.[0] && (
                          <img
                            src={color.images[0]}
                            alt={color.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </span>
                      {oos && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="h-[1.5px] w-full rotate-45 bg-zinc-700 dark:bg-zinc-200" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector */}
            <div
              className={`space-y-2.5 rounded-xl transition-all ${
                highlightMissing.size
                  ? "ring-2 ring-rose-500 p-2.5 -mx-2.5 bg-rose-50/40 dark:bg-rose-950/20"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  Size:{" "}
                  <span className="font-medium normal-case text-zinc-600 dark:text-zinc-400">
                    {selectedSize?.name || "Please select"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sf-accent)] hover:underline dark:text-amber-400"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  Size Guide
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {normalizedSizes.map((sz) => {
                  const stock = getSizeStock(sz.name);
                  const oos = stock <= 0;
                  const active = selectedSize?.name === sz.name;

                  return (
                    <button
                      key={sz._id || sz.name}
                      type="button"
                      onClick={() => {
                        if (oos) {
                          setOutOfStockNotifySize(sz.name);
                          setNotifySubmitted(false);
                          return;
                        }
                        setSelectedSize(sz);
                        setOutOfStockNotifySize(null);
                        setHighlightMissing((p) => ({ ...p, size: false }));
                      }}
                      title={
                        oos
                          ? "Out of stock — click to notify me"
                          : `Select size ${sz.name}`
                      }
                      className={`min-h-[44px] min-w-[52px] rounded-xl border px-3.5 text-xs font-bold transition-all ${
                        oos
                          ? "border-dashed border-zinc-200 bg-zinc-50 text-zinc-400 line-through hover:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
                          : active
                            ? "border-[var(--sf-tab-active-bg)] bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] shadow-sm dark:border-white dark:bg-white dark:text-zinc-950"
                            : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      }`}
                    >
                      {sz.name}
                    </button>
                  );
                })}
              </div>

              {highlightMissing.size && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  Please choose a size above before adding to your bag.
                </p>
              )}

              {lowStockCount !== null && (
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Only {lowStockCount} left in {selectedColor?.name} /{" "}
                  {selectedSize?.name}
                </p>
              )}

              {/* Out-of-Stock Notify Me Inline Capture */}
              {outOfStockNotifySize && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs space-y-2 dark:border-amber-900/50 dark:bg-amber-950/20">
                  {notifySubmitted ? (
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      We&apos;ll notify you as soon as size{" "}
                      {outOfStockNotifySize} is restocked!
                    </p>
                  ) : (
                    <>
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                        <Bell className="h-3.5 w-3.5 text-amber-600" />
                        Size {outOfStockNotifySize} is out of stock. Notify me
                        when available:
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={notifyContact}
                          onChange={(e) => setNotifyContact(e.target.value)}
                          placeholder="Email or phone number"
                          className="h-9 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!notifyContact.trim()) return;
                            setNotifySubmitted(true);
                            toast.success(
                              `Restock alert set for size ${outOfStockNotifySize}`,
                            );
                          }}
                          className="h-9 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white dark:bg-white dark:text-zinc-950"
                        >
                          Notify Me
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Quantity + Primary CTAs */}
            <div ref={ctaRef} className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                {/* Quantity Stepper */}
                <div className="inline-flex h-12 items-center rounded-xl border border-zinc-200 bg-white px-1.5 dark:border-zinc-700 dark:bg-zinc-900">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-bold tabular-nums text-zinc-950 dark:text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Add to Shopping Bag */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isCurrentSelectionOutOfStock}
                  className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--sf-btn-bg)] px-5 text-xs font-bold uppercase tracking-wider text-[var(--sf-btn-text)] shadow-sm hover:bg-[var(--sf-btn-hover)] active:scale-[0.99] transition-all disabled:opacity-50 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Shopping Bag
                </button>

                {/* Wishlist */}
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  aria-label={
                    isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                  }
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                    isWishlisted
                      ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  <Heart
                    className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isCurrentSelectionOutOfStock}
                className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--sf-accent)] px-5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50"
              >
                <Zap className="h-4 w-4 fill-current" />
                Buy Now — Express Checkout
              </button>
            </div>

            {/* Delivery & Policy Box */}
            <DeliveryEstimator />

            {/* Compact Trust Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>Artisanal Quality</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>Express Delivery</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>Verified B2B</span>
              </div>
              <div className="flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>7-Day Exchange</span>
              </div>
            </div>

            {/* Product Details Accordions */}
            <ProductAccordions
              description={product.description}
              fabricSpecs={(product as any).fabricSpecs}
              fitGuide={(product as any).fitGuide}
              bulletPoints={(product as any).bulletPoints}
            />
          </div>
        </div>
      </div>

      {/* Complete the Look / Frequently Bought Together */}
      <FrequentlyBoughtTogether
        currentProduct={product}
        currentPrice={activePrice}
        currentImage={galleryMedia[0]?.url || "/placeholder.jpg"}
        companions={fbtProducts.length > 0 ? fbtProducts : relatedProducts}
        bundleDiscountPercent={product.fbtDiscountPercent || 0}
        onAddBundle={(bundleItems, appliedDiscountPercent) => {
          if (appliedDiscountPercent > 0) {
            setFbtSourceProductId(product._id);
          }
          bundleItems.forEach((item) => {
            const rawPrice =
              item._id === product._id
                ? activePrice
                : item.salePrice && item.salePrice > 0
                  ? item.salePrice
                  : item.basePrice || item.price || 0;
            const p =
              appliedDiscountPercent > 0
                ? Math.round(
                    rawPrice * (1 - appliedDiscountPercent / 100) * 100,
                  ) / 100
                : rawPrice;
            const col =
              item._id === product._id
                ? selectedColor?.name || "Standard"
                : (typeof item.colors?.[0] === "string"
                    ? item.colors[0]
                    : (item.colors?.[0] as any)?.name) || "Standard";
            const sz =
              item._id === product._id
                ? selectedSize?.name || "M"
                : (typeof item.sizes?.[0] === "string"
                    ? item.sizes[0]
                    : (item.sizes?.[0] as any)?.name) || "M";
            addItem({
              productId: item._id,
              title: item.title,
              slug: item.slug,
              image: item.images?.[0] || "/placeholder.jpg",
              basePrice: p,
              quantity: 1,
              size: sz,
              color: col,
              moq: item.moq || 1,
              bulkPricing: item.bulkPricing || [],
              isBulkAvailable: item.isBulkAvailable || false,
              isFbtBundle: true,
              fbtBundleId: `fbt-${product._id}`,
              fbtDiscountPercent: appliedDiscountPercent,
            });
          });
          toast.success(
            `Added ${bundleItems.length} items to your shopping bag`,
          );
        }}
      />

      {/* B2B / Wholesale Panel */}
      {hasBulk && (
        <BulkPricingPanel
          isVerifiedB2B={isVerifiedB2B}
          moq={product.moq || 25}
          sizeSetPacks={(product as any).sizeSetPacks}
          retailPrice={activePrice}
          bulkTiers={product.bulkTiers}
          bulkPricing={product.bulkPricing}
          productId={product._id}
          onAddBulkOrder={(bulkQty, unitPrice) => {
            if (!selectedColor || !selectedSize) {
              toast.error("Please select a color and size first");
              return;
            }
            addItem({
              productId: product._id,
              title: product.title,
              slug: product.slug,
              image:
                selectedColor.images?.[0] ||
                galleryMedia[0]?.url ||
                "/placeholder.jpg",
              basePrice: unitPrice,
              quantity: bulkQty,
              size: selectedSize.name,
              color: selectedColor.name,
              moq: product.moq || 1,
              bulkPricing: product.bulkPricing || [],
              isBulkAvailable: true,
            });
            toast.success(`Added ${bulkQty} pcs wholesale order to bag`);
          }}
        />
      )}

      {/* Customer Reviews */}
      <ReviewsSection
        productId={product._id}
        initialReviews={initialReviews}
        averageRating={
          (product as any).ratings?.average || (product as any).rating || 5.0
        }
        reviewCount={
          (product as any).ratings?.count ||
          (product as any).numReviews ||
          initialReviews.length
        }
      />

      {/* You May Also Admire (5 per row on 1400px desktop) */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-[var(--sf-border)] dark:border-zinc-800 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold tracking-tight text-[var(--sf-title)] dark:text-white">
              You May Also Admire
            </h2>
            <Link
              href="/shop"
              className="text-xs font-bold uppercase tracking-wider text-[var(--sf-accent)] hover:underline dark:text-amber-400"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
            {relatedProducts.slice(0, 5).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      <RecentlyViewed currentProduct={product} />

      {/* Storefront Trust Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
        {[
          {
            icon: Award,
            title: "Artisanal Quality",
            desc: "Combed luxury textiles & tailored stitching",
          },
          {
            icon: Truck,
            title: "Global Express Delivery",
            desc: "24–48h Dhaka dispatch & nationwide tracking",
          },
          {
            icon: ShieldCheck,
            title: "Verified B2B Supply",
            desc: "Direct atelier pricing for bulk partners",
          },
          {
            icon: RotateCcw,
            title: "Seamless Exchanges",
            desc: "7-day easy size exchange guarantee",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--sf-page-bg)] border border-[var(--sf-border)] text-[var(--sf-accent)] dark:bg-zinc-950 dark:border-zinc-800">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--sf-title)] dark:text-white">
                  {item.title}
                </p>
                <p className="text-[11px] text-[var(--sf-subtitle)] dark:text-zinc-400">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Size Guide Drawer */}
      <SizeGuideDrawer
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        category={product.category}
        fitGuide={(product as any).fitGuide}
        customSizeGuide={
          (product as any).resolvedSizeGuide || (product as any).customSizeGuide
        }
        availableSizes={normalizedSizes.map((s) => s.name)}
        onApplySuggestedSize={(szName) => {
          const match = normalizedSizes.find(
            (s) => s.name.toLowerCase() === szName.toLowerCase(),
          );
          if (match) setSelectedSize(match);
        }}
      />

      {/* Lightbox */}
      <Lightbox
        open={lightboxOpen}
        title={product.title}
        media={galleryMedia}
        activeIndex={activeMediaIndex}
        onSelectIndex={setActiveMediaIndex}
        onClose={() => setLightboxOpen(false)}
      />

      {/* Mobile Sticky Purchase Bar (shows after main CTAs scroll out of view) */}
      {showStickyMobileBar && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur border-t border-zinc-200 dark:border-zinc-800 p-3 sm:hidden shadow-2xl flex items-center gap-2.5">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {product.title}
            </p>
            <p className="text-xs font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
              {formatBDT(activePrice)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isCurrentSelectionOutOfStock}
            className="px-3.5 py-2.5 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-xl text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
          >
            Add to Bag
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isCurrentSelectionOutOfStock}
            className="px-3.5 py-2.5 bg-amber-600 text-white rounded-xl text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
          >
            Buy Now
          </button>
        </div>
      )}
    </div>
  );
}
