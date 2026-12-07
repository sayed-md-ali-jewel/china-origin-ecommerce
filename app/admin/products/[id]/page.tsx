import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import ProductForm from "@/components/admin/ProductForm";
import { notFound } from "next/navigation";

interface EditProductPageProps {
  params: { id: string };
}

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: EditProductPageProps) {
  await connectToDatabase();
  const product = await Product.findById(params.id).lean();

  if (!product) {
    notFound();
  }

  return <ProductForm initialProduct={JSON.parse(JSON.stringify(product))} isEdit={true} />;
}

