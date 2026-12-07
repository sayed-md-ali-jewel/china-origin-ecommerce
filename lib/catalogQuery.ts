export const CATALOG_PROJECTION =
  "title slug brand category subCategory price discountPrice basePrice salePrice images sizes colors variants isNewArrival isFeatured isBulkAvailable moq bulkPricing ratingAvg ratingCount media";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildCatalogQuery(
  searchParams: { [key: string]: string | undefined },
  fixedCategory?: string
) {
  const andConditions: any[] = [{ isActive: { $ne: false } }];

  const cat = fixedCategory || searchParams.category;
  if (cat) {
    andConditions.push({
      category: { $regex: new RegExp(`^${escapeRegex(cat)}$`, "i") },
    });
  }

  if (searchParams.subCategory) {
    const subs = searchParams.subCategory
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (subs.length === 1) {
      andConditions.push({
        subCategory: { $regex: new RegExp(`^${escapeRegex(subs[0])}$`, "i") },
      });
    } else if (subs.length > 1) {
      andConditions.push({
        subCategory: { $in: subs.map((s) => new RegExp(`^${escapeRegex(s)}$`, "i")) },
      });
    }
  }

  if (searchParams.size) {
    const sizes = searchParams.size
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const sizeRegexes = sizes.map((s) => new RegExp(`^${escapeRegex(s)}$`, "i"));
    if (sizeRegexes.length > 0) {
      andConditions.push({
        $or: [
          { sizes: { $in: sizeRegexes } },
          { "sizes.name": { $in: sizeRegexes } },
          { "variants.size": { $in: sizeRegexes } },
        ],
      });
    }
  }

  if (searchParams.color) {
    const colors = searchParams.color
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const colorRegexes = colors.map((c) => new RegExp(escapeRegex(c), "i"));
    if (colorRegexes.length > 0) {
      andConditions.push({
        $or: [
          { colors: { $in: colorRegexes } },
          { "colors.name": { $in: colorRegexes } },
        ],
      });
    }
  }

  if (searchParams.isBulkAvailable === "true") {
    andConditions.push({ isBulkAvailable: true });
  }
  if (searchParams.maxMoq) {
    const maxMoq = parseInt(searchParams.maxMoq, 10);
    if (!Number.isNaN(maxMoq) && maxMoq > 0) {
      andConditions.push({ moq: { $lte: maxMoq } });
    }
  }
  if (searchParams.inStock === "true") {
    andConditions.push({
      $or: [{ "variants.stock": { $gt: 0 } }, { stock: { $gt: 0 } }],
    });
  }
  if (searchParams.onSale === "true") {
    andConditions.push({
      $or: [{ salePrice: { $gt: 0 } }, { discountPrice: { $gt: 0 } }],
    });
  }
  if (searchParams.isFeatured === "true") {
    andConditions.push({ isFeatured: true });
  }
  if (searchParams.isNewArrival === "true") {
    andConditions.push({ isNewArrival: true });
  }

  if (searchParams.search) {
    const q = escapeRegex(searchParams.search);
    andConditions.push({
      $or: [
        { title: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { subCategory: { $regex: q, $options: "i" } },
        { brand: { $regex: q, $options: "i" } },
      ],
    });
  }

  const minP = searchParams.minPrice ? parseFloat(searchParams.minPrice) : NaN;
  const maxP = searchParams.maxPrice ? parseFloat(searchParams.maxPrice) : NaN;
  if (!Number.isNaN(minP) || !Number.isNaN(maxP)) {
    const effectivePriceExpr = {
      $cond: [
        { $gt: [{ $ifNull: ["$salePrice", 0] }, 0] },
        "$salePrice",
        {
          $cond: [
            { $gt: [{ $ifNull: ["$discountPrice", 0] }, 0] },
            "$discountPrice",
            { $ifNull: ["$basePrice", { $ifNull: ["$price", 0] }] },
          ],
        },
      ],
    };

    const exprChecks: any[] = [];
    if (!Number.isNaN(minP)) exprChecks.push({ $gte: [effectivePriceExpr, minP] });
    if (!Number.isNaN(maxP)) exprChecks.push({ $lte: [effectivePriceExpr, maxP] });

    andConditions.push({
      $expr: exprChecks.length === 1 ? exprChecks[0] : { $and: exprChecks },
    });
  }

  const query = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

  let sortObj: any = { createdAt: -1 };
  if (searchParams.sort === "price-asc") sortObj = { price: 1 };
  if (searchParams.sort === "price-desc") sortObj = { price: -1 };
  if (searchParams.sort === "rating") sortObj = { ratingAvg: -1 };

  return { query, sortObj };
}
