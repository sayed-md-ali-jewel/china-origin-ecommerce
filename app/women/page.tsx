import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import ProductCatalogView from "@/components/products/ProductCatalogView";
import { CATEGORIES } from "@/lib/constants";
import { buildCatalogQuery, CATALOG_PROJECTION } from "@/lib/catalogQuery";

interface PageProps {
  searchParams: { [key: string]: string | undefined };
}

export const dynamic = "force-dynamic";

export default async function WomenPage({ searchParams }: PageProps) {
  await connectToDatabase();

  const category = CATEGORIES.find((c) => c.slug === "women")!;
  const { query, sortObj } = buildCatalogQuery(searchParams, "women");

  const page = Math.max(1, parseInt(searchParams.page || "1", 10));
  const limit = 12;
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(query)
      .select(CATALOG_PROJECTION)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(query),
  ]);

  return (
    <ProductCatalogView
      title="Women's Couture & Essentials"
      subtitle="Fluid silhouettes, artisanal kurtis, luxury dresses, and high-volume wholesale apparel."
      categorySlug="women"
      subCategories={category.subCategories}
      products={JSON.parse(JSON.stringify(products))}
      pagination={{
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      }}
      searchParams={searchParams}
    />
  );
}
