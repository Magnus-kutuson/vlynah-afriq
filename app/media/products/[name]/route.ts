import { readUpload } from "@/lib/uploads";

// Serves uploaded product photos: /media/products/<name>
export async function GET(_req: Request, ctx: RouteContext<"/media/products/[name]">) {
  const { name } = await ctx.params;
  const file = await readUpload("products", name);
  if (!file || file.contentType === "application/pdf") {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable", // names are unique, so they never change
      "X-Content-Type-Options": "nosniff",
    },
  });
}
