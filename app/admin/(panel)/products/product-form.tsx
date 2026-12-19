"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { createProduct, deleteProduct, updateProduct, type AdminResult } from "@/app/actions/admin";
import { adminInput, AdminField, amountToInput, ResultMessage, SaveButton } from "@/components/admin-ui";

// Add and edit a product. The form is submitted by hand (not with action=) so
// React doesn't reset it afterwards: its automatic reset puts dropdowns back to
// their first option even when they're controlled.

export type ProductFormValues = {
  id?: string;
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number | null;
  sizes: string;
  prints: string;
  isNew: boolean;
  isPublished: boolean;
  images: { id: string; path: string; alt: string }[];
};

const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Custom"];
const ACCESSORY_SIZES = ["One size"];

export function ProductForm({ product, justCreated }: { product?: ProductFormValues; justCreated?: string }) {
  const router = useRouter();
  const editing = Boolean(product?.id);
  const action = editing ? updateProduct.bind(null, product!.id!) : createProduct;
  const [result, formAction, pending] = useActionState<AdminResult | null, FormData>(
    action,
    justCreated ? { ok: true, message: justCreated } : null,
  );

  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? "women");
  const [price, setPrice] = useState(amountToInput(product?.price ?? null));
  const [stock, setStock] = useState(product?.stock == null ? "" : String(product.stock));
  const [description, setDescription] = useState(product?.description ?? "");
  const [sizes, setSizes] = useState<string[]>(product?.sizes ? product.sizes.split(",").filter(Boolean) : []);
  const [prints, setPrints] = useState(product?.prints ?? "");
  const [isNew, setIsNew] = useState(product?.isNew ?? true);
  const [isPublished, setIsPublished] = useState(product?.isPublished ?? true);
  const formRef = useRef<HTMLFormElement>(null);

  // A new product goes to its own edit page once saved.
  useEffect(() => {
    if (!editing && result?.ok && result.id) {
      router.replace(`/admin/products/${result.id}?created=${isPublished ? "published" : "draft"}`);
    } else if (editing && result?.ok) {
      // Clear the chosen photos and "remove" ticks; the saved ones now show above.
      formRef.current?.querySelectorAll<HTMLInputElement>('input[type="file"], input[name="removeImage"]').forEach((el) => {
        if (el.type === "file") el.value = "";
        else el.checked = false;
      });
      router.refresh();
    }
  }, [result, editing, router, isPublished]);

  const sizeChoices = category === "accessories" ? [...ACCESSORY_SIZES, ...CLOTHING_SIZES] : CLOTHING_SIZES;
  const toggleSize = (s: string) => setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <div className="flex flex-col gap-8">
      <form
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => formAction(data));
        }}
        className="grid gap-6 border border-line bg-panel p-6">
        <AdminField label="Product name">
          <input name="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ankara Wrap Dress" className={adminInput} />
        </AdminField>

        <div className="flex flex-wrap gap-4">
          <AdminField label="Category">
            <select name="category" value={category} onChange={(e) => setCategory(e.target.value)} className={adminInput}>
              <option value="women">Women</option>
              <option value="men">Men</option>
              <option value="accessories">Accessories</option>
            </select>
          </AdminField>
          <AdminField label="Price (GH₵)">
            <input name="price" required inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 650" className={adminInput} />
          </AdminField>
          <AdminField label="Quantity in stock" hint="Leave empty if you make it to order.">
            <input name="stock" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="Made to order" className={adminInput} />
          </AdminField>
        </div>

        <AdminField label="Description">
          <textarea
            name="description"
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Fabric, fit, details…"
            className={`${adminInput} h-auto py-3`}
          />
        </AdminField>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-2 text-[13px] text-muted">Sizes available</legend>
          <input type="hidden" name="sizes" value={sizes.join(",")} />
          <div className="flex flex-wrap gap-2">
            {sizeChoices.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={sizes.includes(s)}
                onClick={() => toggleSize(s)}
                className="h-10 min-w-12 cursor-pointer border border-[#3a3320] px-3 text-sm text-muted hover:border-gold aria-pressed:border-gold aria-pressed:bg-gold aria-pressed:font-semibold aria-pressed:text-background"
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>

        <AdminField label="Prints / colours" hint="Separate them with commas.">
          <input name="prints" maxLength={500} value={prints} onChange={(e) => setPrints(e.target.value)} placeholder="e.g. Royal Gold, Midnight Blue" className={adminInput} />
        </AdminField>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-[13px] text-muted">Photos</legend>
          {product?.images.length ? (
            <ul className="flex flex-wrap gap-3">
              {product.images.map((img, i) => (
                <li key={img.id} className="flex w-28 flex-col gap-1.5">
                  <span className="relative aspect-[3/4] overflow-hidden border border-line bg-[#1a1710]">
                    <Image src={img.path} alt={img.alt} fill sizes="112px" className="object-cover" />
                    {i === 0 && <span className="absolute top-1 left-1 bg-background/85 px-1.5 text-[10px] text-gold">MAIN</span>}
                  </span>
                  <label className="flex items-center gap-1.5 text-xs text-muted">
                    <input type="checkbox" name="removeImage" value={img.id} className="size-4 accent-[#e8a598]" />
                    Remove
                  </label>
                </li>
              ))}
            </ul>
          ) : null}
          <input
            type="file"
            name="images"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="text-sm text-muted file:mr-3 file:h-10 file:cursor-pointer file:border file:border-[#3a3320] file:bg-background file:px-4 file:text-foreground hover:file:border-gold"
          />
          <span className="text-xs text-[#9a927c]">JPG, PNG or WebP, up to 5 MB each and 4 at a time. The first photo is the one shown in the shop.</span>
        </fieldset>

        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-2.5 text-[15px]">
            <input type="checkbox" name="isNew" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} className="size-5 accent-[#d4af37]" />
            Mark as &ldquo;New&rdquo; in the shop
          </label>
          <label className="flex items-center gap-2.5 text-[15px]">
            <input type="checkbox" name="isPublished" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="size-5 accent-[#d4af37]" />
            Show in the shop
            <span className="text-sm text-[#9a927c]">(untick to keep it as a hidden draft)</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
          <SaveButton pending={pending}>{editing ? "Save changes" : "Save product"}</SaveButton>
          <Link href="/admin/products" className="text-sm text-muted hover:text-gold">
            {editing ? "Back to products" : "Cancel"}
          </Link>
          <ResultMessage result={result} />
        </div>
      </form>

      {editing && <DeleteProduct productId={product!.id!} name={product!.name} />}
    </div>
  );
}

function DeleteProduct({ productId, name }: { productId: string; name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<AdminResult | null>(null);

  return (
    <section aria-labelledby="del-h" className="flex flex-col gap-3 border border-[#5a3a32] p-6">
      <h2 id="del-h" className="font-semibold text-[#e8a598]">Delete this product</h2>
      <p className="text-sm text-muted">
        Removes it and its photos. If anyone has ordered it, it&apos;s hidden instead, so their orders stay complete.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Delete “${name}”? This can't be undone.`)) return;
          startTransition(async () => {
            const res = await deleteProduct(productId);
            setResult(res);
            if (res.ok && res.message === "Product deleted.") router.push("/admin/products");
            else router.refresh();
          });
        }}
        className="h-11 w-fit cursor-pointer border border-[#5a3a32] px-5 text-sm text-[#e8a598] hover:border-[#e8a598] disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Deleting…" : "Delete product"}
      </button>
      <ResultMessage result={result} />
    </section>
  );
}
