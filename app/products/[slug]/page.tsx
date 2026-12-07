import { notFound } from "next/navigation";
import type { Metadata } from "next";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import Review from "@/models/Review";
import SizeGuide from "@/models/SizeGuide";
import ProductDetailsClient from "@/components/products/ProductDetailsClient";
import { BRAND } from "@/lib/constants";

interface Props {
  params: { slug: string };
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connectToDatabase();
  const product = await Product.findOne({ slug: params.slug }).lean();

  if (!product) {
    return { title: `Product Not Found - ${BRAND.name}` };
  }

  return {
    title: `${product.title} | ${BRAND.name}`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.title} | ${BRAND.name}`,
      description: product.description.slice(0, 160),
      images: product.images?.[0] ? [{ url: product.images[0] }] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  await connectToDatabase();

  const product = await Product.findOne({ slug: params.slug }).lean();
  if (!product) {
    notFound();
  }

  const sizeGuideKey = (product as any).sizeGuide;
  const [related, reviews, savedGuide] = await Promise.all([
    Product.find({
      category: product.category,
      _id: { $ne: product._id },
    })
      .limit(10)
      .lean(),
    Review.find({ product: product._id })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .lean(),
    sizeGuideKey && sizeGuideKey !== "custom" && sizeGuideKey !== "none"
      ? SizeGuide.findOne({ slug: sizeGuideKey }).lean()
      : Promise.resolve(null),
  ]);

  const serializedProduct = JSON.parse(JSON.stringify(product));
  if (savedGuide) {
    serializedProduct.resolvedSizeGuide = JSON.parse(JSON.stringify(savedGuide));
  }

  const sellingPrice =
    serializedProduct.salePrice && serializedProduct.salePrice > 0
      ? serializedProduct.salePrice
      : serializedProduct.basePrice || serializedProduct.price || 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: serializedProduct.title,
    description: serializedProduct.description,
    image: serializedProduct.images || [],
    brand: {
      "@type": "Brand",
      name: serializedProduct.brand || BRAND.name,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: sellingPrice,
      availability: "https://schema.org/InStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: serializedProduct.ratings?.average || 5.0,
      reviewCount: Math.max(1, reviews.length),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailsClient
        product={serializedProduct}
        relatedProducts={JSON.parse(JSON.stringify(related))}
        initialReviews={JSON.parse(JSON.stringify(reviews))}
      />
    </>
  );
}

