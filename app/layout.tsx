import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/providers/AuthProvider";
import ToastProvider from "@/components/providers/ToastProvider";
import StorefrontShell from "@/components/layout/StorefrontShell";
import { BRAND } from "@/lib/constants";
import connectToDatabase from "@/lib/db";
import SiteSettings from "@/models/SiteSettings";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  let faviconHref = "";
  let brandName = BRAND.name;

  try {
    await connectToDatabase();
    const doc: any = await SiteSettings.findOne({ key: "global" })
      .select("header.faviconUrl header.brandName updatedAt")
      .lean();
    const rawFavicon = doc?.header?.faviconUrl
      ? String(doc.header.faviconUrl).trim()
      : "";
    if (rawFavicon) {
      const version = doc?.updatedAt
        ? new Date(doc.updatedAt).getTime()
        : rawFavicon.length;
      faviconHref = `/api/favicon?v=${version}`;
    }
    if (doc?.header?.brandName) {
      brandName = String(doc.header.brandName).trim() || BRAND.name;
    }
  } catch {
    // Fallback to static brand defaults when DB is unreachable
  }

  return {
    title: `${brandName} | Luxury Fashion & B2B Wholesale Manufacturing`,
    description:
      "Luxury ready-to-wear essentials for Men, Women, and Kids. High-volume custom apparel manufacturing, tiered bulk pricing, and rapid quotation.",
    ...(faviconHref
      ? {
          icons: {
            icon: faviconHref,
            shortcut: faviconHref,
            apple: faviconHref,
          },
        }
      : {}),
    openGraph: {
      title: `${brandName} | Luxury Fashion & B2B Wholesale Manufacturing`,
      description:
        "Luxury apparel & wholesale supply for Men, Women, and Kids. Transparent bulk pricing & flexible production runs.",
      siteName: brandName,
      images: [
        {
          url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1200",
          width: 1200,
          height: 630,
          alt: brandName,
        },
      ],
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={poppins.variable}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col font-sans antialiased bg-background text-foreground">
        <AuthProvider>
          <ToastProvider />
          <StorefrontShell>{children}</StorefrontShell>
        </AuthProvider>
      </body>
    </html>
  );
}

