export interface IStorefrontTheme {
  presetId: string;
  pageBg: string;
  surfaceBg: string;
  headerBg: string;
  footerBg: string;
  titleColor: string;
  subtitleColor: string;
  accentColor: string;
  menuHoverColor: string;
  buttonBg: string;
  buttonHoverBg: string;
  buttonText: string;
  tabActiveBg: string;
  tabActiveText: string;
  borderColor: string;
}

export interface ThemePresetDefinition {
  id: string;
  name: string;
  description: string;
  theme: IStorefrontTheme;
}

export const STOREFRONT_THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: "obsidian-amber",
    name: "Obsidian & Amber",
    description: "Crisp gallery white with charcoal buttons and warm amber accents.",
    theme: {
      presetId: "obsidian-amber",
      pageBg: "#FFFFFF",
      surfaceBg: "#FFFFFF",
      headerBg: "#FFFFFF",
      footerBg: "#09090B",
      titleColor: "#09090B",
      subtitleColor: "#64748B",
      accentColor: "#B45309",
      menuHoverColor: "#B45309",
      buttonBg: "#18181B",
      buttonHoverBg: "#27272A",
      buttonText: "#FFFFFF",
      tabActiveBg: "#18181B",
      tabActiveText: "#FFFFFF",
      borderColor: "#E4E4E7",
    },
  },
  {
    id: "ivory-champagne",
    name: "Ivory Champagne",
    description: "Warm editorial cream canvas with espresso ink and burnished gold.",
    theme: {
      presetId: "ivory-champagne",
      pageBg: "#FAF7F2",
      surfaceBg: "#FFFDF9",
      headerBg: "#FFFDF9",
      footerBg: "#1C1917",
      titleColor: "#1C1917",
      subtitleColor: "#78716C",
      accentColor: "#A16207",
      menuHoverColor: "#A16207",
      buttonBg: "#292524",
      buttonHoverBg: "#44403C",
      buttonText: "#FFFDF9",
      tabActiveBg: "#A16207",
      tabActiveText: "#FFFFFF",
      borderColor: "#E7E0D6",
    },
  },
  {
    id: "royal-cobalt",
    name: "Royal Cobalt",
    description: "Clean modern slate with vibrant royal blue CTAs and hover states.",
    theme: {
      presetId: "royal-cobalt",
      pageBg: "#F8FAFC",
      surfaceBg: "#FFFFFF",
      headerBg: "#FFFFFF",
      footerBg: "#0F172A",
      titleColor: "#0F172A",
      subtitleColor: "#64748B",
      accentColor: "#2563EB",
      menuHoverColor: "#2563EB",
      buttonBg: "#1D4ED8",
      buttonHoverBg: "#1E40AF",
      buttonText: "#FFFFFF",
      tabActiveBg: "#2563EB",
      tabActiveText: "#FFFFFF",
      borderColor: "#E2E8F0",
    },
  },
  {
    id: "emerald-atelier",
    name: "Emerald Atelier",
    description: "Soft botanical mist with deep forest typography and emerald highlights.",
    theme: {
      presetId: "emerald-atelier",
      pageBg: "#F6FAF7",
      surfaceBg: "#FFFFFF",
      headerBg: "#FFFFFF",
      footerBg: "#062E24",
      titleColor: "#064E3B",
      subtitleColor: "#52796F",
      accentColor: "#059669",
      menuHoverColor: "#059669",
      buttonBg: "#065F46",
      buttonHoverBg: "#047857",
      buttonText: "#FFFFFF",
      tabActiveBg: "#059669",
      tabActiveText: "#FFFFFF",
      borderColor: "#D8E8DF",
    },
  },
  {
    id: "crimson-velvet",
    name: "Crimson Velvet",
    description: "High-fashion contrast with deep rose-crimson buttons and highlights.",
    theme: {
      presetId: "crimson-velvet",
      pageBg: "#FFFFFF",
      surfaceBg: "#FFFFFF",
      headerBg: "#FFFFFF",
      footerBg: "#18181B",
      titleColor: "#18181B",
      subtitleColor: "#71717A",
      accentColor: "#BE123C",
      menuHoverColor: "#BE123C",
      buttonBg: "#9F1239",
      buttonHoverBg: "#881337",
      buttonText: "#FFFFFF",
      tabActiveBg: "#BE123C",
      tabActiveText: "#FFFFFF",
      borderColor: "#E4E4E7",
    },
  },
  {
    id: "terracotta-clay",
    name: "Terracotta Clay",
    description: "Warm sand tones paired with rich burnt-sienna accents.",
    theme: {
      presetId: "terracotta-clay",
      pageBg: "#FBF8F4",
      surfaceBg: "#FFFFFF",
      headerBg: "#FFFDFB",
      footerBg: "#291D18",
      titleColor: "#291D18",
      subtitleColor: "#786B65",
      accentColor: "#C2410C",
      menuHoverColor: "#C2410C",
      buttonBg: "#9A3412",
      buttonHoverBg: "#7C2D12",
      buttonText: "#FFFFFF",
      tabActiveBg: "#C2410C",
      tabActiveText: "#FFFFFF",
      borderColor: "#EADFD5",
    },
  },
  {
    id: "midnight-indigo",
    name: "Midnight Indigo",
    description: "Cool studio backdrop with crisp indigo interactive elements.",
    theme: {
      presetId: "midnight-indigo",
      pageBg: "#F8FAFF",
      surfaceBg: "#FFFFFF",
      headerBg: "#FFFFFF",
      footerBg: "#1E1B4B",
      titleColor: "#1E1B4B",
      subtitleColor: "#64748B",
      accentColor: "#4F46E5",
      menuHoverColor: "#4F46E5",
      buttonBg: "#4338CA",
      buttonHoverBg: "#3730A3",
      buttonText: "#FFFFFF",
      tabActiveBg: "#4F46E5",
      tabActiveText: "#FFFFFF",
      borderColor: "#E0E7FF",
    },
  },
  {
    id: "monochrome-noir",
    name: "Monochrome Noir",
    description: "Minimalist editorial black-and-white with sharp contrast.",
    theme: {
      presetId: "monochrome-noir",
      pageBg: "#FFFFFF",
      surfaceBg: "#FAFAFA",
      headerBg: "#FFFFFF",
      footerBg: "#09090B",
      titleColor: "#09090B",
      subtitleColor: "#71717A",
      accentColor: "#09090B",
      menuHoverColor: "#09090B",
      buttonBg: "#09090B",
      buttonHoverBg: "#27272A",
      buttonText: "#FFFFFF",
      tabActiveBg: "#09090B",
      tabActiveText: "#FFFFFF",
      borderColor: "#E4E4E7",
    },
  },
];

export const DEFAULT_STOREFRONT_THEME: IStorefrontTheme =
  STOREFRONT_THEME_PRESETS[0].theme;

export function themeToCssVariables(
  theme?: Partial<IStorefrontTheme> | null
): Record<string, string> {
  const t = { ...DEFAULT_STOREFRONT_THEME, ...(theme || {}) };
  return {
    "--sf-page-bg": t.pageBg,
    "--sf-surface-bg": t.surfaceBg,
    "--sf-header-bg": t.headerBg,
    "--sf-footer-bg": t.footerBg,
    "--sf-title": t.titleColor,
    "--sf-subtitle": t.subtitleColor,
    "--sf-accent": t.accentColor,
    "--sf-menu-hover": t.menuHoverColor,
    "--sf-btn-bg": t.buttonBg,
    "--sf-btn-hover": t.buttonHoverBg,
    "--sf-btn-text": t.buttonText,
    "--sf-tab-active-bg": t.tabActiveBg,
    "--sf-tab-active-text": t.tabActiveText,
    "--sf-border": t.borderColor,
  };
}
