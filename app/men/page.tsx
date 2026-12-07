import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import ProductCatalogView from "@/components/products/ProductCatalogView";
import { CATEGORIES } from "@/lib/constants";
import { buildCatalogQuery, CATALOG_PROJECTION } from "@/lib/catalogQuery";

interface PageProps {
  searchParams: { [key: string]: string | undefined };
}

export const dynamic = "force-dynamic";

export default async function MenPage({ searchParams }: PageProps) {
  await connectToDatabase();

  const category = CATEGORIES.find((c) => c.slug === "men")!;
  const { query, sortObj } = buildCatalogQuery(searchParams, "men");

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
      title="Men's Wardrobe Collection"
      subtitle="Refined tailoring, structured casualwear, and commercial bulk production for gentlemen."
      categorySlug="men"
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
