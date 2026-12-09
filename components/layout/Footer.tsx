"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DEFAULT_SITE_SETTINGS,
  ISiteSettingsData,
} from "@/lib/siteSettingsDefaults";
import { toast } from "sonner";
import { ArrowRight, ShieldCheck, Truck, RefreshCw, Award } from "lucide-react";

const PILLAR_ICONS = {
  award: Award,
  truck: Truck,
  shield: ShieldCheck,
  refresh: RefreshCw,
};

export default function Footer({
  settings = DEFAULT_SITE_SETTINGS,
}: {
  settings?: ISiteSettingsData;
}) {
  const [email, setEmail] = useState("");
  const footer = settings.footer || DEFAULT_SITE_SETTINGS.footer;
  const brandTitle = footer.brandName || settings.header?.brandName || "Store";

  if (footer.showFooter === false) return null;

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    toast.success(`Thank you for subscribing to ${brandTitle} updates.`);
    setEmail("");
  };

  const activePillars = (footer.pillars || []).filter((p) => p.enabled !== false);
  const activeColumns = [...(footer.columns || [])]
    .filter((c) => c.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  const activePayments = (footer.paymentMethods || []).filter((p) => p.enabled !== false);

  const resolvedCopyright = (footer.copyrightText || "© {year} {brand}. All rights reserved.")
    .replace(/\{year\}/g, String(new Date().getFullYear()))
    .replace(/\{brand\}/g, brandTitle);

  return (
    <footer className="bg-[var(--sf-footer-bg)] text-zinc-300 pt-16 pb-12 border-t border-zinc-800">
      {/* Brand Value Pillars */}
      {footer.showPillars !== false && activePillars.length > 0 && (
        <div className="sf-container pb-12 mb-12 border-b border-zinc-800/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {activePillars.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.icon] || Award;
              return (
                <div key={pillar.id} className="flex items-start gap-3.5">
                  <Icon className="w-6 h-6 text-[var(--sf-accent)] brightness-125 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
                      {pillar.title}
                    </h4>
                    <p className="text-[13px] leading-relaxed text-zinc-400 mt-1">{pillar.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Links Grid */}
      <div className="sf-container">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          {/* Brand Philosophy & Newsletter */}
          <div className="md:col-span-2 space-y-4">
            {footer.logoUrl ? (
              <img
                src={footer.logoUrl}
                alt={brandTitle}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <h3 className="text-2xl font-semibold tracking-wider text-white uppercase">
                {brandTitle}
              </h3>
            )}

            <p className="text-sm text-zinc-400 leading-relaxed max-w-sm">
              {footer.description}
            </p>

            {(footer.supportPhone || footer.supportEmail || footer.address) && (
              <div className="text-xs text-zinc-400 space-y-1 pt-1">
                {footer.address && <p>{footer.address}</p>}
                <p>
                  {footer.supportEmail && <span>{footer.supportEmail}</span>}
                  {footer.supportEmail && footer.supportPhone && " • "}
                  {footer.supportPhone && <span>{footer.supportPhone}</span>}
                </p>
              </div>
            )}

            {footer.newsletter?.enabled !== false && (
              <div className="pt-2">
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-semibold mb-1.5">
                  {footer.newsletter?.heading || "Newsletter"}
                </p>
                {footer.newsletter?.description && (
                  <p className="text-xs text-zinc-500 mb-2">
                    {footer.newsletter.description}
                  </p>
                )}
                <form onSubmit={handleNewsletter} className="flex max-w-sm">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      footer.newsletter?.placeholder ||
                      "Enter your corporate or personal email"
                    }
                    className="bg-zinc-900 border border-zinc-800 text-xs px-3.5 py-2.5 rounded-l text-white placeholder-zinc-500 focus:outline-none focus:border-[var(--sf-accent)] flex-1"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] text-[var(--sf-btn-text)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-r flex items-center gap-1 transition"
                  >
                    <span>{footer.newsletter?.buttonText || "Subscribe"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Dynamic Footer Columns */}
          {activeColumns.map((col, idx) => (
            <div key={col.id}>
              <h4
                className={`text-xs font-semibold uppercase tracking-widest mb-4 ${
                  idx === 1 ? "text-[var(--sf-accent)] brightness-125" : "text-white"
                }`}
              >
                {col.title}
              </h4>
              <ul className="space-y-2.5 text-sm text-zinc-400">
                {(col.links || [])
                  .filter((l) => l.enabled !== false)
                  .map((lnk) => (
                    <li key={lnk.id}>
                      <Link href={lnk.href || "/"} className="hover:text-[var(--sf-menu-hover)] hover:brightness-125 transition">
                        {lnk.label}
                      </Link>
                    </li>
                  ))}
                {idx === 1 && footer.wholesaleEmail && (
                  <li className="pt-1">
                    <span className="text-xs text-zinc-500">
                      Bulk Desk: <br />
                      <span className="text-zinc-300 font-medium">
                        {footer.wholesaleEmail}
                      </span>
                    </span>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>

        {/* Socials & Bottom Bar */}
        <div className="mt-14 pt-8 border-t border-zinc-900 flex flex-col sm:flex-row justify-between items-center text-[13px] text-zinc-500 gap-4">
          <p>{resolvedCopyright}</p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {footer.socials?.facebook && (
              <a
                href={footer.socials.facebook}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--sf-menu-hover)] hover:brightness-125 transition"
              >
                Facebook
              </a>
            )}
            {footer.socials?.instagram && (
              <a
                href={footer.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--sf-menu-hover)] hover:brightness-125 transition"
              >
                Instagram
              </a>
            )}
            {footer.socials?.linkedin && (
              <a
                href={footer.socials.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--sf-menu-hover)] hover:brightness-125 transition"
              >
                LinkedIn
              </a>
            )}
            {activePayments.length > 0 && <span className="text-zinc-700">|</span>}
            {activePayments.map((pm) => (
              <span key={pm.id}>{pm.label}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
