import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import ProductCatalogView from "@/components/products/ProductCatalogView";
import { buildCatalogQuery, CATALOG_PROJECTION } from "@/lib/catalogQuery";

interface PageProps {
  searchParams: { [key: string]: string | undefined };
}

export const dynamic = "force-dynamic";

export default async function ShopPage({ searchParams }: PageProps) {
  await connectToDatabase();

  const { query, sortObj } = buildCatalogQuery(searchParams);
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
      title={searchParams.search ? `Search: "${searchParams.search}"` : "Complete Apparel Catalog"}
      subtitle="Browse our full collection of ready-to-wear luxury garments and volume-discounted bulk lines."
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
