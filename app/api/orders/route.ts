import { z } from "zod";
import { secureOriginMatches } from "@/src/lib/admin-auth";
import { createShopOrder } from "@/src/lib/shop-data";

const customerSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[+0-9\s()-]{8,24}$/)
    .refine((value) => value.replace(/\D/g, "").length >= 8),
  address: z.string().trim().min(8).max(500),
});

function errorResponse(message: string, status: number) {
  const body = `<!doctype html>
    <html lang="ar" dir="rtl">
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>تعذر إكمال الطلب</title>
      <body style="font-family:Arial,sans-serif;background:#fffafd;color:#38342f;padding:48px 20px;text-align:center">
        <main style="max-width:480px;margin:auto">
          <h1>تعذر إكمال الطلب</h1>
          <p>${message}</p>
          <p>ارجعي للمتجر، راجعي بيانات الطلب، وحاولي مرة تانية.</p>
          <a href="/" style="color:#9e0757">العودة للمتجر</a>
        </main>
      </body>
    </html>`;

  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  const host = request.headers.get("host");
  if (!secureOriginMatches(request.headers.get("origin"), host)) {
    return errorResponse("الطلب غير صالح.", 403);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_384) {
    return errorResponse("بيانات الطلب أكبر من المسموح.", 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("بيانات الطلب غير مكتملة.", 400);
  }

  const customer = customerSchema.safeParse({
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
    address: formData.get("address"),
  });
  if (!customer.success) {
    return errorResponse("راجعي الاسم ورقم الموبايل وعنوان التوصيل.", 400);
  }

  const rawItems = formData.getAll("items");
  if (rawItems.length === 0 || rawItems.length > 20) {
    return errorResponse("السلة فاضية أو تحتوي منتجات كثيرة.", 400);
  }

  const itemMap = new Map<string, number>();
  for (const rawItem of rawItems) {
    if (typeof rawItem !== "string") {
      return errorResponse("بيانات المنتجات غير صالحة.", 400);
    }

    const [productId, rawQuantity, extra] = rawItem.split(":");
    const productIdResult = z.uuid().safeParse(productId);
    const quantity = Number(rawQuantity);
    if (
      extra !== undefined ||
      !productIdResult.success ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99
    ) {
      return errorResponse("بيانات المنتجات غير صالحة.", 400);
    }

    itemMap.set(productId, (itemMap.get(productId) ?? 0) + quantity);
  }

  if ([...itemMap.values()].some((quantity) => quantity > 99)) {
    return errorResponse("كمية المنتج أكبر من المسموح.", 400);
  }

  let order: Awaited<ReturnType<typeof createShopOrder>>;
  try {
    order = await createShopOrder({
      ...customer.data,
      items: [...itemMap].map(([productId, quantity]) => ({
        productId,
        quantity,
      })),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SHOP_ORDER_PRODUCT_UNAVAILABLE") {
      return errorResponse("بعض المنتجات لم تعد متاحة. حدّثي المتجر وحاولي تاني.", 409);
    }
    console.error("Could not save customer order.", error);
    return errorResponse("حصلت مشكلة أثناء حفظ الطلب.", 500);
  }

  const whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "201121178907";
  if (!whatsappNumber || !/^\d{8,15}$/.test(whatsappNumber)) {
    console.error("NEXT_PUBLIC_WHATSAPP_NUMBER is missing or invalid.");
    return errorResponse(
      "اتحفظ طلبك، لكن تعذر فتح واتساب. تواصلي مع المتجر لإكمال التأكيد.",
      500,
    );
  }

  const orderCode = order.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  const items = order.items
    .map(
      (item) =>
        `• ${item.name} × ${item.quantity} — ${item.lineTotal.toFixed(2)} ج.م`,
    )
    .join("\n");
  const message = [
    `طلب جديد #${orderCode} من أم البراندات Brands Mom`,
    "",
    items,
    "",
    `الإجمالي: ${order.total.toFixed(2)} ج.م`,
    `الاسم: ${customer.data.customerName}`,
    `رقم الهاتف: ${customer.data.customerPhone}`,
    `العنوان: ${customer.data.address}`,
  ].join("\n");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  return new Response(null, {
    status: 303,
    headers: {
      Location: whatsappUrl,
      "Cache-Control": "no-store",
    },
  });
}
