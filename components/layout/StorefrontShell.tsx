"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import { useWishlistStore } from "@/store/useWishlistStore";
import {
  DEFAULT_SITE_SETTINGS,
  ISiteSettingsData,
} from "@/lib/siteSettingsDefaults";
import { themeToCssVariables } from "@/lib/themePresets";

interface StorefrontShellProps {
  children: React.ReactNode;
}

const SiteSettingsContext = createContext<ISiteSettingsData>(DEFAULT_SITE_SETTINGS);

export function useSiteSettings(): ISiteSettingsData {
  return useContext(SiteSettingsContext);
}

let cachedSiteSettings: ISiteSettingsData | null = null;
let inFlightSiteSettings: Promise<ISiteSettingsData | null> | null = null;

function fetchSiteSettingsOnce(): Promise<ISiteSettingsData | null> {
  if (cachedSiteSettings) return Promise.resolve(cachedSiteSettings);
  if (!inFlightSiteSettings) {
    inFlightSiteSettings = fetch("/api/site-settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.header && data?.footer) {
          cachedSiteSettings = data;
          return data as ISiteSettingsData;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inFlightSiteSettings = null;
      });
  }
  return inFlightSiteSettings;
}

export default function StorefrontShell({ children }: StorefrontShellProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const syncWithSession = useWishlistStore((s) => s.syncWithSession);
  const isAdminRoute = pathname?.startsWith("/admin");
  const [siteSettings, setSiteSettings] = useState<ISiteSettingsData>(
    () => cachedSiteSettings || DEFAULT_SITE_SETTINGS
  );
  const [settingsLoaded, setSettingsLoaded] = useState<boolean>(
    () => Boolean(cachedSiteSettings)
  );

  useEffect(() => {
    if (isAdminRoute || status === "loading") return;
    const userId = (session?.user as any)?.id || null;
    syncWithSession(userId);
  }, [isAdminRoute, status, session, syncWithSession]);

  useEffect(() => {
    if (isAdminRoute) return;
    if (cachedSiteSettings) {
      setSiteSettings(cachedSiteSettings);
      setSettingsLoaded(true);
      return;
    }
    let cancelled = false;
    fetchSiteSettingsOnce().then((data) => {
      if (!cancelled) {
        if (data) setSiteSettings(data);
        setSettingsLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    const rawFavicon = siteSettings?.header?.faviconUrl?.trim();
    if (!rawFavicon) return;

    const version = rawFavicon.startsWith("data:")
      ? String(rawFavicon.length)
      : encodeURIComponent(rawFavicon.slice(-24));
    const faviconHref = `/api/favicon?v=${version}`;

    const updateLink = (rel: string) => {
      let link = document.querySelector<HTMLLinkElement>(`link[rel='${rel}']`);
      if (!link) {
        link = document.createElement("link");
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = faviconHref;
    };

    updateLink("icon");
    updateLink("shortcut icon");
  }, [isAdminRoute, siteSettings?.header?.faviconUrl]);

  useEffect(() => {
    if (isAdminRoute) return;
    const vars = themeToCssVariables(siteSettings?.theme);
    const root = document.documentElement;
    Object.entries(vars).forEach(([k, v]) => {
      root.style.setProperty(k, v);
    });
  }, [isAdminRoute, siteSettings?.theme]);

  if (isAdminRoute) {
    return <div className="min-h-screen flex flex-col flex-1">{children}</div>;
  }

  const themeVars = themeToCssVariables(siteSettings?.theme);

  return (
    <SiteSettingsContext.Provider value={siteSettings}>
      <div
        style={themeVars as React.CSSProperties}
        className="min-h-screen flex flex-col overflow-x-clip bg-[var(--sf-page-bg)] dark:bg-zinc-950 transition-colors"
      >
        <CartDrawer />
        <Navbar settings={siteSettings} isLoading={!settingsLoaded} />
        <main className="flex-1 min-w-0">{children}</main>
        <Footer settings={siteSettings} />
      </div>
    </SiteSettingsContext.Provider>
  );
}
