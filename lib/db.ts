import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";

// One shared database connection for the whole app.
// In development, Next.js reloads files often, so the client is kept on
// globalThis to avoid opening a new connection on every reload.

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Add it to the .env file.");
  }
  // Neon's pooled address: many short connections are shared on Neon's side.
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: { client: ReturnType<typeof createClient>; ctor: unknown };
};

// After `prisma generate` (e.g. a new table), the reloaded PrismaClient class
// is a different object, so the old kept client is replaced instead of reused.
let cached = globalForPrisma.prisma;
if (!cached?.client || cached.ctor !== PrismaClient) {
  void cached?.client?.$disconnect().catch(() => {});
  cached = { client: createClient(), ctor: PrismaClient };
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = cached;
}

export const db = cached.client;
