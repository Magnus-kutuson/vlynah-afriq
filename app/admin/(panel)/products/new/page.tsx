import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingNote } from "@/components/spinner";
import { requireAdmin } from "@/lib/auth";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <div className="flex w-full max-w-[880px] flex-col gap-8">
      <Link href="/admin/products" className="w-fit text-sm text-gold hover:text-gold-light">
        ← Products
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold">Add product</h1>
        <p className="text-muted">It appears in the shop as soon as you save it, unless you keep it hidden.</p>
      </div>
      <Suspense fallback={<LoadingNote>Loading…</LoadingNote>}>
        <SignedIn />
      </Suspense>
    </div>
  );
}

async function SignedIn() {
  await requireAdmin();
  return <ProductForm />;
}
