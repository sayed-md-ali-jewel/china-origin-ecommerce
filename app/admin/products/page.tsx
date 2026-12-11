import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import AdminProductsClient from "@/components/admin/AdminProductsClient";
import { AdminPage, AdminPageHeader, AdminCard } from "@/components/admin/ui/AdminUI";
import Link from "next/link";
import { Plus, ChevronLeft, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

interface Props {
  searchParams?: {
    page?: string;
    search?: string;
    category?: string;
    subCategory?: string;
    sort?: string;
  };
}

export default async function AdminProductsPage({ searchParams }: Props) {
  await connectToDatabase();
  const page = Math.max(1, parseInt(searchParams?.page || "1", 10));
  const limit = 50;
  const search = searchParams?.search?.trim() || "";
  const category = searchParams?.category?.trim() || "";
  const subCategory = searchParams?.subCategory?.trim() || "";
  const sort = searchParams?.sort?.trim() || "newest";

  const query: any = {};
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { slug: { $regex: search, $options: "i" } },
      { styleId: { $regex: search, $options: "i" } },
      { brand: { $regex: search, $options: "i" } },
    ];
  }
  if (category && category !== "all") {
    const escapedCat = category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.category = { $regex: new RegExp(`^${escapedCat}$`, "i") };
  }
  if (subCategory && subCategory !== "all") {
    const escapedSub = subCategory.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.subCategory = { $regex: new RegExp(`^${escapedSub}$`, "i") };
  }

  let sortObj: any = { createdAt: -1 };
  if (sort === "oldest") sortObj = { createdAt: 1 };
  if (sort === "price-asc") sortObj = { price: 1 };
  if (sort === "price-desc") sortObj = { price: -1 };
  if (sort === "title-asc") sortObj = { title: 1 };

  const [totalProducts, products, distinctTypes] = await Promise.all([
    Product.countDocuments(query),
    Product.find(query)
      .sort(sortObj)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.distinct("subCategory"),
  ]);

  const productTypes = (distinctTypes as string[])
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const totalPages = Math.max(1, Math.ceil(totalProducts / limit));

  const buildHref = (overrides: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const nextSearch = overrides.search !== undefined ? String(overrides.search) : search;
    const nextCat = overrides.category !== undefined ? String(overrides.category) : category;
    const nextSub =
      overrides.subCategory !== undefined ? String(overrides.subCategory) : subCategory;
    const nextSort = overrides.sort !== undefined ? String(overrides.sort) : sort;
    const nextPage = overrides.page !== undefined ? String(overrides.page) : "1";

    if (nextSearch) params.set("search", nextSearch);
    if (nextCat && nextCat !== "all") params.set("category", nextCat);
    if (nextSub && nextSub !== "all") params.set("subCategory", nextSub);
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    if (nextPage && nextPage !== "1") params.set("page", nextPage);
    const qs = params.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };

  return (
    <AdminPage>
      <AdminPageHeader
        title="Product Inventory & Bulk Specifications"
        description="Manage catalog styles, volume pricing tiers, per-variant inventory, and bulk readiness."
        actions={
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 h-10 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </Link>
        }
      />

      {/* Unified Products Card */}
      <AdminCard padding="none" className="overflow-hidden">
        <AdminProductsClient
          initialProducts={JSON.parse(JSON.stringify(products))}
          productTypes={productTypes}
          selectedSubCategory={subCategory}
          selectedCategory={category}
          selectedSort={sort}
          searchQuery={search}
          totalProducts={totalProducts}
        />

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-zinc-800/80 border-t border-slate-200 dark:border-zinc-700 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-mono text-[11px]">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={buildHref({ page: page - 1 })}
                aria-disabled={page <= 1}
                className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium ${
                  page <= 1
                    ? "opacity-40 pointer-events-none"
                    : "hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </Link>
              <Link
                href={buildHref({ page: page + 1 })}
                aria-disabled={page >= totalPages}
                className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium ${
                  page >= totalPages
                    ? "opacity-40 pointer-events-none"
                    : "hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </AdminCard>
    </AdminPage>
  );
}
