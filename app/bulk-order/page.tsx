import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import BulkOrderPageClient from "@/components/bulk/BulkOrderPageClient";
import type { Metadata } from "next";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Bulk Order & RFQ Matrix | ${BRAND.name}`,
  description:
    "Direct manufacturing portal. Build custom multi-size quantity matrix, import purchase orders via CSV/Excel, and request B2B wholesale quotations.",
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: { [key: string]: string | undefined };
}

export default async function BulkOrderPage({ searchParams }: Props) {
  await connectToDatabase();

  const products = await Product.find({})
    .sort({ isBulkAvailable: -1, title: 1 })
    .lean();

  const prefillQty = searchParams.prefillQty ? parseInt(searchParams.prefillQty, 10) : 20;

  return (
    <BulkOrderPageClient
      products={JSON.parse(JSON.stringify(products))}
      initialPrefillProduct={searchParams.prefillProduct}
      initialPrefillQty={prefillQty}
    />
  );
}

