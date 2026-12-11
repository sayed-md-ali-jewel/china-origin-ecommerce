"use client";

import { useState, useEffect } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  ISiteSettingsData,
  INavItem,
  INavChildItem,
  IMegaMenuConfig,
  IFooterColumn,
  NavBadgeColor,
} from "@/lib/siteSettingsDefaults";
import { CATEGORIES } from "@/lib/constants";
import {
  AdminCard,
  AdminField,
  AdminButton,
  AdminIconButton,
  AdminBadge,
} from "./ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";
import AdminThemeSettingsTab from "./AdminThemeSettingsTab";
import {
  Save,
  Upload,
  Plus,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Layout,
  Menu as MenuIcon,
  PanelBottom,
  Loader2,
  Eye,
  EyeOff,
  Copy,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
  Layers,
  Palette,
  Package,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminSiteSettingsClient() {
  const [settings, setSettings] = useState<ISiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "header" | "menus" | "footer" | "highlights" | "productPage" | "theme"
  >("header");
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [dragNavIdx, setDragNavIdx] = useState<number | null>(null);
  const [openNavId, setOpenNavId] = useState<string | null>(null);
  const [departments, setDepartments] = useState<
    Array<{
      _id: string;
      name: string;
      slug: string;
      href?: string;
      image: string;
      subCategories: string[];
    }>
  >([]);
  const [productTypes, setProductTypes] = useState<
    Array<{ _id: string; name: string; slug: string; category: string }>
  >([]);

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((data) => {
        if (data?.header && data?.footer) {
          setSettings(data);
        }
      })
      .catch(() => toast.error("Failed to load site settings"))
      .finally(() => setLoading(false));

    fetch("/api/departments?activeOnly=true")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.departments)) {
          setDepartments(data.departments);
        }
      })
      .catch(() => {});

    fetch("/api/product-types?activeOnly=true")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.productTypes)) {
          setProductTypes(data.productTypes);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save settings");
      }
      toast.success("Header & Footer settings saved! Frontend updated.");
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const resizeFaviconFile = (file: File): Promise<File> =>
    new Promise((resolve) => {
      if (
        !file.type.startsWith("image/") ||
        file.type === "image/svg+xml" ||
        file.type === "image/x-icon" ||
        file.name.toLowerCase().endsWith(".ico")
      ) {
        resolve(file);
        return;
      }
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const size = 64;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
            return;
          }
          const scale = Math.min(size / img.width, size / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objectUrl);
              if (blob) {
                resolve(new File([blob], "favicon.png", { type: "image/png" }));
              } else {
                resolve(file);
              }
            },
            "image/png"
          );
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });

  const handleImageUpload = async (
    file: File,
    target:
      | "header.logoUrl"
      | "header.mobileLogoUrl"
      | "header.faviconUrl"
      | "footer.logoUrl"
  ) => {
    setUploadingField(target);
    try {
      const uploadFile =
        target === "header.faviconUrl" ? await resizeFaviconFile(file) : file;
      const fd = new FormData();
      fd.append("file", uploadFile);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");

      setSettings((prev) => {
        if (target === "header.logoUrl") {
          return { ...prev, header: { ...prev.header, logoUrl: data.url } };
        }
        if (target === "header.mobileLogoUrl") {
          return { ...prev, header: { ...prev.header, mobileLogoUrl: data.url } };
        }
        if (target === "header.faviconUrl") {
          return { ...prev, header: { ...prev.header, faviconUrl: data.url } };
        }
        return { ...prev, footer: { ...prev.footer, logoUrl: data.url } };
      });
      toast.success(
        target === "header.faviconUrl"
          ? "Favicon uploaded successfully"
          : "Logo uploaded successfully"
      );
    } catch (err: any) {
      toast.error(err.message || "Image upload failed");
    } finally {
      setUploadingField(null);
    }
  };

  // Nav Item Helpers
  const addNavItem = () => {
    const newItem: INavItem = {
      id: `nav-${Date.now()}`,
      label: "New Link",
      href: "/shop",
      enabled: true,
      order: settings.header.navItems.length + 1,
      badge: "",
      highlight: false,
      megaMenuKey: "",
      children: [],
    };
    setSettings((p) => ({
      ...p,
      header: { ...p.header, navItems: [...p.header.navItems, newItem] },
    }));
    setOpenNavId(newItem.id);
  };

  const updateNavItem = (idx: number, patch: Partial<INavItem>) => {
    setSettings((p) => {
      const next = [...p.header.navItems];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, header: { ...p.header, navItems: next } };
    });
  };

  const removeNavItem = (idx: number) => {
    setSettings((p) => ({
      ...p,
      header: {
        ...p.header,
        navItems: p.header.navItems.filter((_, i) => i !== idx),
      },
    }));
  };

  const moveNavItem = (from: number, to: number) => {
    if (to < 0 || to >= settings.header.navItems.length) return;
    setSettings((p) => {
      const next = [...p.header.navItems];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return {
        ...p,
        header: {
          ...p.header,
          navItems: next.map((item, i) => ({ ...item, order: i + 1 })),
        },
      };
    });
  };

  const addNavChild = (navIdx: number) => {
    setSettings((p) => {
      const next = [...p.header.navItems];
      const parent = next[navIdx];
      next[navIdx] = {
        ...parent,
        children: [
          ...(parent.children || []),
          {
            id: `sub-${Date.now()}`,
            label: "Subcategory",
            href: "/shop",
            enabled: true,
            badge: "",
            openInNewTab: false,
          },
        ],
      };
      return { ...p, header: { ...p.header, navItems: next } };
    });
  };

  const moveNavChild = (navIdx: number, from: number, to: number) => {
    setSettings((p) => {
      const next = [...p.header.navItems];
      const children = [...(next[navIdx].children || [])];
      if (to < 0 || to >= children.length) return p;
      const [moved] = children.splice(from, 1);
      children.splice(to, 0, moved);
      next[navIdx] = { ...next[navIdx], children };
      return { ...p, header: { ...p.header, navItems: next } };
    });
  };

  const duplicateNavItem = (idx: number) => {
    setSettings((p) => {
      const src = p.header.navItems[idx];
      const copy: INavItem = {
        ...src,
        id: `nav-${Date.now()}`,
        label: `${src.label} (Copy)`,
        children: (src.children || []).map((c, ci) => ({
          ...c,
          id: `sub-${Date.now()}-${ci}`,
        })),
      };
      const next = [...p.header.navItems];
      next.splice(idx + 1, 0, copy);
      return {
        ...p,
        header: {
          ...p.header,
          navItems: next.map((item, i) => ({ ...item, order: i + 1 })),
        },
      };
    });
    toast.success("Menu item duplicated");
  };

  const resetDefaultNavItems = () => {
    setSettings((p) => ({
      ...p,
      header: {
        ...p.header,
        navItems: DEFAULT_SITE_SETTINGS.header.navItems,
      },
    }));
    toast.info("Navigation menus reset to defaults (click Save to apply)");
  };

  const toggleNavExpanded = (id: string) => {
    setOpenNavId((prev) => (prev === id ? null : id));
  };

  const updateMegaMenuConfig = (navIdx: number, patch: Partial<IMegaMenuConfig>) => {
    setSettings((p) => {
      const next = [...p.header.navItems];
      const current = next[navIdx];
      next[navIdx] = {
        ...current,
        megaMenuConfig: {
          ...(current.megaMenuConfig || {}),
          ...patch,
        },
      };
      return { ...p, header: { ...p.header, navItems: next } };
    });
  };

  const syncMegaMenuFromDepartment = (navIdx: number, slug: string) => {
    const dept =
      departments.find((d) => d.slug === slug) ||
      CATEGORIES.find((c) => c.slug === slug);
    if (!dept) return;
    const baseHref = (dept as any).href || `/${dept.slug}`;
    const subs = dept.subCategories || [];
    const col1Links: INavChildItem[] = subs.slice(0, 4).map((sub, i) => ({
      id: `mc1-${Date.now()}-${i}`,
      label: sub,
      href: `${baseHref}?subCategory=${encodeURIComponent(sub)}`,
      enabled: true,
    }));
    const col2Links: INavChildItem[] = subs.slice(4).map((sub, i) => ({
      id: `mc2-${Date.now()}-${i}`,
      label: sub,
      href: `${baseHref}?subCategory=${encodeURIComponent(sub)}`,
      enabled: true,
    }));
    updateMegaMenuConfig(navIdx, {
      col1Title: `${dept.name}'s Apparel`,
      col2Title: "Wardrobe Essentials",
      col1Links,
      col2Links,
      showBulkLink: true,
      bulkLinkLabel: "Bulk & Wholesale Available",
      bulkLinkHref: `${baseHref}?isBulkAvailable=true`,
      showPromoCard: true,
      promoEyebrow: "Seasonal Lookbook",
      promoTitle: `${dept.name} New Arrivals`,
      promoLinkText: "Explore Capsule",
      promoHref: `${baseHref}?sort=newest`,
      promoImage: dept.image,
      showB2BCard: true,
      b2bEyebrow: "B2B Bulk Direct",
      b2bTitle: `Order ${dept.name} in Bulk`,
      b2bDescription:
        "Factory-direct pricing on orders starting from 20 pcs. Tier discounts up to 45% off retail.",
      b2bLinkText: "Bulk Order Sheet",
      b2bHref: "/bulk-order",
    });
    toast.success(`Synced mega menu links & promo from ${dept.name}`);
  };

  const addProductTypeToMegaCol = (
    navIdx: number,
    col: "col1Links" | "col2Links",
    typeName: string
  ) => {
    if (!typeName) return;
    const item = settings.header.navItems[navIdx];
    const baseHref =
      item.megaMenuKey && item.megaMenuKey !== "custom"
        ? `/${item.megaMenuKey}`
        : item.href || "/shop";
    const existing = item.megaMenuConfig?.[col] || [];
    updateMegaMenuConfig(navIdx, {
      [col]: [
        ...existing,
        {
          id: `ml-${Date.now()}`,
          label: typeName,
          href: `${baseHref}?subCategory=${encodeURIComponent(typeName)}`,
          enabled: true,
          badge: "",
        },
      ],
    });
  };

  const addMegaColLink = (navIdx: number, col: "col1Links" | "col2Links") => {
    const item = settings.header.navItems[navIdx];
    const existing = item.megaMenuConfig?.[col] || [];
    updateMegaMenuConfig(navIdx, {
      [col]: [
        ...existing,
        {
          id: `ml-${Date.now()}`,
          label: "New Link",
          href: item.href || "/shop",
          enabled: true,
          badge: "",
        },
      ],
    });
  };

  const updateMegaColLink = (
    navIdx: number,
    col: "col1Links" | "col2Links",
    linkIdx: number,
    patch: Partial<INavChildItem>
  ) => {
    const existing = [...(settings.header.navItems[navIdx].megaMenuConfig?.[col] || [])];
    existing[linkIdx] = { ...existing[linkIdx], ...patch };
    updateMegaMenuConfig(navIdx, { [col]: existing });
  };

  const removeMegaColLink = (
    navIdx: number,
    col: "col1Links" | "col2Links",
    linkIdx: number
  ) => {
    const existing = settings.header.navItems[navIdx].megaMenuConfig?.[col] || [];
    updateMegaMenuConfig(navIdx, {
      [col]: existing.filter((_, i) => i !== linkIdx),
    });
  };

  const handleMegaPromoImageUpload = async (file: File, navIdx: number) => {
    setUploadingField(`mega-${navIdx}`);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      updateMegaMenuConfig(navIdx, { promoImage: data.url });
      toast.success("Mega menu promo image uploaded");
    } catch (err: any) {
      toast.error(err.message || "Image upload failed");
    } finally {
      setUploadingField(null);
    }
  };

  // Footer Column Helpers
  const addFooterColumn = () => {
    const newCol: IFooterColumn = {
      id: `col-${Date.now()}`,
      title: "New Column",
      enabled: true,
      order: settings.footer.columns.length + 1,
      links: [{ id: `lnk-${Date.now()}`, label: "New Link", href: "/", enabled: true }],
    };
    setSettings((p) => ({
      ...p,
      footer: { ...p.footer, columns: [...p.footer.columns, newCol] },
    }));
  };

  const updateFooterColumn = (idx: number, patch: Partial<IFooterColumn>) => {
    setSettings((p) => {
      const next = [...p.footer.columns];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, footer: { ...p.footer, columns: next } };
    });
  };

  const removeFooterColumn = (idx: number) => {
    setSettings((p) => ({
      ...p,
      footer: {
        ...p.footer,
        columns: p.footer.columns.filter((_, i) => i !== idx),
      },
    }));
  };

  if (loading) {
    return (
      <AdminCard className="p-12 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading header &amp; footer settings...</span>
      </AdminCard>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Top Action & Tabs Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "header", label: "Header & Logos", icon: Layout },
            { id: "menus", label: `Navigation Menus (${settings.header.navItems.length})`, icon: MenuIcon },
            { id: "footer", label: `Footer & Columns (${settings.footer.columns.length})`, icon: PanelBottom },
            { id: "highlights", label: `Homepage Highlights (${(settings.homePillars || DEFAULT_SITE_SETTINGS.homePillars || []).length})`, icon: Layout },
            { id: "productPage", label: "Product & Shipping", icon: Package },
            { id: "theme", label: "Theme & Colors", icon: Palette },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`h-9 px-3.5 !rounded-[5px] inline-flex items-center gap-2 text-xs font-semibold transition-colors border ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>{saving ? "Saving..." : "Save All Changes"}</span>
        </button>
      </div>

      {/* TAB 1: HEADER & LOGOS */}
      {activeTab === "header" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-[13.5px] font-bold text-slate-900 dark:text-zinc-100">
                Brand Identity &amp; Logos
              </h3>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Upload desktop logo, mobile logo, and browser favicon.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    value={settings.header.brandName}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, brandName: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Header Tagline
                  </label>
                  <input
                    type="text"
                    value={settings.header.brandTagline}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, brandTagline: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              {/* Desktop Logo */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Desktop Logo Image
                    </label>
                    <input
                      type="text"
                      value={settings.header.logoUrl}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          header: { ...p.header, logoUrl: e.target.value },
                        }))
                      }
                      placeholder="https://... or upload image"
                      className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                  <label className="h-11 px-3.5 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                    {uploadingField === "header.logoUrl" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f, "header.logoUrl");
                      }}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-400">
                  Leave empty to display text brand name.
                </p>
                {settings.header.logoUrl && (
                  <div className="p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-[5px] border border-slate-200 dark:border-zinc-700 flex items-center justify-between">
                    <img
                      src={settings.header.logoUrl}
                      alt="Desktop logo preview"
                      style={{ height: `${settings.header.logoHeight || 36}px` }}
                      className="object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((p) => ({ ...p, header: { ...p.header, logoUrl: "" } }))
                      }
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile Logo & Height */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2 flex items-center gap-2">
                  <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Mobile Logo URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={settings.header.mobileLogoUrl}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          header: { ...p.header, mobileLogoUrl: e.target.value },
                        }))
                      }
                      placeholder="Falls back to desktop logo"
                      className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                  <label className="h-11 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                    {uploadingField === "header.mobileLogoUrl" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f, "header.mobileLogoUrl");
                      }}
                    />
                  </label>
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Logo Height (px)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={80}
                    value={settings.header.logoHeight}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, logoHeight: parseInt(e.target.value) || 36 },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              {/* Favicon Upload */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  {settings.header.faviconUrl && (
                    <div className="w-11 h-11 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 flex items-center justify-center shrink-0 p-1.5">
                      <img
                        src={settings.header.faviconUrl}
                        alt="Favicon preview"
                        className="w-6 h-6 object-contain"
                      />
                    </div>
                  )}
                  <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Site Favicon (.ico, .png, .svg)
                    </label>
                    <input
                      type="text"
                      value={settings.header.faviconUrl || ""}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          header: { ...p.header, faviconUrl: e.target.value },
                        }))
                      }
                      placeholder="https://... or upload 32×32 icon"
                      className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                  <label className="h-11 px-3.5 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                    {uploadingField === "header.faviconUrl" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*,.ico"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f, "header.faviconUrl");
                      }}
                    />
                  </label>
                  {settings.header.faviconUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((p) => ({
                          ...p,
                          header: { ...p.header, faviconUrl: "" },
                        }))
                      }
                      className="h-11 px-2.5 !rounded-[5px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold shrink-0"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  Displayed in browser tabs &amp; bookmarks (recommended 32×32px or 64×64px PNG/ICO).
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[13.5px] font-bold text-slate-900 dark:text-zinc-100">
                  Announcement Bar &amp; Header Actions
                </h3>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  Configure the top notice strip and visible header action icons.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                <input
                  type="checkbox"
                  checked={settings.header.showAnnouncementBar}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      header: { ...p.header, showAnnouncementBar: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-indigo-600"
                />
                <span>Show Bar</span>
              </label>
            </div>

            <div className="space-y-4">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Announcement Message
                </label>
                <input
                  type="text"
                  value={settings.header.announcementText}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      header: { ...p.header, announcementText: e.target.value },
                    }))
                  }
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Track Link Label
                  </label>
                  <input
                    type="text"
                    value={settings.header.announcementTrackLabel}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, announcementTrackLabel: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Track Link URL
                  </label>
                  <input
                    type="text"
                    value={settings.header.announcementTrackHref}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, announcementTrackHref: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Wholesale Link Label
                  </label>
                  <input
                    type="text"
                    value={settings.header.announcementWholesaleLabel}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, announcementWholesaleLabel: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Concierge Phone
                  </label>
                  <input
                    type="text"
                    value={settings.header.announcementPhone}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        header: { ...p.header, announcementPhone: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-[5px] bg-slate-50/70 dark:bg-zinc-800/40 border border-[#E8EAEF] dark:border-zinc-700">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Header Action Icon Visibility
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  {[
                    { key: "showSearch", label: "Search" },
                    { key: "showWishlist", label: "Wishlist" },
                    { key: "showAccount", label: "Account" },
                    { key: "showCart", label: "Shopping Cart" },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-zinc-200"
                    >
                      <input
                        type="checkbox"
                        checked={(settings.header as any)[opt.key]}
                        onChange={(e) =>
                          setSettings((p) => ({
                            ...p,
                            header: { ...p.header, [opt.key]: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 accent-indigo-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NAVIGATION MENUS */}
      {activeTab === "menus" && (() => {
        const navItems = settings.header.navItems || [];
        const visibleCount = navItems.filter((n) => n.enabled).length;
        const megaCount = navItems.filter((n) => Boolean(n.megaMenuKey)).length;
        const dropdownCount = navItems.filter(
          (n) => !n.megaMenuKey && (n.children || []).length > 0
        ).length;

        const badgeColorMap: Record<NavBadgeColor, string> = {
          amber: "bg-amber-600 text-white",
          indigo: "bg-indigo-600 text-white",
          emerald: "bg-emerald-600 text-white",
          rose: "bg-rose-600 text-white",
          slate: "bg-slate-800 text-white",
        };

        const routePresets = [
          { value: "", label: "Quick Route Preset..." },
          { value: "/", label: "Home (/)" },
          { value: "/shop", label: "All Apparel (/shop)" },
          { value: "/men", label: "Men (/men)" },
          { value: "/women", label: "Women (/women)" },
          { value: "/kids", label: "Kids (/kids)" },
          { value: "/bulk-order", label: "Bulk Orders (/bulk-order)" },
          { value: "/wholesale", label: "Wholesale / B2B (/wholesale)" },
          { value: "/order-tracking", label: "Track Order (/order-tracking)" },
          { value: "/contact", label: "Contact (/contact)" },
        ];

        return (
          <div className="space-y-3">
            {/* Live Storefront Navbar Preview & Summary */}
            <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E8EAEF] dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Header Navigation Builder
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Click any menu row below to expand and edit its links, mega menu, or dropdown items.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {openNavId && (
                    <button
                      type="button"
                      onClick={() => setOpenNavId(null)}
                      className="h-8 px-2.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-[11px] font-semibold text-slate-600 dark:text-zinc-300"
                    >
                      Collapse Open
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetDefaultNavItems}
                    className="h-8 px-2.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Defaults
                  </button>
                  <AdminButton
                    size="sm"
                    variant="primary"
                    className="!rounded-[5px]"
                    onClick={addNavItem}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Menu Item
                  </AdminButton>
                </div>
              </div>

              {/* Stats & Live Desktop Preview */}
              <div className="p-4 bg-[#FAFBFD] dark:bg-zinc-950/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-[5px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 font-semibold text-slate-700 dark:text-zinc-200">
                      Total: {navItems.length}
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-emerald-50 border border-emerald-200 font-semibold text-emerald-700">
                      Visible: {visibleCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-indigo-50 border border-indigo-200 font-semibold text-indigo-700">
                      Mega Menus: {megaCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-amber-50 border border-amber-200 font-semibold text-amber-700">
                      Dropdowns: {dropdownCount}
                    </span>
                  </div>
                  <span className="text-slate-400 font-medium">
                    Live Storefront Desktop Preview
                  </span>
                </div>

                <div className="p-3 rounded-[5px] bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 flex flex-wrap items-center gap-5">
                  {navItems.filter((n) => n.enabled).length === 0 ? (
                    <span className="text-xs text-slate-400">
                      No visible menu items. Enable at least one item below.
                    </span>
                  ) : (
                    navItems
                      .filter((n) => n.enabled)
                      .map((n) => {
                        const hasMega = Boolean(n.megaMenuKey);
                        const activeSubs = (n.children || []).filter((c) => c.enabled !== false);
                        const hasDrop = !hasMega && activeSubs.length > 0;
                        const badgeCls =
                          badgeColorMap[(n.badgeColor as NavBadgeColor) || "amber"] ||
                          badgeColorMap.amber;

                        if (n.highlight) {
                          return (
                            <span
                              key={`prev-${n.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-900 text-[11px] font-semibold uppercase tracking-wide"
                            >
                              <Layers className="w-3 h-3 text-amber-600" />
                              <span>{n.label || "Untitled"}</span>
                              {n.badge && (
                                <span className={`${badgeCls} text-[9px] px-1.5 py-0.5 rounded-full font-bold`}>
                                  {n.badge}
                                </span>
                              )}
                            </span>
                          );
                        }

                        return (
                          <span
                            key={`prev-${n.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-700 dark:text-zinc-200"
                          >
                            <span>{n.label || "Untitled"}</span>
                            {n.badge && (
                              <span className={`${badgeCls} text-[9px] px-1.5 py-0.5 rounded-full font-bold`}>
                                {n.badge}
                              </span>
                            )}
                            {(hasMega || hasDrop) && (
                              <ChevronDown className="w-3 h-3 text-slate-400" />
                            )}
                          </span>
                        );
                      })
                  )}
                </div>
              </div>
            </div>

            {/* Menu Item Accordions (Single-Open) */}
            <div className="space-y-2">
              {navItems.map((item, idx) => {
                const isExpanded = openNavId === item.id;
                const children = item.children || [];
                const hasMega = Boolean(item.megaMenuKey);
                const menuTypeLabel = hasMega
                  ? `${item.megaMenuKey?.toUpperCase()} Mega Menu`
                  : children.length > 0
                  ? `Dropdown (${children.length})`
                  : "Direct Link";

                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDragNavIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragNavIdx !== null && dragNavIdx !== idx) {
                        moveNavItem(dragNavIdx, idx);
                      }
                      setDragNavIdx(null);
                    }}
                    className={`rounded-[5px] border transition ${
                      isExpanded
                        ? "bg-white dark:bg-zinc-900 border-indigo-300 dark:border-indigo-700"
                        : item.enabled
                        ? "bg-white dark:bg-zinc-900 border-[#E8EAEF] dark:border-zinc-800 hover:border-slate-300"
                        : "bg-slate-50/80 dark:bg-zinc-900/40 border-slate-200/70 opacity-75"
                    }`}
                  >
                    {/* Accordion Header Strip */}
                    <div
                      onClick={() => toggleNavExpanded(item.id)}
                      className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 cursor-pointer select-none ${
                        isExpanded ? "border-b border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span
                          className="cursor-grab text-slate-400 hover:text-slate-600"
                          title="Drag to reorder"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                          #{idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.label || "Untitled Menu"}
                        </span>
                        <span className="text-xs font-mono text-slate-400 truncate">
                          {item.href || "/"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-[5px] text-[10px] font-semibold ${
                            hasMega
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              : children.length > 0
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {menuTypeLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-[5px] text-[10px] font-semibold ${
                            item.enabled
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          {item.enabled ? "Visible" : "Hidden"}
                        </span>
                        {item.badge && (
                          <span
                            className={`${
                              badgeColorMap[(item.badgeColor as NavBadgeColor) || "amber"] ||
                              badgeColorMap.amber
                            } text-[10px] px-1.5 py-0.5 rounded-[5px] font-bold`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {item.openInNewTab && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                            <ExternalLink className="w-2.5 h-2.5" /> New Tab
                          </span>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <AdminIconButton
                          title="Move Up"
                          className="!rounded-[5px]"
                          disabled={idx === 0}
                          onClick={() => moveNavItem(idx, idx - 1)}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </AdminIconButton>
                        <AdminIconButton
                          title="Move Down"
                          className="!rounded-[5px]"
                          disabled={idx === navItems.length - 1}
                          onClick={() => moveNavItem(idx, idx + 1)}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </AdminIconButton>
                        <AdminIconButton
                          title={item.enabled ? "Hide Menu" : "Show Menu"}
                          className="!rounded-[5px]"
                          tone={item.enabled ? "success" : "neutral"}
                          onClick={() => updateNavItem(idx, { enabled: !item.enabled })}
                        >
                          {item.enabled ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </AdminIconButton>
                        <AdminIconButton
                          title="Duplicate Menu Item"
                          className="!rounded-[5px]"
                          onClick={() => duplicateNavItem(idx)}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </AdminIconButton>
                        <AdminIconButton
                          title="Add Dropdown Sub-Link"
                          className="!rounded-[5px]"
                          tone="primary"
                          onClick={() => {
                            addNavChild(idx);
                            setOpenNavId(item.id);
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </AdminIconButton>
                        <AdminIconButton
                          title={isExpanded ? "Collapse Details" : "Expand Details"}
                          className="!rounded-[5px]"
                          onClick={() => toggleNavExpanded(item.id)}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </AdminIconButton>
                        <AdminIconButton
                          title="Delete Menu Item"
                          className="!rounded-[5px]"
                          tone="danger"
                          onClick={() => removeNavItem(idx)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </AdminIconButton>
                      </div>
                    </div>

                    {/* Expanded Details & Full Customization Options */}
                    {isExpanded && (
                      <div className="p-4 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {/* Menu Label */}
                          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                              Menu Label *
                            </label>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => updateNavItem(idx, { label: e.target.value })}
                              placeholder="e.g. Men, Bulk Orders"
                              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none"
                            />
                          </div>

                          {/* Destination Route */}
                          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                              Destination URL / Route *
                            </label>
                            <input
                              type="text"
                              value={item.href}
                              onChange={(e) => updateNavItem(idx, { href: e.target.value })}
                              placeholder="/shop or https://..."
                              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                            />
                          </div>

                          {/* Quick Route Preset */}
                          <div className="relative">
                            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                              Quick Route Preset
                            </label>
                            <ModernSelect
                              value=""
                              onChange={(val) => {
                                if (val) updateNavItem(idx, { href: val });
                              }}
                              ariaLabel="Quick Route Preset"
                              className="w-full"
                              triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900"
                              options={routePresets}
                            />
                          </div>

                          {/* Mega Menu Attachment (Dynamic Product Types / Departments) */}
                          <div className="relative">
                            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                              Menu Behavior / Mega Menu
                            </label>
                            <ModernSelect
                              value={item.megaMenuKey || ""}
                              onChange={(val) =>
                                updateNavItem(idx, { megaMenuKey: val })
                              }
                              ariaLabel="Attach Mega Menu"
                              className="w-full"
                              triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900"
                              options={[
                                { value: "", label: "Standard Link / Custom Dropdown" },
                                ...(departments.length > 0
                                  ? departments.map((d) => ({
                                      value: d.slug,
                                      label: `${d.name} Mega Menu (Dynamic)`,
                                    }))
                                  : CATEGORIES.map((c) => ({
                                      value: c.slug,
                                      label: `${c.name} Mega Menu`,
                                    }))),
                                { value: "custom", label: "Custom Mega Menu (Manual Builder)" },
                              ]}
                            />
                          </div>

                          {/* Badge Text */}
                          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                              Badge Text (Optional)
                            </label>
                            <input
                              type="text"
                              value={item.badge || ""}
                              onChange={(e) => updateNavItem(idx, { badge: e.target.value })}
                              placeholder="e.g. NEW, HOT, B2B, SALE"
                              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                            />
                          </div>

                          {/* Badge Color */}
                          <div className="relative">
                            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                              Badge Color
                            </label>
                            <ModernSelect
                              value={item.badgeColor || "amber"}
                              onChange={(val) =>
                                updateNavItem(idx, { badgeColor: val as NavBadgeColor })
                              }
                              ariaLabel="Badge Color"
                              className="w-full"
                              triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900"
                              options={[
                                { value: "amber", label: "Amber Gold" },
                                { value: "indigo", label: "Indigo Blue" },
                                { value: "emerald", label: "Emerald Green" },
                                { value: "rose", label: "Rose Red" },
                                { value: "slate", label: "Slate Dark" },
                              ]}
                            />
                          </div>
                        </div>

                        {/* Display & Behavior Switches */}
                        <div className="p-3 rounded-[5px] bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/70 dark:border-zinc-800 flex flex-wrap items-center gap-5">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(item.enabled)}
                              onChange={(e) =>
                                updateNavItem(idx, { enabled: e.target.checked })
                              }
                              className="w-4 h-4 accent-indigo-600"
                            />
                            <span>Visible on Storefront</span>
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(item.highlight)}
                              onChange={(e) =>
                                updateNavItem(idx, { highlight: e.target.checked })
                              }
                              className="w-4 h-4 accent-indigo-600"
                            />
                            <span>Highlight CTA Pill Style</span>
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(item.openInNewTab)}
                              onChange={(e) =>
                                updateNavItem(idx, { openInNewTab: e.target.checked })
                              }
                              className="w-4 h-4 accent-indigo-600"
                            />
                            <span>Open in New Tab</span>
                          </label>
                        </div>

                        {/* Full Interactive Mega Menu Editor */}
                        {hasMega && (() => {
                          const cfg = item.megaMenuConfig || {};
                          const col1Links = cfg.col1Links || [];
                          const col2Links = cfg.col2Links || [];
                          const matchedDept =
                            departments.find((d) => d.slug === item.megaMenuKey) ||
                            CATEGORIES.find((c) => c.slug === item.megaMenuKey);

                          return (
                            <div className="p-4 rounded-[5px] bg-[#FAFBFD] dark:bg-zinc-950/60 border border-indigo-200/80 dark:border-indigo-900/60 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-indigo-100 dark:border-zinc-800">
                                <div>
                                  <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                                    Mega Menu Content &amp; Visual Editor ({matchedDept ? matchedDept.name : "Custom"})
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    Customize columns, links, promo banner, and B2B card. Leave links empty to auto-load dynamic subcategories from {matchedDept ? matchedDept.name : "department"}.
                                  </p>
                                </div>
                                {matchedDept && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      syncMegaMenuFromDepartment(idx, item.megaMenuKey || "")
                                    }
                                    className="h-8 px-3 !rounded-[5px] border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-700 text-[11px] font-semibold inline-flex items-center gap-1.5"
                                  >
                                    <RotateCcw className="w-3 h-3" /> Import Subcategories from {matchedDept.name}
                                  </button>
                                )}
                              </div>

                              {/* Column 1 & Column 2 Editors */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* Column 1 */}
                                <div className="p-3 rounded-[5px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                      Column 1 Links
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {productTypes.length > 0 && (
                                        <div className="w-40">
                                          <ModernSelect
                                            value=""
                                            onChange={(val) =>
                                              addProductTypeToMegaCol(idx, "col1Links", val)
                                            }
                                            ariaLabel="Add Product Type to Column 1"
                                            className="w-full"
                                            triggerClassName="w-full h-7 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-[11px]"
                                            options={[
                                              { value: "", label: "+ Product Type..." },
                                              ...productTypes.map((pt) => ({
                                                value: pt.name,
                                                label: pt.name,
                                              })),
                                            ]}
                                          />
                                        </div>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => addMegaColLink(idx, "col1Links")}
                                        className="h-7 px-2 !rounded-[5px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-semibold inline-flex items-center gap-1"
                                      >
                                        <Plus className="w-3 h-3" /> Custom
                                      </button>
                                    </div>
                                  </div>
                                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 focus-within:border-blue-600">
                                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                      Column 1 Heading
                                    </label>
                                    <input
                                      type="text"
                                      value={cfg.col1Title || ""}
                                      onChange={(e) =>
                                        updateMegaMenuConfig(idx, { col1Title: e.target.value })
                                      }
                                      placeholder={
                                        matchedDept ? `${matchedDept.name}'s Apparel` : "Column 1 Title"
                                      }
                                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                                    />
                                  </div>
                                  {col1Links.length === 0 ? (
                                    <p className="text-[11px] text-slate-400">
                                      Auto-syncing from {matchedDept ? matchedDept.name : "department"} subcategories. Click &ldquo;Import&rdquo; or &ldquo;Add Link&rdquo; to customize.
                                    </p>
                                  ) : (
                                    <div className="space-y-3 pt-1">
                                      {col1Links.map((lnk, lIdx) => (
                                        <div key={lnk.id} className="flex items-center gap-2">
                                          <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                            <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                              Label
                                            </label>
                                            <input
                                              type="text"
                                              value={lnk.label}
                                              onChange={(e) =>
                                                updateMegaColLink(idx, "col1Links", lIdx, {
                                                  label: e.target.value,
                                                })
                                              }
                                              placeholder="Label"
                                              className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                            />
                                          </div>
                                          <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                            <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                              URL
                                            </label>
                                            <input
                                              type="text"
                                              value={lnk.href}
                                              onChange={(e) =>
                                                updateMegaColLink(idx, "col1Links", lIdx, {
                                                  href: e.target.value,
                                                })
                                              }
                                              placeholder="/route"
                                              className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                            />
                                          </div>
                                          <AdminIconButton
                                            title="Delete Link"
                                            className="!rounded-[5px] !h-9 !w-9 shrink-0"
                                            tone="danger"
                                            onClick={() =>
                                              removeMegaColLink(idx, "col1Links", lIdx)
                                            }
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </AdminIconButton>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Column 2 */}
                                <div className="p-3 rounded-[5px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                      Column 2 Links
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {productTypes.length > 0 && (
                                        <div className="w-40">
                                          <ModernSelect
                                            value=""
                                            onChange={(val) =>
                                              addProductTypeToMegaCol(idx, "col2Links", val)
                                            }
                                            ariaLabel="Add Product Type to Column 2"
                                            className="w-full"
                                            triggerClassName="w-full h-7 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-[11px]"
                                            options={[
                                              { value: "", label: "+ Product Type..." },
                                              ...productTypes.map((pt) => ({
                                                value: pt.name,
                                                label: pt.name,
                                              })),
                                            ]}
                                          />
                                        </div>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => addMegaColLink(idx, "col2Links")}
                                        className="h-7 px-2 !rounded-[5px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-semibold inline-flex items-center gap-1"
                                      >
                                        <Plus className="w-3 h-3" /> Custom
                                      </button>
                                    </div>
                                  </div>
                                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 focus-within:border-blue-600">
                                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                      Column 2 Heading
                                    </label>
                                    <input
                                      type="text"
                                      value={cfg.col2Title || ""}
                                      onChange={(e) =>
                                        updateMegaMenuConfig(idx, { col2Title: e.target.value })
                                      }
                                      placeholder="Wardrobe Essentials"
                                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                                    />
                                  </div>
                                  {col2Links.length === 0 ? (
                                    <p className="text-[11px] text-slate-400">
                                      Auto-syncing remaining subcategories. Click &ldquo;Import&rdquo; or &ldquo;Add Link&rdquo; to customize.
                                    </p>
                                  ) : (
                                    <div className="space-y-3 pt-1">
                                      {col2Links.map((lnk, lIdx) => (
                                        <div key={lnk.id} className="flex items-center gap-2">
                                          <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                            <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                              Label
                                            </label>
                                            <input
                                              type="text"
                                              value={lnk.label}
                                              onChange={(e) =>
                                                updateMegaColLink(idx, "col2Links", lIdx, {
                                                  label: e.target.value,
                                                })
                                              }
                                              placeholder="Label"
                                              className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                            />
                                          </div>
                                          <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                            <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                              URL
                                            </label>
                                            <input
                                              type="text"
                                              value={lnk.href}
                                              onChange={(e) =>
                                                updateMegaColLink(idx, "col2Links", lIdx, {
                                                  href: e.target.value,
                                                })
                                              }
                                              placeholder="/route"
                                              className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                            />
                                          </div>
                                          <AdminIconButton
                                            title="Delete Link"
                                            className="!rounded-[5px] !h-9 !w-9 shrink-0"
                                            tone="danger"
                                            onClick={() =>
                                              removeMegaColLink(idx, "col2Links", lIdx)
                                            }
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </AdminIconButton>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer shrink-0">
                                      <input
                                        type="checkbox"
                                        checked={cfg.showBulkLink !== false}
                                        onChange={(e) =>
                                          updateMegaMenuConfig(idx, {
                                            showBulkLink: e.target.checked,
                                          })
                                        }
                                        className="w-3.5 h-3.5 accent-indigo-600"
                                      />
                                      <span>Show Bulk Link</span>
                                    </label>
                                    {cfg.showBulkLink !== false && (
                                      <div className="relative flex-1 min-w-[160px] rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Bulk Link Label
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.bulkLinkLabel || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, {
                                              bulkLinkLabel: e.target.value,
                                            })
                                          }
                                          placeholder="Bulk & Wholesale Available"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Visual Promo Card & B2B Card Editors */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* Promo Visual Card */}
                                <div className="p-3 rounded-[5px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                      Featured Visual Banner
                                    </span>
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={cfg.showPromoCard !== false}
                                        onChange={(e) =>
                                          updateMegaMenuConfig(idx, {
                                            showPromoCard: e.target.checked,
                                          })
                                        }
                                        className="w-3.5 h-3.5 accent-indigo-600"
                                      />
                                      <span>Show</span>
                                    </label>
                                  </div>
                                  {cfg.showPromoCard !== false && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Eyebrow
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.promoEyebrow || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, {
                                              promoEyebrow: e.target.value,
                                            })
                                          }
                                          placeholder="Seasonal Lookbook"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Title
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.promoTitle || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, { promoTitle: e.target.value })
                                          }
                                          placeholder="New Arrivals"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          CTA Label
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.promoLinkText || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, {
                                              promoLinkText: e.target.value,
                                            })
                                          }
                                          placeholder="Explore Capsule"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          CTA URL
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.promoHref || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, { promoHref: e.target.value })
                                          }
                                          placeholder="/men?sort=newest"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="sm:col-span-2 flex items-center gap-2">
                                        <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                          <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                            Banner Image URL
                                          </label>
                                          <input
                                            type="text"
                                            value={cfg.promoImage || ""}
                                            onChange={(e) =>
                                              updateMegaMenuConfig(idx, {
                                                promoImage: e.target.value,
                                              })
                                            }
                                            placeholder="Defaults to department image"
                                            className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                          />
                                        </div>
                                        <label className="h-9 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-slate-50 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-slate-700 shrink-0">
                                          {uploadingField === `mega-${idx}` ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            <Upload className="w-3.5 h-3.5" />
                                          )}
                                          <span>Upload</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                              const f = e.target.files?.[0];
                                              if (f) handleMegaPromoImageUpload(f, idx);
                                            }}
                                          />
                                        </label>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* B2B Card */}
                                <div className="p-3 rounded-[5px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                      B2B Bulk Direct Card
                                    </span>
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={cfg.showB2BCard !== false}
                                        onChange={(e) =>
                                          updateMegaMenuConfig(idx, {
                                            showB2BCard: e.target.checked,
                                          })
                                        }
                                        className="w-3.5 h-3.5 accent-indigo-600"
                                      />
                                      <span>Show</span>
                                    </label>
                                  </div>
                                  {cfg.showB2BCard !== false && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Eyebrow
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.b2bEyebrow || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, {
                                              b2bEyebrow: e.target.value,
                                            })
                                          }
                                          placeholder="B2B Bulk Direct"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Card Title
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.b2bTitle || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, { b2bTitle: e.target.value })
                                          }
                                          placeholder="Order in Bulk"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Link Text
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.b2bLinkText || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, {
                                              b2bLinkText: e.target.value,
                                            })
                                          }
                                          placeholder="Bulk Order Sheet"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Link URL
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.b2bHref || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, { b2bHref: e.target.value })
                                          }
                                          placeholder="/bulk-order"
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                      <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                          Card Description
                                        </label>
                                        <input
                                          type="text"
                                          value={cfg.b2bDescription || ""}
                                          onChange={(e) =>
                                            updateMegaMenuConfig(idx, {
                                              b2bDescription: e.target.value,
                                            })
                                          }
                                          placeholder="Card description..."
                                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Dropdown Sub-Links Section */}
                        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Dropdown Sub-Links ({children.length})
                            </p>
                            <button
                              type="button"
                              onClick={() => addNavChild(idx)}
                              className="h-7 px-2.5 !rounded-[5px] border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" /> Add Sub-Link
                            </button>
                          </div>

                          {children.length === 0 ? (
                            <p className="text-xs text-slate-400 py-1">
                              No dropdown sub-links yet. Click &ldquo;Add Sub-Link&rdquo; to build a custom dropdown menu.
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              {children.map((sub, sIdx) => (
                                <div
                                  key={sub.id}
                                  className={`p-3 rounded-[5px] border flex flex-wrap items-center gap-2.5 ${
                                    sub.enabled
                                      ? "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700"
                                      : "bg-slate-50 dark:bg-zinc-900/40 border-slate-200/60 opacity-65"
                                  }`}
                                >
                                  <span className="text-[11px] font-bold text-slate-400 w-5">
                                    {sIdx + 1}.
                                  </span>

                                  <div className="relative flex-1 min-w-[150px] rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                      Sub-link Label
                                    </label>
                                    <input
                                      type="text"
                                      value={sub.label}
                                      onChange={(e) => {
                                        const nextChildren = [...children];
                                        nextChildren[sIdx] = { ...sub, label: e.target.value };
                                        updateNavItem(idx, { children: nextChildren });
                                      }}
                                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                      placeholder="e.g. Summer Arrivals"
                                    />
                                  </div>

                                  <div className="relative flex-1 min-w-[160px] rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                      Sub-link URL
                                    </label>
                                    <input
                                      type="text"
                                      value={sub.href}
                                      onChange={(e) => {
                                        const nextChildren = [...children];
                                        nextChildren[sIdx] = { ...sub, href: e.target.value };
                                        updateNavItem(idx, { children: nextChildren });
                                      }}
                                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                      placeholder="/shop?tag=new"
                                    />
                                  </div>

                                  <div className="relative w-28 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                                      Badge
                                    </label>
                                    <input
                                      type="text"
                                      value={sub.badge || ""}
                                      onChange={(e) => {
                                        const nextChildren = [...children];
                                        nextChildren[sIdx] = { ...sub, badge: e.target.value };
                                        updateNavItem(idx, { children: nextChildren });
                                      }}
                                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                                      placeholder="Optional"
                                    />
                                  </div>

                                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300 cursor-pointer px-1">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(sub.openInNewTab)}
                                      onChange={(e) => {
                                        const nextChildren = [...children];
                                        nextChildren[sIdx] = {
                                          ...sub,
                                          openInNewTab: e.target.checked,
                                        };
                                        updateNavItem(idx, { children: nextChildren });
                                      }}
                                      className="w-3.5 h-3.5 accent-indigo-600"
                                    />
                                    <span>New Tab</span>
                                  </label>

                                  <div className="flex items-center gap-1 ml-auto">
                                    <AdminIconButton
                                      title="Move Sub-link Up"
                                      className="!rounded-[5px]"
                                      disabled={sIdx === 0}
                                      onClick={() => moveNavChild(idx, sIdx, sIdx - 1)}
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </AdminIconButton>
                                    <AdminIconButton
                                      title="Move Sub-link Down"
                                      className="!rounded-[5px]"
                                      disabled={sIdx === children.length - 1}
                                      onClick={() => moveNavChild(idx, sIdx, sIdx + 1)}
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </AdminIconButton>
                                    <AdminIconButton
                                      title={sub.enabled ? "Hide Sub-link" : "Show Sub-link"}
                                      className="!rounded-[5px]"
                                      tone={sub.enabled ? "success" : "neutral"}
                                      onClick={() => {
                                        const nextChildren = [...children];
                                        nextChildren[sIdx] = { ...sub, enabled: !sub.enabled };
                                        updateNavItem(idx, { children: nextChildren });
                                      }}
                                    >
                                      {sub.enabled ? (
                                        <Eye className="w-3.5 h-3.5" />
                                      ) : (
                                        <EyeOff className="w-3.5 h-3.5" />
                                      )}
                                    </AdminIconButton>
                                    <AdminIconButton
                                      title="Remove Sub-link"
                                      className="!rounded-[5px]"
                                      tone="danger"
                                      onClick={() => {
                                        updateNavItem(idx, {
                                          children: children.filter((_, i) => i !== sIdx),
                                        });
                                      }}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </AdminIconButton>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* TAB 3: FOOTER & COLUMNS */}
      {activeTab === "footer" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Footer Brand & Contact Details */}
            <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Footer Brand &amp; Contact Details
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Brand name, logo, description, contact emails, and social URLs.
                </p>
              </div>

              <div className="p-3 rounded-[5px] bg-[#FAFBFD] dark:bg-zinc-950/50 border border-[#E8EAEF] dark:border-zinc-800 flex flex-wrap gap-5 text-xs font-medium text-slate-700 dark:text-zinc-200">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.footer.showFooter}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, showFooter: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <span>Show Footer</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.footer.showPillars}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, showPillars: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <span>Show Value Pillars Strip</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Footer Brand Name
                  </label>
                  <input
                    type="text"
                    value={settings.footer.brandName}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, brandName: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Footer Logo URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={settings.footer.logoUrl}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          footer: { ...p.footer, logoUrl: e.target.value },
                        }))
                      }
                      placeholder="https://... or upload"
                      className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                  <label className="h-11 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                    {uploadingField === "footer.logoUrl" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f, "footer.logoUrl");
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors p-2.5">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Brand Description
                </label>
                <textarea
                  rows={3}
                  value={settings.footer.description}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      footer: { ...p.footer, description: e.target.value },
                    }))
                  }
                  className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Wholesale Email
                  </label>
                  <input
                    type="email"
                    value={settings.footer.wholesaleEmail}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, wholesaleEmail: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Support Email
                  </label>
                  <input
                    type="email"
                    value={settings.footer.supportEmail}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, supportEmail: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Support Phone
                  </label>
                  <input
                    type="text"
                    value={settings.footer.supportPhone}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, supportPhone: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Address
                  </label>
                  <input
                    type="text"
                    value={settings.footer.address}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, address: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Facebook URL
                  </label>
                  <input
                    type="text"
                    value={settings.footer.socials.facebook}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          socials: { ...p.footer.socials, facebook: e.target.value },
                        },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Instagram URL
                  </label>
                  <input
                    type="text"
                    value={settings.footer.socials.instagram}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          socials: { ...p.footer.socials, instagram: e.target.value },
                        },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    LinkedIn URL
                  </label>
                  <input
                    type="text"
                    value={settings.footer.socials.linkedin}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          socials: { ...p.footer.socials, linkedin: e.target.value },
                        },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Newsletter, Payment Badges & Copyright */}
            <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Newsletter, Payment Badges &amp; Copyright
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Configure subscription box, accepted payment labels, and bottom copyright.
                </p>
              </div>

              <div className="p-3 rounded-[5px] bg-[#FAFBFD] dark:bg-zinc-950/50 border border-[#E8EAEF] dark:border-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.footer.newsletter.enabled}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          newsletter: { ...p.footer.newsletter, enabled: e.target.checked },
                        },
                      }))
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <span>Show Newsletter Subscription</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Newsletter Heading
                  </label>
                  <input
                    type="text"
                    value={settings.footer.newsletter.heading}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          newsletter: { ...p.footer.newsletter, heading: e.target.value },
                        },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Subscribe Button Text
                  </label>
                  <input
                    type="text"
                    value={settings.footer.newsletter.buttonText}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          newsletter: { ...p.footer.newsletter, buttonText: e.target.value },
                        },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Email Input Placeholder
                </label>
                <input
                  type="text"
                  value={settings.footer.newsletter.placeholder}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      footer: {
                        ...p.footer,
                        newsletter: { ...p.footer.newsletter, placeholder: e.target.value },
                      },
                    }))
                  }
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              {/* Payment Methods */}
              <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Payment Method Labels ({settings.footer.paymentMethods.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          paymentMethods: [
                            ...p.footer.paymentMethods,
                            { id: `pm-${Date.now()}`, label: "New Method", enabled: true },
                          ],
                        },
                      }))
                    }
                    className="h-7 px-2.5 !rounded-[5px] border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                <div className="space-y-2.5">
                  {settings.footer.paymentMethods.map((pm, idx) => (
                    <div key={pm.id} className="flex items-center gap-2">
                      <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                        <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                          Method #{idx + 1}
                        </label>
                        <input
                          type="text"
                          value={pm.label}
                          onChange={(e) => {
                            const next = [...settings.footer.paymentMethods];
                            next[idx] = { ...pm, label: e.target.value };
                            setSettings((p) => ({
                              ...p,
                              footer: { ...p.footer, paymentMethods: next },
                            }));
                          }}
                          className="w-full h-9 px-3 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                        />
                      </div>
                      <AdminIconButton
                        title={pm.enabled ? "Hide" : "Show"}
                        className="!rounded-[5px] !h-9 !w-9"
                        tone={pm.enabled ? "success" : "neutral"}
                        onClick={() => {
                          const next = [...settings.footer.paymentMethods];
                          next[idx] = { ...pm, enabled: !pm.enabled };
                          setSettings((p) => ({
                            ...p,
                            footer: { ...p.footer, paymentMethods: next },
                          }));
                        }}
                      >
                        {pm.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </AdminIconButton>
                      <AdminIconButton
                        title="Delete"
                        className="!rounded-[5px] !h-9 !w-9"
                        tone="danger"
                        onClick={() =>
                          setSettings((p) => ({
                            ...p,
                            footer: {
                              ...p.footer,
                              paymentMethods: p.footer.paymentMethods.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </AdminIconButton>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Copyright Template
                  </label>
                  <input
                    type="text"
                    value={settings.footer.copyrightText}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        footer: { ...p.footer, copyrightText: e.target.value },
                      }))
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Supports <code className="font-mono">{"{year}"}</code> and <code className="font-mono">{"{brand}"}</code> placeholders.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Navigation Columns */}
          <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Footer Navigation Columns
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Create, edit, enable/disable, and organize footer link columns.
                </p>
              </div>
              <AdminButton
                size="sm"
                variant="primary"
                className="!rounded-[5px]"
                onClick={addFooterColumn}
              >
                <Plus className="w-3.5 h-3.5" /> Add Column
              </AdminButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {settings.footer.columns.map((col, colIdx) => (
                <div
                  key={col.id}
                  className={`p-4 rounded-[5px] border space-y-3.5 ${
                    col.enabled
                      ? "bg-[#FAFBFD] dark:bg-zinc-950/50 border-[#E8EAEF] dark:border-zinc-800"
                      : "bg-slate-50 dark:bg-zinc-900/40 border-slate-200/60 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                      <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                        Column #{colIdx + 1} Title
                      </label>
                      <input
                        type="text"
                        value={col.title}
                        onChange={(e) => updateFooterColumn(colIdx, { title: e.target.value })}
                        className="w-full h-10 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-semibold text-slate-800 dark:text-zinc-100 focus:!outline-none"
                      />
                    </div>
                    <AdminIconButton
                      title={col.enabled ? "Disable Column" : "Enable Column"}
                      className="!rounded-[5px] !h-10 !w-10"
                      tone={col.enabled ? "success" : "neutral"}
                      onClick={() => updateFooterColumn(colIdx, { enabled: !col.enabled })}
                    >
                      {col.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </AdminIconButton>
                    <AdminIconButton
                      title="Delete Column"
                      className="!rounded-[5px] !h-10 !w-10"
                      tone="danger"
                      onClick={() => removeFooterColumn(colIdx)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </AdminIconButton>
                  </div>

                  <div className="space-y-3 pt-1">
                    {col.links.map((lnk, lIdx) => (
                      <div key={lnk.id} className="flex items-center gap-2">
                        <div className="relative w-1/2 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                          <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                            Label
                          </label>
                          <input
                            type="text"
                            value={lnk.label}
                            onChange={(e) => {
                              const nextLinks = [...col.links];
                              nextLinks[lIdx] = { ...lnk, label: e.target.value };
                              updateFooterColumn(colIdx, { links: nextLinks });
                            }}
                            placeholder="Label"
                            className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                          />
                        </div>
                        <div className="relative w-1/2 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                          <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                            URL
                          </label>
                          <input
                            type="text"
                            value={lnk.href}
                            onChange={(e) => {
                              const nextLinks = [...col.links];
                              nextLinks[lIdx] = { ...lnk, href: e.target.value };
                              updateFooterColumn(colIdx, { links: nextLinks });
                            }}
                            placeholder="/url"
                            className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                          />
                        </div>
                        <AdminIconButton
                          title="Delete Link"
                          className="!rounded-[5px] !h-9 !w-9 shrink-0"
                          tone="danger"
                          onClick={() =>
                            updateFooterColumn(colIdx, {
                              links: col.links.filter((_, i) => i !== lIdx),
                            })
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </AdminIconButton>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateFooterColumn(colIdx, {
                        links: [
                          ...col.links,
                          { id: `lnk-${Date.now()}`, label: "New Link", href: "/", enabled: true },
                        ],
                      })
                    }
                    className="h-8 px-3 !rounded-[5px] border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Link
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "highlights" && (() => {
        const pillars =
          settings.homePillars && settings.homePillars.length > 0
            ? settings.homePillars
            : DEFAULT_SITE_SETTINGS.homePillars || [];

        const updatePillar = (idx: number, patch: Record<string, any>) => {
          const next = pillars.map((p, i) => (i === idx ? { ...p, ...patch } : p));
          setSettings((prev) => ({ ...prev, homePillars: next }));
        };

        return (
          <AdminCard className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Homepage Value Pillars Strip
                </h3>
                <p className="text-xs text-slate-500">
                  Manage the 4 highlight cards shown directly below the homepage hero banner.
                </p>
              </div>
              <AdminButton
                type="button"
                variant="secondary"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    homePillars: [
                      ...pillars,
                      {
                        id: `hp-${Date.now()}`,
                        icon: "shield",
                        title: "New Highlight",
                        description: "Short description",
                        badge: "",
                        enabled: true,
                      },
                    ],
                  }))
                }
              >
                <Plus className="w-3.5 h-3.5" /> Add Highlight
              </AdminButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pillars.map((pillar, idx) => (
                <div
                  key={pillar.id}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={pillar.enabled !== false}
                        onChange={(e) => updatePillar(idx, { enabled: e.target.checked })}
                        className="accent-indigo-600"
                      />
                      <span>Enabled</span>
                    </label>
                    <AdminIconButton
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          homePillars: pillars.filter((_, i) => i !== idx),
                        }))
                      }
                      title="Delete highlight"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </AdminIconButton>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block font-medium mb-1">Icon</label>
                      <ModernSelect
                        value={pillar.icon}
                        onChange={(val) => updatePillar(idx, { icon: val })}
                        className="w-full"
                        triggerClassName="w-full h-9 rounded-lg"
                        options={[
                          { value: "banknote", label: "Cash / Banknote" },
                          { value: "refresh", label: "Returns / Refresh" },
                          { value: "truck", label: "Delivery Truck" },
                          { value: "shield", label: "Shield / Quality" },
                          { value: "award", label: "Award" },
                          { value: "sparkles", label: "Sparkles" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Badge (Optional)</label>
                      <input
                        type="text"
                        value={pillar.badge || ""}
                        onChange={(e) => updatePillar(idx, { badge: e.target.value })}
                        placeholder="e.g. 64 Districts"
                        className="h-9 w-full rounded-lg border border-slate-200 px-2.5 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </div>
                  </div>

                  <div className="text-xs space-y-2">
                    <div>
                      <label className="block font-medium mb-1">Title</label>
                      <input
                        type="text"
                        value={pillar.title}
                        onChange={(e) => updatePillar(idx, { title: e.target.value })}
                        className="h-9 w-full rounded-lg border border-slate-200 px-2.5 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Description</label>
                      <input
                        type="text"
                        value={pillar.description}
                        onChange={(e) => updatePillar(idx, { description: e.target.value })}
                        className="h-9 w-full rounded-lg border border-slate-200 px-2.5 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>
        );
      })()}

      {/* TAB 5: PRODUCT PAGE & SHIPPING */}
      {activeTab === "productPage" && (
        <AdminCard className="p-5 space-y-5">
          <div className="border-b border-slate-100 dark:border-zinc-800 pb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              Single Product Page &amp; Shipping Settings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Control the Delivery &amp; Exchange tab visibility and manage backend shipping rates &amp; free shipping threshold.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                Show &ldquo;Delivery &amp; Exchange&rdquo; Tab on Product Page
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Toggle whether the Delivery &amp; Exchange tab appears in the horizontal product details bar.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  productPage: {
                    ...(prev.productPage || { showDeliveryExchange: true }),
                    showDeliveryExchange:
                      prev.productPage?.showDeliveryExchange === false,
                  },
                }))
              }
              className={`h-8 px-4 rounded-full text-xs font-bold transition-colors ${
                settings.productPage?.showDeliveryExchange !== false
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {settings.productPage?.showDeliveryExchange !== false ? "Visible" : "Hidden"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminField label="Free Shipping Threshold (৳)">
              <input
                type="number"
                min={0}
                value={settings.shipping?.freeShippingThreshold ?? 2500}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    shipping: {
                      insideDhakaFee: prev.shipping?.insideDhakaFee ?? 60,
                      outsideDhakaFee: prev.shipping?.outsideDhakaFee ?? 120,
                      expressFee: prev.shipping?.expressFee ?? 150,
                      freeShippingThreshold: Number(e.target.value) || 0,
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </AdminField>

            <AdminField label="Inside Dhaka Fee (৳)">
              <input
                type="number"
                min={0}
                value={settings.shipping?.insideDhakaFee ?? 60}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    shipping: {
                      insideDhakaFee: Number(e.target.value) || 0,
                      outsideDhakaFee: prev.shipping?.outsideDhakaFee ?? 120,
                      expressFee: prev.shipping?.expressFee ?? 150,
                      freeShippingThreshold: prev.shipping?.freeShippingThreshold ?? 2500,
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </AdminField>

            <AdminField label="Outside Dhaka Fee (৳)">
              <input
                type="number"
                min={0}
                value={settings.shipping?.outsideDhakaFee ?? 120}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    shipping: {
                      insideDhakaFee: prev.shipping?.insideDhakaFee ?? 60,
                      outsideDhakaFee: Number(e.target.value) || 0,
                      expressFee: prev.shipping?.expressFee ?? 150,
                      freeShippingThreshold: prev.shipping?.freeShippingThreshold ?? 2500,
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </AdminField>

            <AdminField label="Express Delivery Fee (৳)">
              <input
                type="number"
                min={0}
                value={settings.shipping?.expressFee ?? 150}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    shipping: {
                      insideDhakaFee: prev.shipping?.insideDhakaFee ?? 60,
                      outsideDhakaFee: prev.shipping?.outsideDhakaFee ?? 120,
                      expressFee: Number(e.target.value) || 0,
                      freeShippingThreshold: prev.shipping?.freeShippingThreshold ?? 2500,
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </AdminField>
          </div>

          <AdminField label="Custom Delivery & Exchange Text (Optional — leave blank to auto-generate from shipping rates)">
            <textarea
              rows={3}
              value={settings.productPage?.deliveryExchangeNote || ""}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  productPage: {
                    showDeliveryExchange:
                      prev.productPage?.showDeliveryExchange !== false,
                    deliveryExchangeNote: e.target.value,
                  },
                }))
              }
              placeholder="e.g. Inside Dhaka delivery in 24-48 hours..."
              className="w-full rounded-lg border border-slate-200 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
            />
          </AdminField>
        </AdminCard>
      )}

      {/* TAB 6: THEME & COLORS */}
      {activeTab === "theme" && (
        <AdminThemeSettingsTab
          theme={settings.theme}
          onChange={(nextTheme) =>
            setSettings((prev) => ({
              ...prev,
              theme: nextTheme,
            }))
          }
        />
      )}
    </div>
  );
}
