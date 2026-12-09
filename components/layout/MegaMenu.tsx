"use client";

import Link from "next/link";
import Image from "next/image";
import { CATEGORIES } from "@/lib/constants";
import { IMegaMenuConfig, INavChildItem } from "@/lib/siteSettingsDefaults";
import { ArrowRight } from "lucide-react";

export interface MegaMenuDepartment {
  name: string;
  slug: string;
  href?: string;
  image: string;
  subCategories: string[];
}

interface MegaMenuProps {
  categorySlug: string;
  department?: MegaMenuDepartment | null;
  config?: IMegaMenuConfig;
  onClose: () => void;
}

export default function MegaMenu({
  categorySlug,
  department,
  config,
  onClose,
}: MegaMenuProps) {
  const staticFallback = CATEGORIES.find((c) => c.slug === categorySlug);
  const dept: MegaMenuDepartment | null =
    department ||
    (staticFallback
      ? {
          name: staticFallback.name,
          slug: staticFallback.slug,
          href: `/${staticFallback.slug}`,
          image: staticFallback.image,
          subCategories: [...staticFallback.subCategories],
        }
      : null);

  const slug = dept?.slug || (categorySlug !== "custom" ? categorySlug : "shop");
  const deptName = dept?.name || (categorySlug === "custom" ? "Featured" : categorySlug);
  const baseHref = dept?.href || `/${slug}`;

  const defaultCol1: INavChildItem[] = (dept?.subCategories || [])
    .slice(0, 4)
    .map((sub, i) => ({
      id: `d1-${i}`,
      label: sub,
      href: `${baseHref}?subCategory=${encodeURIComponent(sub)}`,
      enabled: true,
    }));

  const defaultCol2: INavChildItem[] = (dept?.subCategories || [])
    .slice(4)
    .map((sub, i) => ({
      id: `d2-${i}`,
      label: sub,
      href: `${baseHref}?subCategory=${encodeURIComponent(sub)}`,
      enabled: true,
    }));

  const col1Links =
    config?.col1Links && config.col1Links.length > 0
      ? config.col1Links.filter((l) => l.enabled !== false)
      : defaultCol1;

  const col2Links =
    config?.col2Links && config.col2Links.length > 0
      ? config.col2Links.filter((l) => l.enabled !== false)
      : defaultCol2;

  const showBulkLink = config?.showBulkLink !== false;
  const bulkLinkLabel = config?.bulkLinkLabel?.trim() || "Bulk & Wholesale Available";
  const bulkLinkHref =
    config?.bulkLinkHref?.trim() || `${baseHref}?isBulkAvailable=true`;

  const showPromoCard = config?.showPromoCard !== false;
  const promoImage =
    config?.promoImage?.trim() ||
    dept?.image ||
    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800";
  const promoEyebrow = config?.promoEyebrow?.trim() || "Seasonal Lookbook";
  const promoTitle = config?.promoTitle?.trim() || `${deptName} New Arrivals`;
  const promoLinkText = config?.promoLinkText?.trim() || "Explore Capsule";
  const promoHref = config?.promoHref?.trim() || `${baseHref}?sort=newest`;

  const showB2BCard = config?.showB2BCard !== false;
  const b2bEyebrow = config?.b2bEyebrow?.trim() || "B2B Bulk Direct";
  const b2bTitle = config?.b2bTitle?.trim() || `Order ${deptName} in Bulk`;
  const b2bDescription =
    config?.b2bDescription?.trim() ||
    "Factory-direct pricing on orders starting from 20 pcs. Tier discounts up to 45% off retail.";
  const b2bLinkText = config?.b2bLinkText?.trim() || "Bulk Order Sheet";
  const b2bHref = config?.b2bHref?.trim() || "/bulk-order";

  return (
    <div
      onMouseLeave={onClose}
      className="absolute top-full left-0 w-full bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 shadow-xl py-8 px-12 z-40 transition-all duration-300"
    >
      <div className="sf-container grid grid-cols-12 gap-8 items-start">
        {/* Subcategories column 1 */}
        <div className="col-span-3 space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
            {config?.col1Title?.trim() || `${deptName}'s Apparel`}
          </p>
          <ul className="space-y-2.5">
            {col1Links.map((link) => (
              <li key={link.id}>
                <Link
                  href={link.href || baseHref}
                  target={link.openInNewTab ? "_blank" : undefined}
                  rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                  onClick={onClose}
                  className="text-[12.5px] text-zinc-700 dark:text-zinc-300 hover:text-[var(--sf-menu-hover)] dark:hover:text-amber-400 hover:translate-x-1 inline-flex items-center gap-1.5 transition duration-150"
                >
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">
                      {link.badge}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Subcategories column 2 */}
        <div className="col-span-3 space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
            {config?.col2Title?.trim() || "Wardrobe Essentials"}
          </p>
          <ul className="space-y-2.5">
            {col2Links.map((link) => (
              <li key={link.id}>
                <Link
                  href={link.href || baseHref}
                  target={link.openInNewTab ? "_blank" : undefined}
                  rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                  onClick={onClose}
                  className="text-[12.5px] text-zinc-700 dark:text-zinc-300 hover:text-[var(--sf-menu-hover)] dark:hover:text-amber-400 hover:translate-x-1 inline-flex items-center gap-1.5 transition duration-150"
                >
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">
                      {link.badge}
                    </span>
                  )}
                </Link>
              </li>
            ))}
            {showBulkLink && (
              <li>
                <Link
                  href={bulkLinkHref}
                  onClick={onClose}
                  className="text-[12.5px] font-semibold text-[var(--sf-accent)] dark:text-amber-400 hover:underline flex items-center gap-1.5"
                >
                  {bulkLinkLabel} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            )}
          </ul>
        </div>

        {/* Featured Visual Box */}
        {(showPromoCard || showB2BCard) && (
          <div className="col-span-6 grid grid-cols-2 gap-4">
            {showPromoCard && (
              <div
                className={`relative h-48 rounded-lg overflow-hidden group bg-zinc-100 dark:bg-zinc-900 ${
                  !showB2BCard ? "col-span-2" : ""
                }`}
              >
                <Image
                  src={promoImage}
                  alt={promoTitle}
                  fill
                  className="object-cover group-hover:scale-105 transition duration-500"
                  sizes="300px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex flex-col justify-end">
                  <span className="text-[10px] uppercase font-bold text-amber-300 tracking-widest">
                    {promoEyebrow}
                  </span>
                  <h4 className="text-white font-serif text-lg leading-tight font-medium">
                    {promoTitle}
                  </h4>
                  <Link
                    href={promoHref}
                    onClick={onClose}
                    className="text-xs text-white underline underline-offset-4 mt-1 hover:text-amber-200"
                  >
                    {promoLinkText}
                  </Link>
                </div>
              </div>
            )}

            {showB2BCard && (
              <div
                className={`bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-100 dark:border-zinc-800 rounded-lg p-5 flex flex-col justify-between ${
                  !showPromoCard ? "col-span-2" : ""
                }`}
              >
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                    {b2bEyebrow}
                  </span>
                  <h4 className="text-zinc-900 dark:text-zinc-100 font-serif text-base font-semibold mt-1">
                    {b2bTitle}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-2">{b2bDescription}</p>
                </div>
                <Link
                  href={b2bHref}
                  onClick={onClose}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400 hover:underline"
                >
                  {b2bLinkText} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
