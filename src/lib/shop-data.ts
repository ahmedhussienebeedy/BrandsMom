import "server-only";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

export type ShopProduct = {
  id: string;
  name: string;
  category: "نساء" | "أطفال" | "فساتين";
  price: number;
  imageUrl: string;
  isNew: boolean;
};

export type AdminShopProduct = ShopProduct & {
  costPrice: number | null;
};

export const orderStatuses = [
  "awaiting_confirmation",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export type ShopOrderItem = {
  productId: string;
  name: string;
  category: ShopProduct["category"];
  quantity: number;
  unitPrice: number;
  unitCost: number | null;
  lineTotal: number;
};

export type ShopOrder = {
  id: string;
  customerName: string;
  customerPhone: string;
  address: string;
  total: number;
  status: OrderStatus;
  items: ShopOrderItem[];
  createdAt: Date;
};

export type ShopExpense = {
  id: string;
  description: string;
  amount: number;
  createdAt: Date;
};

export type DashboardAccounting = {
  confirmedOrders: number;
  pendingOrders: number;
  revenue: number;
  productCost: number;
  uncostedQuantity: number;
  expenseTotal: number;
  profit: number;
  averageOrder: number;
  unitsSold: number;
  expenses: ShopExpense[];
};

export const demoProducts: ShopProduct[] = [
  {
    id: "demo-1",
    name: "فستان يومك الحلو",
    category: "فساتين",
    price: 890,
    imageUrl:
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=82",
    isNew: true,
  },
  {
    id: "demo-2",
    name: "طقم نونو المشاوير",
    category: "أطفال",
    price: 650,
    imageUrl:
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=82",
    isNew: false,
  },
  {
    id: "demo-3",
    name: "بلوزة صباحك رايق",
    category: "نساء",
    price: 720,
    imageUrl:
      "https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=900&q=82",
    isNew: true,
  },
  {
    id: "demo-4",
    name: "فستان صغيرتي",
    category: "أطفال",
    price: 580,
    imageUrl:
      "https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=900&q=82",
    isNew: false,
  },
  {
    id: "demo-5",
    name: "قميص على مزاجك",
    category: "نساء",
    price: 780,
    imageUrl:
      "https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=82",
    isNew: false,
  },
  {
    id: "demo-6",
    name: "طقم أول الحكاية",
    category: "أطفال",
    price: 690,
    imageUrl:
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=900&q=82",
    isNew: true,
  },
];

type DatabaseProduct = {
  id: string;
  name: string;
  category: ShopProduct["category"];
  price: string;
  cost_price: string | null;
  image_url: string;
  is_new: boolean;
};

let pool: Pool | undefined;

export function getShopPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for shop administration.");
  }

  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl:
        process.env.NODE_ENV === "production"
          ? { rejectUnauthorized: true }
          : undefined,
    });
    pool.on("error", (err) => console.error("pg pool error:", err));
  }
  return pool;
}

export async function getProducts(): Promise<ShopProduct[]> {
  if (!process.env.DATABASE_URL) return demoProducts;

  const result = await getShopPool().query<DatabaseProduct>(
    `SELECT id, name, category, price::text, image_url, is_new
     FROM shop_products
     WHERE is_active = TRUE
     ORDER BY created_at DESC`,
  );
  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    imageUrl: row.image_url,
    isNew: row.is_new,
  }));
}

export async function createProduct(product: Omit<AdminShopProduct, "id">) {
  const result = await getShopPool().query(
    `INSERT INTO shop_products
       (id, name, category, price, cost_price, image_url, is_new)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      randomUUID(),
      product.name,
      product.category,
      product.price,
      product.costPrice,
      product.imageUrl,
      product.isNew,
    ],
  );
  return result;
}

export async function deleteProduct(id: string) {
  const result = await getShopPool().query(
    "UPDATE shop_products SET is_active = FALSE WHERE id = $1",
    [id],
  );
  return result.rowCount ?? 0;
}

export async function getAdminDashboardProducts(): Promise<AdminShopProduct[]> {
  const result = await getShopPool().query<DatabaseProduct>(
    `SELECT id, name, category, price::text, cost_price::text, image_url, is_new
     FROM shop_products
     WHERE is_active = TRUE
     ORDER BY created_at DESC`,
  );
  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    costPrice: row.cost_price === null ? null : Number(row.cost_price),
    imageUrl: row.image_url,
    isNew: row.is_new,
  }));
}

export async function updateProductCost(id: string, costPrice: number) {
  const result = await getShopPool().query(
    `UPDATE shop_products
     SET cost_price = $2
     WHERE id = $1 AND is_active = TRUE`,
    [id, costPrice],
  );
  return result.rowCount ?? 0;
}

export async function createShopOrder(input: {
  customerName: string;
  customerPhone: string;
  address: string;
  items: Array<{ productId: string; quantity: number }>;
}) {
  const client = await getShopPool().connect();

  try {
    await client.query("BEGIN");
    const productIds = input.items.map((item) => item.productId);
    const result = await client.query<DatabaseProduct>(
      `SELECT id, name, category, price::text, cost_price::text, image_url, is_new
       FROM shop_products
       WHERE id = ANY($1::uuid[]) AND is_active = TRUE
       FOR SHARE`,
      [productIds],
    );

    if (result.rows.length !== productIds.length) {
      throw new Error("SHOP_ORDER_PRODUCT_UNAVAILABLE");
    }

    const products = new Map(result.rows.map((product) => [product.id, product]));
    const items: ShopOrderItem[] = input.items.map((item) => {
      const product = products.get(item.productId);
      if (!product) throw new Error("SHOP_ORDER_PRODUCT_UNAVAILABLE");

      const unitPrice = Number(product.price);
      return {
        productId: product.id,
        name: product.name,
        category: product.category,
        quantity: item.quantity,
        unitPrice,
        unitCost:
          product.cost_price === null ? null : Number(product.cost_price),
        lineTotal: unitPrice * item.quantity,
      };
    });
    const total = items.reduce((sum, item) => sum + item.lineTotal, 0);

    const orderResult = await client.query<{ id: string }>(
      `INSERT INTO shop_orders
         (customer_name, customer_phone, address, total, status, items)
       VALUES ($1, $2, $3, $4, 'awaiting_confirmation', $5::jsonb)
       RETURNING id`,
      [
        input.customerName,
        input.customerPhone,
        input.address,
        total,
        JSON.stringify(items),
      ],
    );

    await client.query("COMMIT");
    return { id: orderResult.rows[0].id, total, items };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getDashboardOrders(): Promise<ShopOrder[]> {
  const result = await getShopPool().query<{
    id: string;
    customer_name: string;
    customer_phone: string;
    address: string;
    total: string;
    status: OrderStatus;
    items: ShopOrderItem[];
    created_at: Date;
  }>(
    `SELECT id, customer_name, customer_phone, address, total::text,
            status, items, created_at
     FROM shop_orders
     ORDER BY created_at DESC
     LIMIT 100`,
  );

  return result.rows.map((row) => ({
    id: row.id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    address: row.address,
    total: Number(row.total),
    status: row.status,
    items: row.items.map((item) => ({
      ...item,
      unitCost: typeof item.unitCost === "number" ? item.unitCost : null,
    })),
    createdAt: row.created_at,
  }));
}

export async function getDashboardAccounting(): Promise<DashboardAccounting> {
  const pool = getShopPool();
  const [summaryResult, expenseTotalResult, expensesResult] = await Promise.all([
    pool.query<{
      confirmed_orders: string;
      pending_orders: string;
      revenue: string;
      product_cost: string;
      uncosted_quantity: string;
      units_sold: string;
    }>(
      `WITH completed AS (
         SELECT *
         FROM shop_orders
         WHERE status IN ('confirmed', 'preparing', 'shipped', 'delivered')
       )
       SELECT
         (SELECT COUNT(*) FROM completed)::text AS confirmed_orders,
         (SELECT COUNT(*) FROM shop_orders
          WHERE status = 'awaiting_confirmation')::text AS pending_orders,
         COALESCE((SELECT SUM(total) FROM completed), 0)::text AS revenue,
         COALESCE((
           SELECT SUM(
             CASE WHEN jsonb_typeof(item -> 'unitCost') = 'number'
               THEN (item ->> 'unitCost')::numeric * (item ->> 'quantity')::numeric
               ELSE 0
             END
           )
           FROM completed order_row,
             LATERAL jsonb_array_elements(order_row.items) AS item
         ), 0)::text AS product_cost,
         COALESCE((
           SELECT SUM((item ->> 'quantity')::integer)
           FROM completed order_row,
             LATERAL jsonb_array_elements(order_row.items) AS item
           WHERE jsonb_typeof(item -> 'unitCost') IS DISTINCT FROM 'number'
         ), 0)::text AS uncosted_quantity,
         COALESCE((
           SELECT SUM((item ->> 'quantity')::integer)
           FROM completed order_row,
             LATERAL jsonb_array_elements(order_row.items) AS item
         ), 0)::text AS units_sold`,
    ),
    pool.query<{ total: string }>(
      "SELECT COALESCE(SUM(amount), 0)::text AS total FROM shop_expenses",
    ),
    pool.query<{
      id: string;
      description: string;
      amount: string;
      created_at: Date;
    }>(
      `SELECT id, description, amount::text, created_at
       FROM shop_expenses
       ORDER BY created_at DESC
       LIMIT 50`,
    ),
  ]);
  const row = summaryResult.rows[0];
  const revenue = Number(row.revenue);
  const productCost = Number(row.product_cost);
  const expenseTotal = Number(expenseTotalResult.rows[0].total);
  const confirmedOrders = Number(row.confirmed_orders);

  return {
    confirmedOrders,
    pendingOrders: Number(row.pending_orders),
    revenue,
    productCost,
    uncostedQuantity: Number(row.uncosted_quantity),
    expenseTotal,
    profit: revenue - productCost - expenseTotal,
    averageOrder: confirmedOrders ? revenue / confirmedOrders : 0,
    unitsSold: Number(row.units_sold),
    expenses: expensesResult.rows.map((expense) => ({
      id: expense.id,
      description: expense.description,
      amount: Number(expense.amount),
      createdAt: expense.created_at,
    })),
  };
}

export async function createShopExpense(input: {
  description: string;
  amount: number;
}) {
  await getShopPool().query(
    `INSERT INTO shop_expenses (description, amount)
     VALUES ($1, $2)`,
    [input.description, input.amount],
  );
}

export async function deleteShopExpense(id: string) {
  const result = await getShopPool().query(
    "DELETE FROM shop_expenses WHERE id = $1",
    [id],
  );
  return result.rowCount ?? 0;
}

export async function updateShopOrderStatus(
  id: string,
  status: OrderStatus,
) {
  const result = await getShopPool().query(
    `UPDATE shop_orders
     SET status = $2, updated_at = NOW()
     WHERE id = $1`,
    [id, status],
  );
  return result.rowCount ?? 0;
}