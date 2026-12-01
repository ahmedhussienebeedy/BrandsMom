"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createAdminSession,
  destroyAdminSession,
  getAdminSession,
  isAdminConfigured,
  secureOriginMatches,
  verifyAdminCredentials,
} from "@/src/lib/admin-auth";
import {
  createShopExpense,
  createProduct,
  deleteShopExpense,
  deleteProduct,
  orderStatuses,
  updateProductCost,
  updateShopOrderStatus,
} from "@/src/lib/shop-data";

type LoginState = { error?: string };

const productSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(["نساء", "أطفال", "فساتين"]),
  price: z.coerce.number().positive().max(1_000_000),
  costPrice: z.coerce.number().nonnegative().max(1_000_000),
  imageUrl: z
    .url()
    .max(2048)
    .refine((value) => new URL(value).protocol === "https:"),
  isNew: z.boolean(),
});

const productCostSchema = z.object({
  id: z.uuid(),
  costPrice: z.coerce.number().nonnegative().max(1_000_000),
});

const expenseSchema = z.object({
  description: z.string().trim().min(2).max(100),
  amount: z.coerce.number().positive().max(10_000_000),
});

async function validateSameOrigin() {
  const requestHeaders = await headers();
  return secureOriginMatches(
    requestHeaders.get("origin"),
    requestHeaders.get("host"),
  );
}

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!(await validateSameOrigin())) {
    return { error: "الطلب غير صالح. حدّثي الصفحة وحاولي مرة تانية." };
  }
  if (!isAdminConfigured()) {
    return { error: "إعدادات الإدارة أو قاعدة البيانات غير مكتملة." };
  }

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (
    !z.email().safeParse(email).success ||
    password.length < 1 ||
    password.length > 200
  ) {
    return { error: "راجعي البريد الإلكتروني وكلمة المرور." };
  }

  const requestHeaders = await headers();
  const clientIp = requestHeaders.get("x-real-ip")?.trim();
  const forwardedIp = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const rateKey = clientIp || forwardedIp || "unknown";
  const db = (await import("@/src/lib/shop-data")).getShopPool();
  const limit = await db.query<{ blocked: boolean }>(
    `INSERT INTO admin_login_attempts (ip_key, attempts, window_started_at)
     VALUES ($1, 0, now())
     ON CONFLICT (ip_key) DO UPDATE SET
       attempts = CASE
         WHEN admin_login_attempts.window_started_at < now() - interval '15 minutes'
           THEN 0
         ELSE admin_login_attempts.attempts
       END,
       window_started_at = CASE
         WHEN admin_login_attempts.window_started_at < now() - interval '15 minutes'
           THEN now()
         ELSE admin_login_attempts.window_started_at
       END,
       blocked_until = CASE
         WHEN admin_login_attempts.blocked_until <= now()
           THEN NULL
         ELSE admin_login_attempts.blocked_until
       END
     RETURNING COALESCE(blocked_until > now(), FALSE) AS blocked`,
    [rateKey],
  );

  if (limit.rows[0]?.blocked) {
    return { error: "محاولات كتير. استني ١٥ دقيقة وجربي تاني." };
  }

  if (!verifyAdminCredentials(email, password)) {
    await db.query(
      `UPDATE admin_login_attempts
       SET attempts = attempts + 1,
           blocked_until = CASE
             WHEN attempts + 1 >= 5 THEN now() + interval '15 minutes'
             ELSE blocked_until
           END
       WHERE ip_key = $1`,
      [rateKey],
    );
    return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." };
  }

  await db.query("DELETE FROM admin_login_attempts WHERE ip_key = $1", [rateKey]);
  await createAdminSession(email.trim().toLowerCase());
  redirect("/admin");
}

export async function createProductAction(formData: FormData) {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  if (!(await getAdminSession())) redirect("/admin");

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    price: formData.get("price"),
    costPrice: formData.get("costPrice"),
    imageUrl: formData.get("imageUrl"),
    isNew: formData.get("isNew") === "on",
  });
  if (!parsed.success) {
    throw new Error("راجعي بيانات المنتج ورابط الصورة.");
  }

  await createProduct(parsed.data);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?added=1");
}

export async function updateProductCostAction(formData: FormData) {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  if (!(await getAdminSession())) redirect("/admin");

  const parsed = productCostSchema.parse({
    id: formData.get("id"),
    costPrice: formData.get("costPrice"),
  });
  const updatedCount = await updateProductCost(parsed.id, parsed.costPrice);
  if (updatedCount === 0) {
    throw new Error("Product not found.");
  }
  revalidatePath("/admin");
}

export async function deleteProductAction(formData: FormData) {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  if (!(await getAdminSession())) redirect("/admin");

  const id = z.uuid().parse(formData.get("id"));
  await deleteProduct(id);
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function createExpenseAction(formData: FormData) {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  if (!(await getAdminSession())) redirect("/admin");

  const parsed = expenseSchema.parse({
    description: formData.get("description"),
    amount: formData.get("amount"),
  });
  await createShopExpense(parsed);
  revalidatePath("/admin");
}

export async function deleteExpenseAction(formData: FormData) {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  if (!(await getAdminSession())) redirect("/admin");

  const id = z.uuid().parse(formData.get("id"));
  const deletedCount = await deleteShopExpense(id);
  if (deletedCount === 0) {
    throw new Error("Expense not found.");
  }
  revalidatePath("/admin");
}

export async function updateOrderStatusAction(formData: FormData) {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  if (!(await getAdminSession())) redirect("/admin");

  const id = z.uuid().parse(formData.get("id"));
  const status = z.enum(orderStatuses).parse(formData.get("status"));
  const updatedCount = await updateShopOrderStatus(id, status);
  if (updatedCount === 0) {
    throw new Error("Order not found.");
  }
  revalidatePath("/admin");
}

export async function logoutAction() {
  if (!(await validateSameOrigin())) {
    throw new Error("Invalid request origin.");
  }
  await destroyAdminSession();
  redirect("/admin");
}
