"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import BrandLogo from "@/src/components/brand-logo";
import type { ShopProduct } from "@/src/lib/shop-data";

const categories = ["الكل", "نساء", "أطفال", "فساتين", "وصل حديثاً"];
const whatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "201121178907";

type CartLine = { product: ShopProduct; quantity: number };

function money(value: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function Storefront({ products }: { products: ShopProduct[] }) {
  const [category, setCategory] = useState("الكل");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [search, setSearch] = useState("");

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ar");
    return products.filter((product) => {
      const matchesCategory =
        category === "الكل" ||
        product.category === category ||
        (category === "وصل حديثاً" && product.isNew);
      return (
        matchesCategory &&
        (!query || product.name.toLocaleLowerCase("ar").includes(query))
      );
    });
  }, [category, products, search]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const total = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  function addToCart(product: ShopProduct) {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function changeQuantity(productId: string, delta: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function sendOrder(formData: FormData) {
    const customerName = String(formData.get("customerName") ?? "").trim();
    const customerPhone = String(formData.get("customerPhone") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    if (!customerName || !customerPhone || !address || cart.length === 0) return;

    const items = cart
      .map(
        ({ product, quantity }) =>
          `• ${product.name} × ${quantity} — ${money(product.price * quantity)}`,
      )
      .join("\n");
    const message = [
      "مرحباً، أود تأكيد طلبي من أم البراندات Brands Mom:",
      "",
      items,
      "",
      `الإجمالي: ${money(total)}`,
      `الاسم: ${customerName}`,
      `رقم الهاتف: ${customerPhone}`,
      `العنوان: ${address}`,
    ].join("\n");
    window.open(
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <main>
      <div className="announcement">
        <span>توصيل مجاني للطلبات فوق ١٥٠٠ جنيه</span>
        <span className="announcement-separator">✳</span>
        <span>اختاري إطلالة لكِ ولصغيرك</span>
      </div>

      <header className="site-header">
        <BrandLogo />
        <nav className="desktop-nav" aria-label="القائمة الرئيسية">
          <a href="#collection">تسوّقي الآن</a>
          <a href="#story">حكايتنا</a>
          <a href="#newsletter">خليكي قريبة</a>
        </nav>
        <div className="header-actions">
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="ابحثي عن منتج"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="بتدوري على إيه؟"
              value={search}
            />
          </label>
          <button
            aria-label={`افتحي السلة، ${cartCount} منتجات`}
            className="cart-button"
            onClick={() => setCartOpen(true)}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M5.5 8h13l1.2 12H4.3L5.5 8Z" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" />
            </svg>
            <span>السلة</span>
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><i /> تفاصيل صغيرة، حكايات كبيرة</span>
          <h1>
            حلوة إنتِ،
            <br />
            <em>وأحلى سوا.</em>
          </h1>
          <p>
            اختاري قطع بتحبيها، واكتشفي إطلالات لطيفة ليكي ولأصغر حد في
            حياتك.
          </p>
          <a className="primary-button" href="#collection">
            اكتشفي المجموعة <span aria-hidden="true">←</span>
          </a>
          <div className="hero-note">
            <span className="note-hearts">♡ ♡ ♡</span>
            <span>مصنوعة بحب، لكل لحظة حلوة</span>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-image hero-image-main" role="img" aria-label="إطلالة أنيقة للأم وطفلتها" />
          <div className="hero-image hero-image-detail" role="img" aria-label="ملابس أطفال بألوان ناعمة" />
          <div className="hero-sticker">
            <span>little</span>
            <span>moments</span>
            <span>♡</span>
          </div>
          <div className="hero-caption">لبس يفرّح قلبك</div>
        </div>
      </section>

      <section className="promise-strip" aria-label="مميزات التسوق">
        <div><span className="promise-icon">✿</span><span>خامات مريحة وناعمة</span></div>
        <div><span className="promise-icon">♡</span><span>اختيارات لكل الأعمار</span></div>
        <div><span className="promise-icon">↗</span><span>توصيل لباب البيت</span></div>
      </section>

      <section className="collection section-shell" id="collection">
        <div className="section-heading">
          <div>
            <span className="eyebrow">اختاري اللي شبهك</span>
            <h2>حاجات حلوة <em>مستنياكي</em></h2>
          </div>
          <p>قطع سهلة، مريحة، وبتضيف لمسة فرح ليومك.</p>
        </div>
        <div className="collection-toolbar">
          <div className="category-list" role="group" aria-label="تصنيف المنتجات">
            {categories.map((item) => (
              <button
                aria-pressed={category === item}
                className={category === item ? "category-chip active" : "category-chip"}
                key={item}
                onClick={() => setCategory(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
          <span className="product-total">{visibleProducts.length} منتجات</span>
        </div>

        {visibleProducts.length > 0 ? (
          <div className="product-grid">
            {visibleProducts.map((product, index) => (
              <article className="product-card" key={product.id}>
                <div className={`product-image image-tone-${index % 4}`}>
                  <Image
                    alt={product.name}
                    className="product-photo"
                    fill
                    priority={index < 2}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    src={product.imageUrl}
                    unoptimized
                  />
                  {product.isNew && <span className="product-tag">وصل حديثاً</span>}
                  <button
                    aria-label={`أضيفي ${product.name} للسلة`}
                    className="quick-add"
                    onClick={() => addToCart(product)}
                    type="button"
                  >
                    <span>+</span> أضيفي للسلة
                  </button>
                </div>
                <div className="product-info">
                  <div>
                    <span className="product-category">{product.category}</span>
                    <h3>{product.name}</h3>
                  </div>
                  <span className="product-price">{money(product.price)}</span>
                </div>
                <div className="product-colors">
                  <span style={{ backgroundColor: "#e7d6ca" }} />
                  <span style={{ backgroundColor: "#d9c9b9" }} />
                  <span style={{ backgroundColor: "#8a786a" }} />
                  <small>ألوان متاحة</small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-search">
            <span>♡</span>
            <p>ملقيناش حاجة بالاسم ده، جربي كلمة تانية.</p>
          </div>
        )}
      </section>

      <section className="story section-shell" id="story">
        <div className="story-image" role="img" aria-label="أم وطفلتها تختاران ملابسهما" />
        <div className="story-copy">
          <span className="eyebrow">من قلب كل أم</span>
          <h2>أجمل حاجة؟ <em>لما تبقوا سوا.</em></h2>
          <p>
            بدأنا بحلم بسيط: لبس مريح وحلو، يخلي كل واحدة فيكم تحس إنها على
            طبيعتها. اختيارات يومية ليكي وللصغيرين، بحب في كل تفصيلة.
          </p>
          <a className="text-link" href="#collection">شوفي اختياراتنا <span>←</span></a>
          <span className="story-flower" aria-hidden="true">✿</span>
        </div>
      </section>

      <section className="newsletter" id="newsletter">
        <span className="newsletter-flower" aria-hidden="true">✿</span>
        <span className="eyebrow">رسالة صغيرة مننا ليكي</span>
        <h2>الحاجات الحلوة <em>تبدأ من هنا.</em></h2>
        <p>تابعينا عشان توصلك أحدث القطع والحكايات.</p>
        <a
          className="newsletter-button"
          href={`https://wa.me/${whatsappNumber}`}
          rel="noreferrer"
          target="_blank"
        >
          كلمينا على واتساب <span aria-hidden="true">↗</span>
        </a>
      </section>

      <footer className="site-footer">
        <BrandLogo footer />
        <p>اختيارات بتحبيها، ليكي وللصغيرين.</p>
        <div className="footer-links">
          <a href="#collection">تسوّقي</a>
          <Link href="/admin">دخول الإدارة</Link>
          <a href={`https://wa.me/${whatsappNumber}`} rel="noreferrer" target="_blank">تواصلي معانا</a>
        </div>
        <small>© 2026 أم البراندات Brands Mom. كل الحقوق محفوظة.</small>
      </footer>

      {cartOpen && (
        <div className="cart-overlay" onClick={() => setCartOpen(false)}>
          <aside
            aria-label="سلة التسوق"
            aria-modal="true"
            className="cart-drawer"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="cart-heading">
              <div><span className="eyebrow">اختياراتك الحلوة</span><h2>سلة التسوق <span>({cartCount})</span></h2></div>
              <button aria-label="إغلاق السلة" className="close-cart" onClick={() => setCartOpen(false)} type="button">×</button>
            </div>
            {cart.length === 0 ? (
              <div className="cart-empty">
                <span>♡</span>
                <p>لسه السلة مستنياكي، اختاري حاجة حلوة.</p>
                <button className="primary-button" onClick={() => setCartOpen(false)} type="button">كمّلي تسوق</button>
              </div>
            ) : (
              <>
                <div className="cart-lines">
                  {cart.map(({ product, quantity }) => (
                    <div className="cart-line" key={product.id}>
                      <div className="cart-thumb">
                        <Image alt="" fill sizes="76px" src={product.imageUrl} unoptimized />
                      </div>
                      <div className="cart-line-info">
                        <span className="product-category">{product.category}</span>
                        <strong>{product.name}</strong>
                        <span>{money(product.price)}</span>
                        <div className="quantity-control">
                          <button aria-label="تقليل الكمية" onClick={() => changeQuantity(product.id, -1)} type="button">−</button>
                          <span>{quantity}</span>
                          <button aria-label="زيادة الكمية" onClick={() => changeQuantity(product.id, 1)} type="button">+</button>
                        </div>
                      </div>
                      <button aria-label={`حذف ${product.name}`} className="remove-item" onClick={() => changeQuantity(product.id, -quantity)} type="button">×</button>
                    </div>
                  ))}
                </div>
                <form action={sendOrder} className="checkout-form">
                  <div className="cart-total"><span>الإجمالي</span><strong>{money(total)}</strong></div>
                  <label>الاسم<input autoComplete="name" name="customerName" placeholder="اسمك" required /></label>
                  <label>رقم الموبايل<input autoComplete="tel" inputMode="tel" name="customerPhone" placeholder="01XXXXXXXXX" required /></label>
                  <label>عنوان التوصيل<textarea autoComplete="street-address" name="address" placeholder="المحافظة، المنطقة، الشارع" required rows={2} /></label>
                  <button className="whatsapp-checkout" type="submit">
                    أكّدي طلبك على واتساب <span aria-hidden="true">↗</span>
                  </button>
                  <small>هنفتح واتساب برسالة فيها تفاصيل طلبك عشان نأكدها معاكي.</small>
                </form>
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
