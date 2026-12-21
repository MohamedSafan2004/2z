import Link from "next/link"
import { Suspense } from "react"
import { RevealSection } from "@/components/RevealSection"
import { getWinterProducts, optimizeCloudinaryUrl } from "@/lib/home-data"
import { getSaleInfo } from "@/lib/sale"

const SWATCH_HEX: Record<string, string> = {
  BLACK: "#1a1a1a",
  WHITE: "#f0ede6",
  GREY: "#8a8a85",
  BEIGE: "#d8c8a8",
  OLIVE: "#55583a",
}

// Winter Collection spotlight — أول سكشن بعد الـ Hero. بيتعرض بس لو فيه منتجات شتا
// isActive: true في الداتابيز، وإلا بيختفي من غير ما يسيب فراغ.

async function WinterContent() {
  const products = await getWinterProducts()
  if (products.length === 0) return null

  return (
    <section className="ws-section" aria-labelledby="ws-title">
      <style>{`
        @keyframes wsPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.35; transform: scale(0.75); }
        }

        .ws-section { padding: 64px 20px 8px; max-width: 100%; }
        @media (min-width: 640px) { .ws-section { padding: 84px 24px 8px; } }

        .ws-inner { max-width: 1100px; margin: 0 auto; }

        .ws-head {
          display: flex;
          flex-direction: column;
          gap: 18px;
          margin-bottom: 28px;
        }
        @media (min-width: 720px) {
          .ws-head { flex-direction: row; align-items: flex-end; justify-content: space-between; margin-bottom: 36px; }
        }

        .ws-eyebrow { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
        .ws-dot {
          width: 5px; height: 5px; border-radius: 50%;
          background: #c8f04f;
          animation: wsPulse 1.8s ease-in-out infinite;
          flex-shrink: 0;
        }
        .ws-eyebrow-text {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.65);
        }
        .ws-eyebrow-line { width: 28px; height: 1px; background: rgba(200,240,79,0.55); flex-shrink: 0; }

        .ws-title {
          font-family: var(--font-cormorant), 'Cormorant Garamond', serif;
          font-weight: 300;
          letter-spacing: -0.03em;
          line-height: 0.92;
          color: #f0ede6;
          margin: 0;
          font-size: clamp(48px, 13vw, 84px);
        }
        .ws-title span { display: block; }
        .ws-title span + span { color: rgba(240,237,230,0.5); }

        .ws-sub {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 9.5px;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.75);
          line-height: 2;
          margin: 0 0 10px;
        }
        .ws-viewall {
          display: inline-flex; align-items: center; gap: 9px;
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #f0ede6;
          text-decoration: none;
          border-bottom: 1px solid rgba(240,237,230,0.6);
          padding-bottom: 3px;
          transition: opacity 0.25s;
          white-space: nowrap;
        }
        .ws-viewall:hover { opacity: 0.75; }
        .ws-viewall svg { transition: transform 0.25s ease; flex-shrink: 0; }
        .ws-viewall:hover svg { transform: translateX(3px); }

        /* موبايل: أول كارت (السويتشيرت) كامل العرض والباقي جنب بعض. ديسكتوب: 3 أعمدة */
        .ws-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 2px;
        }
        .ws-card { display: block; text-decoration: none; color: inherit; }
        .ws-card:first-child { grid-column: span 2; }
        .ws-imgwrap {
          position: relative;
          overflow: hidden;
          aspect-ratio: 3 / 4;
          background: #111;
        }
        .ws-card:first-child .ws-imgwrap { aspect-ratio: 4 / 5; }
        .ws-img {
          width: 100%; height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.9s ease, opacity 0.4s ease;
        }
        @media (hover: hover) {
          .ws-card:hover .ws-img { transform: scale(1.04); }
        }
        .ws-badge {
          position: absolute; top: 10px; right: 10px; z-index: 2;
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 8px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
          color: rgba(240,237,230,0.75);
          background: rgba(8,8,8,0.75);
          border: 1px solid rgba(240,237,230,0.2);
          padding: 4px 8px;
        }
        .ws-info { padding: 12px 2px 18px; }
        .ws-name {
          font-family: var(--font-cormorant), 'Cormorant Garamond', serif;
          font-weight: 300;
          font-size: 17px;
          line-height: 1.15;
          color: #f0ede6;
          margin: 0 0 6px;
        }
        .ws-meta { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
        .ws-tags { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
        .ws-cat {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase;
          color: rgba(240,237,230,0.72);
        }
        .ws-swatches { display: inline-flex; align-items: center; gap: 8px; }
        .ws-swatch {
          width: 18px; height: 18px; border-radius: 50%;
          display: inline-block; flex-shrink: 0;
          border: 1px solid rgba(240,237,230,0.5);
        }
        .ws-price {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 12px; color: #f0ede6; white-space: nowrap;
        }
        .ws-price s { color: rgba(240,237,230,0.45); margin-right: 8px; }
        .ws-sale-badge {
          position: absolute; top: 10px; left: 10px; z-index: 2;
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
          color: #080808; background: #c8f04f;
          padding: 5px 8px;
        }

        @media (min-width: 900px) {
          .ws-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
          .ws-card:first-child { grid-column: span 1; }
          .ws-card:first-child .ws-imgwrap { aspect-ratio: 3 / 4; }
          .ws-name { font-size: 21px; }
          .ws-price { font-size: 13px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .ws-dot { animation: none; }
          .ws-img { transition: none; }
        }
      `}</style>

      <RevealSection delay={100}>
        <div className="ws-inner">
          <div className="ws-head">
            <div>
              <div className="ws-eyebrow">
                <span className="ws-dot" />
                <span className="ws-eyebrow-text">New Season</span>
                <span className="ws-eyebrow-line" />
              </div>
              <h2 id="ws-title" className="ws-title">
                <span>Winter</span>
                <span>Collection</span>
              </h2>
            </div>

            <div>
              <p className="ws-sub">The Art of Both</p>
              <Link href="/products" className="ws-viewall">
                Shop All
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>

          <div className="ws-grid">
            {products.map((p) => {
              const colorList = Array.from(new Set(p.variants.map((v) => v.color))).map((c) => ({
                color: c,
                label: p.variants.find((v) => v.color === c)?.colorLabel?.trim() || c.charAt(0) + c.slice(1).toLowerCase(),
              }))
              const isSoldOut = p.variants.length > 0 && p.variants.every((v) => v.stockQuantity === 0)
              const sale = getSaleInfo(p)
              return (
                <Link key={p.id} href={`/products/${p.id}`} className="ws-card">
                  <div className="ws-imgwrap">
                    {sale && <span className="ws-sale-badge">-{sale.percentOff}%</span>}
                    {isSoldOut && <span className="ws-badge">Sold Out</span>}
                    {p.coverImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="ws-img"
                        src={optimizeCloudinaryUrl(p.coverImage, 800)}
                        alt={p.name}
                        loading="lazy"
                        style={{ opacity: isSoldOut ? 0.45 : 1 }}
                      />
                    )}
                  </div>
                  <div className="ws-info">
                    <h3 className="ws-name">{p.name}</h3>
                    <div className="ws-meta">
                      <span className="ws-tags">
                        <span className="ws-cat">{p.category?.name ?? ""}</span>
                        {colorList.length > 1 && (
                          <span className="ws-swatches">
                            {colorList.map((c) => (
                              <span
                                key={c.color}
                                className="ws-swatch"
                                title={c.label}
                                aria-label={c.label}
                                style={{ background: SWATCH_HEX[c.color] ?? "#555" }}
                              />
                            ))}
                          </span>
                        )}
                      </span>
                      <span className="ws-price">
                        {sale && <s>{sale.originalPrice} EGP</s>}
                        {p.price} EGP
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </RevealSection>
    </section>
  )
}

export function WinterSpotlight() {
  return (
    <Suspense fallback={null}>
      <WinterContent />
    </Suspense>
  )
}
