import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ imageId: string }> },
) {
  const { imageId } = await params;
  const admin = createAdminClient();
  const { data } = await admin
    .from("product_images")
    .select("storage_path, products!inner(status)")
    .eq("id", imageId)
    .maybeSingle();
  if (!data) return new NextResponse("Not found", { status: 404 });
  const product = Array.isArray(data.products) ? data.products[0] : data.products;
  if (!product || product.status !== "published") {
    const user = await getAdminUser();
    if (!user) return new NextResponse("Not found", { status: 404 });
  }
  const downloaded = await admin.storage.from("product-images").download(data.storage_path);
  if (downloaded.error || !downloaded.data) return new NextResponse("Not found", { status: 404 });
  const bytes = await downloaded.data.arrayBuffer();
  const contentType = data.storage_path.endsWith(".png")
    ? "image/png"
    : data.storage_path.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": product?.status === "published" ? "public, max-age=3600" : "private, no-store",
    },
  });
}
