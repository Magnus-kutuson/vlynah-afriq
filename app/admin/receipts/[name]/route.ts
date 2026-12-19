import { getAdmin } from "@/lib/auth";
import { readUpload } from "@/lib/uploads";

// Payment receipts contain customers' bank details, so only a signed-in admin can view them.
export async function GET(_req: Request, ctx: RouteContext<"/admin/receipts/[name]">) {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });

  const { name } = await ctx.params;
  const file = await readUpload("receipts", name);
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Stops a crafted PDF or image from running scripts on the site.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
