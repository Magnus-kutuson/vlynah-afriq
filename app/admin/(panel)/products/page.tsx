import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingNote } from "@/components/spinner";
import { getAdminProducts } from "@/lib/admin-data";
import { formatPrice } from "@/lib/money";
import { PublishToggle } from "./publish-toggle";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold">Products</h1>
          <p className="text-muted">Everything in your shop. Hidden products stay here but shoppers can&apos;t see them.</p>
        </div>
        <Link href="/admin/products/new" className="flex h-12 items-center bg-gold px-6 font-semibold text-background hover:bg-gold-light hover:text-background">
          + Add product
        </Link>
      </div>
      <Suspense fallback={<LoadingNote>Loading products…</LoadingNote>}>
        <ProductTable />
      </Suspense>
    </>
  );
}

const CATEGORY: Record<string, string> = { women: "Women", men: "Men", accessories: "Accessories" };

async function ProductTable() {
  const products = await getAdminProducts();
  if (products.length === 0) {
    return (
      <div className="border border-line bg-panel p-10 text-center text-muted">
        No products yet. <Link href="/admin/products/new">Add your first one →</Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto border border-line [scrollbar-color:#3a3320_transparent]">
      <table className="w-full min-w-[600px] border-collapse text-left text-[15px]">
        <thead className="bg-panel text-xs font-semibold tracking-[0.12em] text-[#9a927c]">
          <tr>
            <th scope="col" className="px-4 py-3">PRODUCT</th>
            <th scope="col" className="px-4 py-3">CATEGORY</th>
            <th scope="col" className="px-4 py-3 text-right">PRICE</th>
            <th scope="col" className="px-4 py-3">STOCK</th>
            <th scope="col" className="px-4 py-3">IN SHOP</th>
            <th scope="col" className="px-4 py-3"><span className="sr-only">Edit</span></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const img = p.images[0];
            return (
              <tr key={p.id} className="border-t border-line hover:bg-[#12100c]">
                <th scope="row" className="px-4 py-3 font-semibold">
                  <span className="flex items-center gap-3">
                    <span className="relative size-12 shrink-0 overflow-hidden border border-line bg-[#1a1710]">
                      {img && <Image src={img.path} alt="" fill sizes="48px" className="object-cover" />}
                    </span>
                    <span className="flex flex-col">
                      {p.name}
                      <span className="text-xs font-normal text-[#9a927c]">
                        {p.isNew ? "Marked new · " : ""}
                        {p._count.orderItems} order{p._count.orderItems === 1 ? "" : "s"}
                      </span>
                    </span>
                  </span>
                </th>
                <td className="px-4 py-3 text-muted">{CATEGORY[p.category] ?? p.category}</td>
                <td className="px-4 py-3 text-right text-gold">{formatPrice(p.price)}</td>
                <td className="px-4 py-3">
                  {p.stock === null ? (
                    <span className="text-muted">Made to order</span>
                  ) : p.stock === 0 ? (
                    <span className="text-[#e8a598]">Sold out</span>
                  ) : (
                    <span>In stock · {p.stock}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <PublishToggle productId={p.id} name={p.name} published={p.isPublished} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/products/${p.id}`}
                    className="inline-flex h-10 items-center border border-[#3a3320] px-4 text-sm text-foreground hover:border-gold hover:text-gold"
                  >
                    Edit<span className="sr-only"> {p.name}</span>
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
