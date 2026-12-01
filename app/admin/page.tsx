import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  createExpenseAction,
  createProductAction,
  deleteExpenseAction,
  deleteProductAction,
  logoutAction,
  updateProductCostAction,
  updateOrderStatusAction,
} from "./actions";
import LoginForm from "./login-form";
import BrandLogo from "@/src/components/brand-logo";
import {
  getAdminSession,
  getMissingAdminSettings,
  isAdminConfigured,
} from "@/src/lib/admin-auth";
import {
  getDashboardAccounting,
  getDashboardOrders,
  getAdminDashboardProducts,
  orderStatuses,
  type AdminShopProduct,
  type DashboardAccounting,
  type OrderStatus,
  type ShopOrder,
} from "@/src/lib/shop-data";

type AdminPageProps = {
  searchParams: Promise<{ added?: string }>;
};

function price(value: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(value);
}

function SetupNotice({ missingSettings }: { missingSettings: string[] }) {
  return (
    <div className="admin-setup-notice" role="status">
      <span>✿</span>
      <h2>لوحة الإدارة لسه محتاجة إعداد</h2>
      <p>
        الإعدادات الناقصة في ملف <code>.env.local</code>:
      </p>
      <ul>
        {missingSettings.map((setting) => (
          <li key={setting}><code>{setting}</code></li>
        ))}
      </ul>
      <p>بعد إضافتها، أعيدي تشغيل سيرفر الموقع وافتحي صفحة الإدارة مرة أخرى.</p>
      <Link href="/">ارجعي للمتجر</Link>
    </div>
  );
}

function ProductRow({ product }: { product: AdminShopProduct }) {
  return (
    <div className="admin-product-row">
      <div className="admin-product-image">
        <Image alt="" fill sizes="64px" src={product.imageUrl} unoptimized />
      </div>
      <div className="admin-product-name">
        <strong>{product.name}</strong>
        <span>{product.category}{product.isNew ? " · جديد" : ""}</span>
        <span>
          سعر البيع: {price(product.price)}
          {product.costPrice !== null
            ? ` · التكلفة: ${price(product.costPrice)}`
            : " · التكلفة غير مسجلة"}
        </span>
      </div>
      <form action={updateProductCostAction} className="product-cost-form">
        <input name="id" type="hidden" value={product.id} />
        <label>
          <span className="sr-only">تكلفة شراء {product.name}</span>
          <input
            defaultValue={product.costPrice ?? ""}
            min="0"
            name="costPrice"
            placeholder="التكلفة"
            required
            step="0.01"
            type="number"
          />
        </label>
        <button type="submit">حفظ التكلفة</button>
      </form>
      <form action={deleteProductAction}>
        <input name="id" type="hidden" value={product.id} />
        <button aria-label={`حذف ${product.name}`} className="delete-product" type="submit">
          حذف
        </button>
      </form>
    </div>
  );
}

function AccountingSummary({ accounting }: { accounting: DashboardAccounting }) {
  const cards = [
    { label: "مبيعات مؤكدة", value: price(accounting.revenue) },
    { label: "طلبات مؤكدة", value: accounting.confirmedOrders.toLocaleString("ar-EG") },
    { label: "طلبات بانتظار التأكيد", value: accounting.pendingOrders.toLocaleString("ar-EG") },
    { label: "تكلفة المنتجات", value: price(accounting.productCost) },
    { label: "المصروفات المسجلة", value: price(accounting.expenseTotal) },
    { label: "الربح التقديري", value: price(accounting.profit), highlight: true },
    { label: "متوسط الطلب المؤكد", value: price(accounting.averageOrder) },
    { label: "القطع المباعة", value: accounting.unitsSold.toLocaleString("ar-EG") },
  ];

  return (
    <section aria-label="ملخص الحسابات" className="accounting-section">
      <div className="accounting-heading">
        <div>
          <span className="eyebrow">حسابات المتجر</span>
          <h2>ملخص المبيعات والربح</h2>
        </div>
        <span>من بداية استخدام النظام</span>
      </div>
      <div className="accounting-grid">
        {cards.map((card) => (
          <article
            className={`accounting-card${card.highlight ? " accounting-profit" : ""}`}
            key={card.label}
          >
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </article>
        ))}
      </div>
      {accounting.uncostedQuantity > 0 && (
        <p className="accounting-warning" role="status">
          الربح تقديري وغير مكتمل: سجّلي تكلفة المنتجات القديمة، وهناك{" "}
          {accounting.uncostedQuantity.toLocaleString("ar-EG")} قطعة مباعة بدون تكلفة مسجلة.
        </p>
      )}
      <p className="accounting-note">
        الحساب يستبعد الطلبات الملغاة والطلبات التي لم يتم تأكيدها، ويخصم تكلفة الشراء
        المسجلة والمصروفات المضافة يدويًا. لا يشمل مصروفات غير مسجلة.
      </p>
    </section>
  );
}

function ExpensesPanel({ accounting }: { accounting: DashboardAccounting }) {
  return (
    <section className="admin-panel expenses-panel">
      <div className="inventory-heading">
        <div>
          <span className="eyebrow">مصروفات المتجر</span>
          <h2>المصروفات <span>({price(accounting.expenseTotal)})</span></h2>
        </div>
      </div>
      <form action={createExpenseAction} className="expense-form">
        <label>
          وصف المصروف
          <input maxLength={100} name="description" placeholder="مثال: شحن أو تغليف" required />
        </label>
        <label>
          المبلغ بالجنيه
          <input min="0.01" name="amount" placeholder="250" required step="0.01" type="number" />
        </label>
        <button className="admin-submit" type="submit">إضافة المصروف</button>
      </form>
      {accounting.expenses.length > 0 ? (
        <ul className="expense-list">
          {accounting.expenses.map((expense) => (
            <li key={expense.id}>
              <div>
                <strong>{expense.description}</strong>
                <time dateTime={expense.createdAt.toISOString()}>
                  {new Intl.DateTimeFormat("ar-EG", {
                    dateStyle: "medium",
                    timeZone: "Africa/Cairo",
                  }).format(expense.createdAt)}
                </time>
              </div>
              <strong>{price(expense.amount)}</strong>
              <form action={deleteExpenseAction}>
                <input name="id" type="hidden" value={expense.id} />
                <button aria-label={`حذف مصروف ${expense.description}`} type="submit">حذف</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <div className="admin-empty">مافيش مصروفات مسجلة لسه.</div>
      )}
    </section>
  );
}

const orderStatusLabels: Record<OrderStatus, string> = {
  awaiting_confirmation: "بانتظار تأكيد واتساب",
  confirmed: "تم التأكيد",
  preparing: "قيد التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغي",
};

function OrderCard({ order }: { order: ShopOrder }) {
  const orderCode = order.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  const createdAt = new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(order.createdAt);

  return (
    <article className="order-card">
      <div className="order-card-heading">
        <div>
          <strong>طلب #{orderCode}</strong>
          <time dateTime={order.createdAt.toISOString()}>{createdAt}</time>
        </div>
        <span className={`order-status status-${order.status}`}>
          {orderStatusLabels[order.status]}
        </span>
      </div>
      <div className="order-customer">
        <strong>{order.customerName}</strong>
        <a
          href={`https://wa.me/${order.customerPhone.replace(/\D/g, "")}`}
          rel="noreferrer"
          target="_blank"
        >
          {order.customerPhone} · مراسلة واتساب ↗
        </a>
        <span>{order.address}</span>
      </div>
      <ul className="order-items">
        {order.items.map((item) => (
          <li key={item.productId}>
            <span>{item.name} × {item.quantity}</span>
            <span>{price(item.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="order-card-footer">
        <strong>الإجمالي: {price(order.total)}</strong>
        <form action={updateOrderStatusAction} className="order-status-form">
          <input name="id" type="hidden" value={order.id} />
          <label>
            <span className="sr-only">حالة الطلب #{orderCode}</span>
            <select defaultValue={order.status} name="status">
              {orderStatuses.map((status) => (
                <option key={status} value={status}>
                  {orderStatusLabels[status]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">حفظ الحالة</button>
        </form>
      </div>
    </article>
  );
}

export default function AdminPage({ searchParams }: AdminPageProps) {
  return (
    <main className="admin-shell">
      <AdminHeader />
      <Suspense fallback={<div className="dashboard-loading">لحظة واحدة...</div>}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AdminContent({ searchParams }: AdminPageProps) {
  const session = await getAdminSession();
  const configured = isAdminConfigured();

  if (!configured) {
    return <SetupNotice missingSettings={getMissingAdminSettings()} />;
  }

  if (!session) {
    return <LoginForm />;
  }

  const [products, orders, accounting, params] = await Promise.all([
    getAdminDashboardProducts(),
    getDashboardOrders(),
    getDashboardAccounting(),
    searchParams,
  ]);
  return (
      <section className="dashboard">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">أهلاً بيكي في مكانك</span>
            <h1>لوحة <em>الإدارة</em></h1>
            <p>ضيفي منتجات جديدة، تابعي الطلبات، وحدّثي حالتها.</p>
            <p className="admin-session-email">{session.email}</p>
          </div>
          <form action={logoutAction}>
            <button className="logout-button" type="submit">تسجيل الخروج</button>
          </form>
        </div>

        {params.added === "1" && (
          <p className="success-message" role="status">اتضاف المنتج بنجاح ♡</p>
        )}

        <AccountingSummary accounting={accounting} />

        <div className="dashboard-columns">
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <span className="eyebrow">منتج جديد</span>
              <span className="panel-flower">✿</span>
            </div>
            <h2>ضيفي حاجة حلوة</h2>
            <form action={createProductAction} className="product-form">
              <label>
                اسم المنتج
                <input autoComplete="off" maxLength={100} name="name" placeholder="مثال: فستان يومك الحلو" required />
              </label>
              <div className="admin-form-row">
                <label>
                  القسم
                  <select defaultValue="نساء" name="category">
                    <option value="نساء">نساء</option>
                    <option value="أطفال">أطفال</option>
                    <option value="فساتين">فساتين</option>
                  </select>
                </label>
                <label>
                  السعر بالجنيه
                  <input min="1" name="price" placeholder="850" required step="1" type="number" />
                </label>
              </div>
              <label>
                تكلفة الشراء بالجنيه
                <input min="0" name="costPrice" placeholder="500" required step="0.01" type="number" />
              </label>
              <label>
                رابط صورة المنتج
                <input
                  autoComplete="url"
                  maxLength={2048}
                  name="imageUrl"
                  placeholder="https://..."
                  required
                  type="url"
                />
              </label>
              <label className="checkbox-label">
                <input name="isNew" type="checkbox" />
                علّمي المنتج كـ &quot;وصل حديثاً&quot;
              </label>
              <button className="admin-submit" type="submit">
                إضافة المنتج <span aria-hidden="true">←</span>
              </button>
            </form>
          </section>

          <section className="admin-panel inventory-panel">
            <div className="inventory-heading">
              <div><span className="eyebrow">مجموعتك</span><h2>المنتجات <span>({products.length})</span></h2></div>
              <span className="inventory-mark">♡</span>
            </div>
            {products.length ? (
              <div className="admin-product-list">
                {products.map((product) => <ProductRow key={product.id} product={product} />)}
              </div>
            ) : (
              <div className="admin-empty">لسه مفيش منتجات. ابدئي بإضافة أول منتج ✿</div>
            )}
          </section>
        </div>
        <ExpensesPanel accounting={accounting} />
        <section className="admin-panel orders-panel">
          <div className="inventory-heading">
            <div>
              <span className="eyebrow">طلبات العملاء</span>
              <h2>الطلبات <span>({orders.length})</span></h2>
            </div>
            <span className="inventory-mark">♡</span>
          </div>
          {orders.length ? (
            <div className="orders-list">
              {orders.map((order) => <OrderCard key={order.id} order={order} />)}
            </div>
          ) : (
            <div className="admin-empty">
              لسه مفيش طلبات. الطلبات الجديدة هتظهر هنا بعد إرسالها من المتجر.
            </div>
          )}
        </section>
        <p className="dashboard-security-note">
          الطلبات بتتحفظ هنا قبل فتح واتساب. الحسابات تقديرية حسب التكاليف والمصروفات اللي بتسجليها.
        </p>
      </section>
  );
}

function AdminHeader({ email }: { email?: string }) {
  return (
    <header className="admin-header">
      <BrandLogo />
      <div className="admin-header-right">
        {email && <span className="admin-email">{email}</span>}
        <Link className="back-to-store" href="/">العودة للمتجر <span>↗</span></Link>
      </div>
    </header>
  );
}
