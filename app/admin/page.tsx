import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { createProductAction, deleteProductAction, logoutAction } from "./actions";
import LoginForm from "./login-form";
import BrandLogo from "@/src/components/brand-logo";
import { getAdminSession, isAdminConfigured } from "@/src/lib/admin-auth";
import {
  getAdminDashboardProducts,
  type ShopProduct,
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

function SetupNotice() {
  return (
    <div className="admin-setup-notice" role="status">
      <span>✿</span>
      <h2>لوحة الإدارة لسه محتاجة إعداد</h2>
      <p>
        أضيفي إعدادات PostgreSQL وبيانات حساب المالك ومفتاح الجلسة في ملف
        <code> .env.local </code>
        ثم شغّلي ملف
        <code> src/prisma/shop-schema.sql </code>
        على قاعدة البيانات.
      </p>
      <Link href="/">ارجعي للمتجر</Link>
    </div>
  );
}

function ProductRow({ product }: { product: ShopProduct }) {
  return (
    <div className="admin-product-row">
      <div className="admin-product-image">
        <Image alt="" fill sizes="64px" src={product.imageUrl} unoptimized />
      </div>
      <div className="admin-product-name">
        <strong>{product.name}</strong>
        <span>{product.category}{product.isNew ? " · جديد" : ""}</span>
      </div>
      <strong className="admin-product-price">{price(product.price)}</strong>
      <form action={deleteProductAction}>
        <input name="id" type="hidden" value={product.id} />
        <button aria-label={`حذف ${product.name}`} className="delete-product" type="submit">
          حذف
        </button>
      </form>
    </div>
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
    return <SetupNotice />;
  }

  if (!session) {
    return <LoginForm />;
  }

  const [products, params] = await Promise.all([
    getAdminDashboardProducts(),
    searchParams,
  ]);
  return (
      <section className="dashboard">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">أهلاً بيكي في مكانك</span>
            <h1>لوحة <em>الإدارة</em></h1>
            <p>ضيفي منتجات جديدة أو رتّبي الموجود في متجرك.</p>
            <p className="admin-session-email">{session.email}</p>
          </div>
          <form action={logoutAction}>
            <button className="logout-button" type="submit">تسجيل الخروج</button>
          </form>
        </div>

        {params.added === "1" && (
          <p className="success-message" role="status">اتضاف المنتج بنجاح ♡</p>
        )}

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
        <p className="dashboard-security-note">
          دخول الإدارة محمي بجلسة آمنة، وبيانات الدخول لا تُرسل للمتصفح.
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
