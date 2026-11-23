import { RevealSection } from "@/components/RevealSection"

// Winter Collection teaser — سكشن "Next Drop" في الهوم.

const WINTER_IMG =
  "https://res.cloudinary.com/ghetnovd/image/upload/f_auto,q_auto,c_limit,w_1254/2z-store/winter-drop.jpg"
const SRC_PX = 1254 // أبعاد الصورة الأصلية (مربعة)
const INSTAGRAM_URL = "https://www.instagram.com/2z.official/"

type Region = { x: number; y: number; w: number; h: number }

// كل region بالبكسل من الصورة الأصلية، ونسبته 9:10 عشان تطابق aspect-ratio الخلية
const CELLS: { key: string; cls: string; label: string; alt: string; region: Region }[] = [
  {
    key: "front",
    cls: "cs-front",
    label: "Front",
    alt: "2Z winter collection crewneck, front view",
    region: { x: 0, y: 22, w: 628, h: 698 },
  },
  {
    key: "back",
    cls: "cs-back",
    label: "Back",
    alt: "2Z winter collection crewneck, back view",
    region: { x: 628, y: 22, w: 626, h: 696 },
  },
  {
    key: "print",
    cls: "cs-print",
    label: "Print",
    alt: "Close-up of The Art of Both print",
    region: { x: 30, y: 770, w: 300, h: 333 },
  },
  {
    key: "label",
    cls: "cs-label",
    label: "Label",
    alt: "2Z neck label",
    region: { x: 676, y: 780, w: 280, h: 311 },
  },
  {
    key: "fabric",
    cls: "cs-fabric",
    label: "Fabric",
    alt: "Close-up of the fabric texture",
    region: { x: 972, y: 800, w: 282, h: 313 },
  },
]

function cropStyle({ x, y, w, h }: Region): React.CSSProperties {
  return {
    width: `${(SRC_PX / w) * 100}%`,
    height: `${(SRC_PX / h) * 100}%`,
    left: `${-(x / w) * 100}%`,
    top: `${-(y / h) * 100}%`,
    // الـ hover zoom بيتم حوالين مركز الجزء المقصوص نفسه مش مركز الصورة الكاملة
    transformOrigin: `${(((x + w / 2) / SRC_PX) * 100).toFixed(2)}% ${(((y + h / 2) / SRC_PX) * 100).toFixed(2)}%`,
  }
}

export function ComingSoonTeaser() {
  return (
    <section className="cs-section" aria-labelledby="cs-title">
      <style>{`
        @keyframes csPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.35; transform: scale(0.75); }
        }
        @keyframes csShimmer {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }

        .cs-section { padding: 64px 20px 8px; max-width: 100%; }
        @media (min-width: 640px) { .cs-section { padding: 84px 24px 8px; } }

        .cs-wrap {
          max-width: 1000px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 30px;
        }
        @media (min-width: 900px) {
          .cs-wrap {
            grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
            gap: 64px;
            align-items: center;
          }
        }

        /* ── النص ── */
        .cs-eyebrow { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
        .cs-dot {
          width: 5px; height: 5px; border-radius: 50%;
          background: #c8f04f;
          animation: csPulse 1.8s ease-in-out infinite;
          flex-shrink: 0;
        }
        .cs-eyebrow-text {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.65);
        }
        .cs-eyebrow-line { width: 28px; height: 1px; background: rgba(200,240,79,0.55); flex-shrink: 0; }

        .cs-title {
          font-family: var(--font-cormorant), 'Cormorant Garamond', serif;
          font-weight: 300;
          letter-spacing: -0.03em;
          line-height: 0.92;
          color: #f0ede6;
          margin: 0 0 22px;
          font-size: clamp(54px, 15.5vw, 78px);
        }
        .cs-title span { display: block; }
        .cs-title span + span { color: rgba(240,237,230,0.5); }
        @media (min-width: 900px) { .cs-title { font-size: clamp(64px, 7.4vw, 100px); } }

        .cs-divider {
          height: 2px; width: 52px;
          background: linear-gradient(90deg, #c8f04f, rgba(240,237,230,0.1));
          margin-bottom: 16px;
        }
        .cs-desc {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 9.5px;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.78);
          line-height: 2;
          margin: 0 0 26px;
        }
        @media (min-width: 480px) { .cs-desc { font-size: 10px; } }

        .cs-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 14px 22px; }

        .cs-pill {
          display: inline-flex; align-items: center; gap: 10px;
          border: 1px solid rgba(240,237,230,0.22);
          padding: 13px 20px;
          width: fit-content;
        }
        .cs-pill-dot {
          width: 4px; height: 4px; border-radius: 50%;
          background: #c8f04f;
          animation: csPulse 1.8s ease-in-out infinite;
        }
        .cs-pill-text {
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          background: linear-gradient(90deg, rgba(240,237,230,0.4) 0%, #f0ede6 45%, rgba(240,237,230,0.4) 90%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          color: transparent;
          animation: csShimmer 3.4s linear infinite;
        }

        .cs-link {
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
        }
        .cs-link:hover { opacity: 0.75; }
        .cs-link svg { transition: transform 0.25s ease; flex-shrink: 0; }
        .cs-link:hover svg { transform: translateX(3px); }

        /* ── الصور: كولاج بجريد 12 عمود. موبايل: القدام لوحده كامل العرض وتحته
           شريط من 4 (Back / Print / Label / Fabric). ديسكتوب: القدام + الخلف
           جنب بعض وتحتهم 3 تفاصيل. الـ aspect-ratio ثابت على كل خلية عشان مفيش
           layout shift وقت تحميل الصورة. ── */
        .cs-media {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 2px;
          background: #0d0d0d;
          border: 1px solid rgba(240,237,230,0.08);
        }
        .cs-cell {
          position: relative;
          overflow: hidden;
          aspect-ratio: 9 / 10;
          background: #111;
        }
        .cs-front { grid-column: span 12; }
        .cs-back, .cs-print, .cs-label, .cs-fabric { grid-column: span 3; }
        @media (min-width: 900px) {
          .cs-front, .cs-back { grid-column: span 6; }
          .cs-print, .cs-label, .cs-fabric { grid-column: span 4; }
        }

        .cs-img {
          position: absolute;
          max-width: none;
          display: block;
          filter: brightness(0.8) saturate(0.95);
          transition: transform 0.9s ease;
        }
        /* تعتيم خفيف على أطراف الصورة + من تحت عشان الكابشن يتقري، ويدخّل
           خلفية الاستوديو الرمادي في ثيم الموقع الأسود */
        .cs-cell::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          background:
            linear-gradient(to top, rgba(8,8,8,0.72) 0%, rgba(8,8,8,0.0) 38%),
            radial-gradient(ellipse at center, transparent 55%, rgba(8,8,8,0.5) 100%);
        }
        .cs-cap {
          position: absolute;
          left: 9px; bottom: 8px;
          z-index: 1;
          font-family: var(--font-space-mono), 'Space Mono', monospace;
          font-size: 6.5px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.85);
        }
        @media (min-width: 480px) { .cs-cap { font-size: 7.5px; left: 12px; bottom: 10px; } }

        @media (hover: hover) {
          .cs-cell:hover .cs-img { transform: scale(1.05); }
        }

        @media (prefers-reduced-motion: reduce) {
          .cs-dot, .cs-pill-dot, .cs-pill-text { animation: none; }
          .cs-pill-text { -webkit-text-fill-color: #f0ede6; color: #f0ede6; background: none; }
          .cs-img { transition: none; }
        }
      `}</style>

      <RevealSection delay={100}>
        <div className="cs-wrap">
          <div className="cs-copy">
            <div className="cs-eyebrow">
              <span className="cs-dot" />
              <span className="cs-eyebrow-text">Next Drop</span>
              <span className="cs-eyebrow-line" />
            </div>

            <h2 id="cs-title" className="cs-title">
              <span>Winter</span>
              <span>Collection</span>
            </h2>

            <div className="cs-divider" />
            <p className="cs-desc">
              The Art of Both<br />
              A new chapter, landing soon.
            </p>

            <div className="cs-actions">
              <div className="cs-pill">
                <span className="cs-pill-dot" />
                <span className="cs-pill-text">Coming Soon</span>
              </div>
              <a
                className="cs-link"
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow 2Z on Instagram for the drop"
              >
                Follow the drop
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>

          <div className="cs-media">
            {CELLS.map((c) => (
              <div key={c.key} className={`cs-cell ${c.cls}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="cs-img"
                  src={WINTER_IMG}
                  alt={c.alt}
                  loading="lazy"
                  decoding="async"
                  style={cropStyle(c.region)}
                />
                <span className="cs-cap">{c.label}</span>
              </div>
            ))}
          </div>
        </div>
      </RevealSection>
    </section>
  )
}
