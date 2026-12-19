import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingNote } from "@/components/spinner";
import { getAdminProduct } from "@/lib/admin-data";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <div className="flex w-full max-w-[880px] flex-col gap-8">
      <Link href="/admin/products" className="w-fit text-sm text-gold hover:text-gold-light">
        ← Products
      </Link>
      <Suspense fallback={<LoadingNote>Loading product…</LoadingNote>}>
        <Edit params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Edit({ params, searchParams }: Pick<PageProps<"/admin/products/[id]">, "params" | "searchParams">) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  // getAdminProduct() checks the admin is signed in.
  const product = await getAdminProduct(id);
  if (!product) notFound();

  const justCreated = created === "published" ? "Product added and shown in the shop." : created === "draft" ? "Product saved as a hidden draft." : undefined;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold">{product.name}</h1>
          <p className="text-muted">{product.isPublished ? "Shown in the shop." : "Hidden from the shop."}</p>
        </div>
      </div>
      <ProductForm
        justCreated={justCreated}
        product={{
          id: product.id,
          name: product.name,
          category: product.category,
          description: product.description,
          price: product.price,
          stock: product.stock,
          sizes: product.sizes,
          prints: product.prints,
          isNew: product.isNew,
          isPublished: product.isPublished,
          images: product.images.map((i) => ({ id: i.id, path: i.path, alt: i.alt })),
        }}
      />
    </>
  );
}
