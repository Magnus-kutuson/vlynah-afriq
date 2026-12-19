// Adds sample data so the shop has something to show while it's being built.
// Run with: npx prisma db seed
// Safe to run more than once: it fills in missing data but never overwrites
// anything the owner has already changed (e.g. a price that isn't 0).
//
// SAMPLE PRICES AND DELIVERY FEES: these are made up for testing.
// The owner should set the real ones in the admin area.
// Amounts are in pesewas: 65000 = GH₵650.

import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

const PRODUCTS = [
  {
    slug: "ankara-wrap-dress",
    name: "Ankara Wrap Dress",
    category: "women",
    description: "A flowing wrap dress in bold Ankara print, with a tie waist and flutter sleeves.",
    price: 65000,
    sizes: "XS,S,M,L,XL,Custom",
    prints: "Royal Gold,Midnight Blue,Terracotta",
    stock: null,
    isNew: true,
  },
  {
    slug: "embroidered-kaftan",
    name: "Embroidered Kaftan",
    category: "men",
    description: "A relaxed kaftan with hand-finished embroidery at the neckline.",
    price: 85000,
    sizes: "S,M,L,XL,Custom",
    prints: "",
    stock: null,
    isNew: false,
  },
  {
    slug: "two-piece-print-set",
    name: "Two-Piece Print Set",
    category: "women",
    description: "A matching top and skirt in vibrant African print.",
    price: 55000,
    sizes: "XS,S,M,L,XL,Custom",
    prints: "",
    stock: null,
    isNew: true,
  },
  {
    slug: "beaded-statement-bag",
    name: "Beaded Statement Bag",
    category: "accessories",
    description: "A handmade beaded bag to finish the look.",
    price: 30000,
    sizes: "",
    prints: "",
    stock: null,
    isNew: false,
  },
];

// Placeholder photos from Unsplash (free licence), stored in public/images.
// Replace them with photos of the shop's own pieces before launch.
const IMAGES: Record<string, { path: string; alt: string }> = {
  "ankara-wrap-dress": { path: "/images/ankara-wrap-dress.jpg", alt: "Woman in a pink and yellow Ankara print dress" },
  "embroidered-kaftan": { path: "/images/embroidered-kaftan.jpg", alt: "Man in a long green kaftan with embroidered detail" },
  "two-piece-print-set": { path: "/images/two-piece-print-set.jpg", alt: "Woman in a yellow print outfit by the sea" },
  "beaded-statement-bag": { path: "/images/beaded-statement-bag.jpg", alt: "Beaded bracelets and a decorated clutch bag" },
};

const DELIVERY = [
  { id: "standard", name: "Standard delivery", note: "", fee: 4000, position: 0 },
  { id: "express", name: "Express delivery", note: "", fee: 8000, position: 1 },
];

async function main() {
  // Created oldest-first so the home page (newest first) shows them in this order.
  for (const [i, p] of [...PRODUCTS].reverse().entries()) {
    const createdAt = new Date(Date.now() - (PRODUCTS.length - i) * 60_000);
    await db.product.upsert({ where: { slug: p.slug }, update: {}, create: { ...p, createdAt } });
    // Fill in a sample price only where none has been set yet.
    await db.product.updateMany({ where: { slug: p.slug, price: 0 }, data: { price: p.price } });
  }

  // Give each sample product its placeholder photo if it has none yet.
  for (const [slug, image] of Object.entries(IMAGES)) {
    const product = await db.product.findUnique({ where: { slug }, include: { images: true } });
    if (product && product.images.length === 0) {
      await db.productImage.create({ data: { productId: product.id, ...image } });
    }
  }

  await db.shopSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, currency: "GHS" } });
  // Earlier versions of this script defaulted to NGN; the shop sells in cedis.
  await db.shopSettings.updateMany({ where: { id: 1, currency: "NGN" }, data: { currency: "GHS" } });

  for (const d of DELIVERY) {
    await db.deliveryMethod.upsert({ where: { id: d.id }, update: {}, create: d });
    await db.deliveryMethod.updateMany({ where: { id: d.id, fee: 0 }, data: { fee: d.fee } });
  }

  console.log(
    `Seeded ${await db.product.count()} products, ${await db.productImage.count()} product photos, ` +
      `shop settings and ${DELIVERY.length} delivery options.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
