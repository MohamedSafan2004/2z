import Link from "next/link"
import type { Metadata } from "next"
import { db } from "@/lib/db"
import ActiveOfferBanner from "@/components/ActiveOfferBanner"
import { getCoverImage } from "@/lib/product-images"
import { getSaleInfo } from "@/lib/sale"

export const metadata: Metadata = {
  title: "Shop All",
  description:
    "Shop 2Z Store's oversized T-Shirts in Black, White, Grey & Beige. Minimal Egyptian streetwear, sizes M/L/XL.",
  alternates: { canonical: "https://www.2zstore.com/products" },
  openGraph: {
    title: "Shop All | 2Z Store",
    description:
      "Shop 2Z Store's oversized T-Shirts in Black, White, Grey & Beige. Minimal Egyptian streetwear, sizes M/L/XL.",
    url: "https://www.2zstore.com/products",
  },
}

// صورة الـ Main بس لكل لون — دي اللي بتظهر في صفحة قائمة المنتجات
const colorImages: Record<string, string> = {
  BLACK: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black.jpg",
  WHITE: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white.jpg",
  GREY:  "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey.jpg",
  BEIGE: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige.jpg",
}

// ألوان دواير الألوان على الكارت (للمنتج اللي ليه أكتر من لون) — نفس شكل الهوم
const SWATCH_HEX: Record<string, string> = {
  BLACK: "#1a1a1a",
  WHITE: "#f0ede6",
  GREY: "#8a8a85",
  BEIGE: "#d8c8a8",
  OLIVE: "#55583a",
}

// بيتخزن لمدة 3600 ثانية (ساعة) بدل force-dynamic — نفس السبب اللي في Home page. وبيتحدث فورًا لما الستوك أو المنتج يتغيّر (lib/revalidate.ts). الصفحة دي من
// الأكتر زيارة في الموقع (كل من بيفتح Products) وكانت بتعمل findMany كامل
// في *كل* زيارة بدون أي كاشينج.
export const revalidate = 3600

// بتضيف تحويلات Cloudinary (ضغط تلقائي + WebP + تصغير المقاس) من غير ما تلمس الصورة الأصلية
function optimizeCloudinaryUrl(url: string, width: number): string {
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`)
}
async function getProducts() {
  const products = await db.product.findMany({
    where: { isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      variants: {
        select: { id: true, color: true, colorLabel: true, size: true, stockQuantity: true },
      },
      images: {
        select: { color: true, url: true },
        orderBy: { position: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 21,
  })

  const mapped = products.map((p) => ({
    ...p,
    price: Number(p.price),
    originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
  }))

  // كولكشن الشتا (سويتشيرت / سويت بانتس) الأول، وبعده الصيفي — الترتيب جوه كل مجموعة زي ما هو (الأحدث الأول)
  const isWinter = (slug?: string) => slug === "sweatshirts" || slug === "sweatpants"
  return [
    ...mapped.filter((p) => isWinter(p.category?.slug)),
    ...mapped.filter((p) => !isWinter(p.category?.slug)),
  ]
}

export default async function ProductsPage() {
  const products = await getProducts()

  return (
    <div style={{ background: "#080808", color: "#f0ede6", minHeight: "100vh", fontFamily: "Space Mono, monospace" }}>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .p-card { animation: fadeUp 0.5s ease both; text-decoration: none; display: block; }
        .p-img  { transition: transform 0.7s ease, opacity 0.5s ease; }
        .p-card:hover .p-img { transform: scale(1.04); opacity: 1 !important; }
        .p-card:hover .p-name { color: rgba(240,237,230,0.7) !important; }

        /* ── Sold out badge on product cards ── */
        .card-soldout-badge {
          position: absolute;
          top: 10px;
          right: 10px;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          font-family: 'Space Mono', monospace;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.75);
          background: rgba(8,8,8,0.75);
          backdrop-filter: blur(6px);
          border: 1px solid rgba(240,237,230,0.2);
          padding: 4px 8px;
        }
        .p-card.soldout .p-img { filter: grayscale(60%); }

        /* ── Sale badge (نسبة الخصم) على كارت المنتج المخفض ── */
        .card-sale-badge {
          position: absolute;
          top: 10px;
          left: 10px;
          z-index: 2;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: #080808;
          background: #c8f04f;
          padding: 5px 8px;
        }
        .p-price s { color: rgba(240,237,230,0.45); margin-right: 8px; }

        .p-name  { font-size: 15px; }
        .p-cat   { font-size: 7px; white-space: nowrap; }
        .p-price { font-size: 13px; white-space: nowrap; }
        .p-meta-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
        .p-tags { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
        .p-swatches { display: inline-flex; align-items: center; gap: 7px; }
        .p-swatch { width: 14px; height: 14px; border-radius: 50%; display: inline-block; flex-shrink: 0; border: 1px solid rgba(240,237,230,0.5); }
        @media (min-width: 640px) { .p-swatch { width: 18px; height: 18px; } }

        @media (min-width: 480px) {
          .p-name  { font-size: 17px; }
          .p-price { font-size: 14px; }
        }

        @media (min-width: 640px) {
          .p-grid { grid-template-columns: repeat(3, 1fr) !important; gap: 20px !important; }
          .p-name  { font-size: 19px; }
          .p-cat   { font-size: 8px; }
          .p-price { font-size: 15px; }
        }
        @media (min-width: 1024px) { .p-grid { grid-template-columns: repeat(4, 1fr) !important; } }

        /* ── Promo banner — compact, tag-style tiers ── */
        .promo-banner {
          border: 1px solid rgba(200,240,79,0.22);
          background: rgba(200,240,79,0.04);
          margin-bottom: 32px;
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .promo-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .promo-row-tier {
          font-family: 'Space Mono', monospace;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.05em;
          color: #080808;
          background: #c8f04f;
          padding: 3px 7px;
          flex-shrink: 0;
          min-width: 52px;
          text-align: center;
        }
        .promo-row-divider {
          width: 1px;
          height: 14px;
          background: rgba(240,237,230,0.15);
          flex-shrink: 0;
        }
        .promo-row-title {
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.03em;
          color: #f0ede6;
          white-space: nowrap;
        }
        .promo-row-sub {
          font-family: 'Space Mono', monospace;
          font-size: 8px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.35);
          padding-top: 6px;
          border-top: 1px solid rgba(240,237,230,0.06);
        }
        @media (max-width: 420px) {
          .promo-row-title { font-size: 10px; white-space: normal; }
        }

        /* ── Shipping info banner ── */
        .shipping-info-banner {
          border: 1px solid rgba(240,237,230,0.1);
          background: rgba(240,237,230,0.02);
          margin-bottom: 32px;
          padding: 14px 16px;
        }
        .shipping-info-row {
          display: flex;
          align-items: center;
          gap: 10px;
          color: rgba(240,237,230,0.55);
        }
        .shipping-info-row svg { flex-shrink: 0; opacity: 0.7; }
        .shipping-info-text {
          font-family: 'Space Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.02em;
          line-height: 1.5;
        }
        .shipping-info-text strong { color: #f0ede6; font-weight: 700; }
      `}</style>

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 20px 80px" }}>

        <div style={{ marginBottom: "56px", borderBottom: "1px solid rgba(240,237,230,0.06)", paddingBottom: "40px" }}>
          <p style={{
            fontSize: "9px", letterSpacing: "0.35em", textTransform: "uppercase",
            color: "rgba(240,237,230,0.3)", marginBottom: "14px",
          }}>
            Collection 
          </p>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
            <h1 style={{
              fontFamily: "Cormorant Garamond, serif",
              fontSize: "clamp(36px, 6vw, 64px)",
              fontWeight: 300, lineHeight: 1,
              color: "#f0ede6", margin: 0,
            }}>
              Our<br />
              <em style={{ color: "rgba(240,237,230,0.35)", fontStyle: "italic" }}>Collection</em>
            </h1>
          </div>
        </div>

        <div className="shipping-info-banner">
          <div className="shipping-info-row">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="1" y="6" width="14" height="11"/><path d="M15 9h4l3 3v5h-7z"/><circle cx="6" cy="19" r="2"/><circle cx="17.5" cy="19" r="2"/>
            </svg>
            <span className="shipping-info-text">Estimated delivery: <strong> 2-5 business days</strong></span>
          </div>
        </div>

        <ActiveOfferBanner />

        <p style={{
          fontSize: "9px", letterSpacing: "0.25em", textTransform: "uppercase",
          color: "rgb(240, 237, 230)", marginBottom: "24px",
        }}>
          Our Products
        </p>

        <div
          className="p-grid"
          style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px" }}
        >
          {products.map((p, i) => {
            const color = p.variants?.[0]?.color || "BLACK"
            const isSoldOut = p.variants?.length > 0 && p.variants.every((v) => v.stockQuantity === 0)
            const sale = getSaleInfo(p)
            const colorList = Array.from(new Set(p.variants.map((v) => v.color))).map((c) => ({
              color: c,
              label: p.variants.find((v) => v.color === c)?.colorLabel?.trim() || c.charAt(0) + c.slice(1).toLowerCase(),
            }))
            return (
            <Link
              href={`/products/${p.id}`}
              key={p.id}
              className={`p-card ${isSoldOut ? "soldout" : ""}`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {/* الصورة نفسها بس — مفيش أي نص أو overlay فوقها، النضافة دي هي
                  اللي بتخلي الكارت يحس متجر حقيقي مش UI مزحوم */}
              <div style={{ aspectRatio: "3/4", overflow: "hidden", background: "#111", position: "relative" }}>
                {sale && <span className="card-sale-badge">-{sale.percentOff}%</span>}
                {isSoldOut && <span className="card-soldout-badge">Sold Out</span>}
                <img
                  src={optimizeCloudinaryUrl(getCoverImage(p.images, color) ?? (colorImages[color] || colorImages.BLACK), 600)}
                  alt={p.name}
                  loading="lazy"
                  className="p-img"
                  style={{ width: "100%", height: "100%", objectFit: "cover", opacity: isSoldOut ? 0.45 : 1 }}
                />
              </div>

              {/* النص تحت الصورة تمامًا، برة أي overlay — زي الكروت الحقيقية
                  (Galvano وغيره): اسم، تصنيف، سعر، وخلاص */}
              <div style={{ paddingTop: "12px" }}>
                <p
                  className="p-name"
                  style={{
                    fontFamily: "Cormorant Garamond, serif",
                    fontWeight: 300,
                    color: "#f0ede6", margin: "0 0 6px",
                    lineHeight: 1.15,
                    transition: "color 0.3s",
                  }}
                >
                  {p.name}
                </p>
                <div className="p-meta-row">
                  <span className="p-tags">
                    <span className="p-cat" style={{
                      letterSpacing: "0.2em",
                      textTransform: "uppercase", color: "rgba(240,237,230,0.4)",
                    }}>
                      {p.category?.name ?? "T-Shirts"}
                    </span>
                    {colorList.length > 1 && (
                      <span className="p-swatches">
                        {colorList.map((c) => (
                          <span
                            key={c.color}
                            className="p-swatch"
                            role="img"
                            title={c.label}
                            aria-label={c.label}
                            style={{ background: SWATCH_HEX[c.color] ?? "#555" }}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="p-price" style={{ color: "#f0ede6" }}>
                    {sale && <s>{sale.originalPrice} EGP</s>}
                    {p.price} EGP
                  </span>
                </div>
              </div>
            </Link>
            )
          })}
        </div>

        {products.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <p style={{ fontSize: "9px", letterSpacing: "0.3em", textTransform: "uppercase", color: "rgba(240,237,230,0.2)" }}>
              No products found
            </p>
          </div>
        )}

      </div>
    </div>
  )
}
