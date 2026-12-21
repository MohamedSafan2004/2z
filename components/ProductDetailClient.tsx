"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCart } from "@/lib/store/cart"
import { trackViewContent, trackAddToCart } from "@/lib/meta-pixel"
import ActiveOfferBanner from "@/components/ActiveOfferBanner"
import SizeRecommendationModal from "@/components/Sizerecommendationmodal"
import { GIFT_TIERS as TIERS, getEligibleGiftTier as getEligibleTier, getNextGiftTier as getNextTier, areGiftsComplete } from "@/lib/giftTiers"
import { getCoverImage } from "@/lib/product-images"
import { getSaleInfo } from "@/lib/sale"


const colorImages: Record<string, string[]> = {
  BLACK: [
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black-2.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black-3.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black-4.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black-5.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black-6.jpg",
  ],
  WHITE: [
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white-2.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white-3.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white-4.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white-5.jpg",
  ],
  GREY: [
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey-2.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey-3.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey-4.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey-5.jpg",
  ],
  BEIGE: [
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige-2.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige-3.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige-4.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige-5.jpg",
    "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige-6.jpg",
  ],
}

function optimizeCloudinaryUrl(url: string, width: number): string {
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`)
}

// مقاسات التيشيرتات القديمة — XXL مضاف UI بس، مفيش variant ليه في الداتابيز فبيظهر Sold Out دايمًا تلقائيًا لحد ما يضيفوه في الداتابيز
const TEE_SIZES = ["M", "L", "XL", "XXL"]
// ترتيب عرض المقاسات لباقي المنتجات (الشتا) — بتظهر المقاسات اللي لها variants فعلاً بس
const SIZE_ORDER = ["S", "M", "L", "XL", "XXL"]
const giftSizes = ["M", "L", "XL", "XXL"] // مقاسات الهدية المجانية — XXL مضاف UI بس زي sizes الأساسية، مفيش له variant حقيقي فبيظهر Out of Stock دايمًا لحد ما يتضاف في الداتابيز
const colorsList = ["BLACK", "WHITE", "GREY", "BEIGE"]
const LOW_STOCK_THRESHOLD = 3
const ACCENT = "#c8f04f"
// Size Recommendation معطل حاليًا على منتجات الشتا (سويتشيرت / سويت بانتس) — مفعّل للتيشيرتات بس. غيّرها لـ true عشان الزرار يرجع للشتا
const SIZE_RECOMMENDATION_ENABLED_FOR_WINTER = false

// عتبة العرض — TIERS جايين دلوقتي من lib/giftTiers.ts (مصدر مشترك مع صفحة
// الكارت) بدل ما يتعرفوا هنا بس — عشان الباج القديم (الكارت شايلة صيغة
// عرض قديمة) ميتكررش تاني. لازم يتطابقوا مع الـ Promotion rows الفعّالة في
// الداتابيز (isActive: true). شوف prisma/seed-promotions.ts.

interface Variant {
  id: string
  size: string
  color: string
  colorLabel?: string | null
  stockQuantity: number
}

interface Product {
  id: string
  name: string
  description: string | null
  colorGroup?: string | null
  price: number
  originalPrice: number | null
  category?: { name: string } | null
  variants: Variant[]
  images?: { color: string | null; url: string }[]
}

interface SuggestedProduct {
  id: string
  name: string
  colorGroup?: string | null
  price: number
  originalPrice: number | null
  category?: { name: string; slug: string } | null
  variants: { id: string; color: string; size: string; stockQuantity: number }[]
  images?: { color: string | null; url: string }[]
}

interface AvailableGiftVariant {
  variantId: string
  color: string
  size: string
  productName: string
  stockQuantity: number
}

export default function ProductDetailClient({
  product,
  suggestedProducts = [],
}: {
  product: Product
  suggestedProducts?: SuggestedProduct[]
}) {
  const variants = product.variants
  // بيانات الخصم المعروضة (سعر مشطوب + نسبة + توفير) — للعرض بس، الاحتساب الحقيقي دايمًا على product.price
  const sale = getSaleInfo(product)
  // التيشيرتات (colorGroup "oversize-tee") بتفضل على القايمة القديمة بـ XXL. باقي المنتجات بتظهر مقاساتها الفعلية من الـ variants
  const sizes = product.colorGroup === "oversize-tee"
    ? TEE_SIZES
    : SIZE_ORDER.filter((s) => variants.some((v) => v.size === s))
  // الألوان المتاحة جوه المنتج نفسه (السويت بانتس: لونين). المنتج بلون واحد (التيشيرت / السويتشيرت) مفيهوش swatch
  const colorsAvailable = Array.from(new Set(variants.map((v) => v.color)))
  const showSizeRecommendation = product.colorGroup === "oversize-tee" || SIZE_RECOMMENDATION_ENABLED_FOR_WINTER
  // تشارت المنتج من صوره (بيترفع بـ prisma/upload-size-charts.ts). التيشيرتات بتستخدم التشارت الافتراضي جوه المودال
  const sizeChartUrl = product.images?.find((img) => img.url.includes("size-chart-"))?.url
  const showSizeChart = product.colorGroup === "oversize-tee" || Boolean(sizeChartUrl)
  const [selectedColor, setSelectedColor] = useState(colorsAvailable[0] ?? "BLACK")
  // Default على M لو متوفر بالمخزون — بيخلي زراير الشراء وواجهة الاختيار ظاهرة وواضحة
  // فورًا من غير ما اليوزر يحس إن الصفحة "معطلة" لحد ما يختار مقاس بنفسه
  const defaultSize = variants.find((v) => v.size === "M" && v.color === colorsAvailable[0] && v.stockQuantity > 0) ? "M" : ""
  const [selectedSize, setSelectedSize] = useState(defaultSize)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [imgIndex, setImgIndex] = useState(0)
  const [sizeGuideTab, setSizeGuideTab] = useState<"CHART" | "FINDER" | null>(null)
  const [buying, setBuying] = useState(false)
  // بيتفعل لما العميل يحاول يكمل (Buy It Now) وهو لسه مستحق هدية ومختارهاش —
  // بيختفي تلقائي أول ما يختار كل الهدايا المطلوبة (مشتق وقت الـ render عن طريق
  // giftsComplete تحت، مش effect منفصل)
  const [showGiftNudge, setShowGiftNudge] = useState(false)
  const bundleSectionRef = React.useRef<HTMLDivElement>(null)
  const { addItem, items, gifts, setGift, clearGifts, paidQuantity } = useCart()
  const router = useRouter()

  const selectedVariant   = variants.find((v) => v.size === selectedSize && v.color === selectedColor)
  const stockQuantity     = selectedVariant?.stockQuantity ?? 0
  const maxStock          = stockQuantity
  const isSoldOut         = selectedSize ? stockQuantity === 0 : false
  const isLowStock        = selectedSize ? stockQuantity > 0 && stockQuantity <= LOW_STOCK_THRESHOLD : false
  const quantityDisabled  = !selectedSize || isSoldOut

  const productColor = selectedColor

  // اسم اللون اللي بيظهر للعميل: colorLabel من الداتابيز (مثل "أسود محجر") لو موجود، وإلا اسم الـ enum
  const colorDisplayName = (c: string) => {
    const label = variants.find((v) => v.color === c)?.colorLabel?.trim()
    return label || c.charAt(0) + c.slice(1).toLowerCase()
  }

  const handleColorChange = (c: string) => {
    setSelectedColor(c)
    setImgIndex(0)
    setQuantity(1)
    // لو المقاس المختار مش متاح باللون الجديد بنمسحه عشان العميل يختار مقاس تاني
    const stillAvailable = variants.some((v) => v.color === c && v.size === selectedSize && v.stockQuantity > 0)
    if (!stillAvailable) setSelectedSize("")
  }
  // الصور من جدول ProductImage الأول (الخاصة بلون المنتج أو العامة)، ولو المنتج ملوش صور فيه (التيشيرتات دلوقتي) بنرجع للجدول القديم colorImages
  const dbImages = (product.images ?? [])
    .filter((img) => img.color === null || img.color === productColor)
    .map((img) => img.url)
  const images = dbImages.length > 0 ? dbImages : (colorImages[productColor] || colorImages.BLACK)

  // ─── Bundle progress ────────────────────────────────────────────────────
  // بيحسب على إجمالي قطع الكارت الحالي + القطعة اللي هيضيفها دلوقتي (لو مختار size)
  const projectedQuantity = paidQuantity() + (selectedSize && !isSoldOut ? quantity : 0)
  const currentCartQuantity = paidQuantity()

  const eligibleNow  = useMemo(() => getEligibleTier(currentCartQuantity), [currentCartQuantity])
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const eligibleNext = useMemo(() => getEligibleTier(projectedQuantity), [projectedQuantity])
  const nextTier      = useMemo(() => getNextTier(currentCartQuantity), [currentCartQuantity])

  const [availableGiftVariants, setAvailableGiftVariants] = useState<AvailableGiftVariant[]>([])
  const [loadingGiftVariants, setLoadingGiftVariants] = useState(false)

  // ─── Gift-fetching ────────────────────────────────────────────────────────
  // لما الكارت يستاهل تير (Buy 2 أو Buy 3)، نجيب كل الـ variants المتاحة كهدية
  // (كل الألوان والمقاسات اللي فيها ستوك) عشان الـ picker يقدر يعرضها فورًا
  useEffect(() => {
    if (!eligibleNow) return
    queueMicrotask(() => {
      setLoadingGiftVariants(true)
      fetch("/api/products/gift-variants")
        .then((res) => res.json())
        .then((data) => setAvailableGiftVariants(data.variants || []))
        .catch(() => setAvailableGiftVariants([]))
        .finally(() => setLoadingGiftVariants(false))
    })
  }, [eligibleNow])

  // ─── Stale gift cleanup ─────────────────────────────────────────────────
  // لو الكارت رجع مش مؤهل لأي عرض (اتشالت قطعة مثلاً)، أو عدد الهدايا المحفوظة
  // من عرض قديم أكبر من الـ freeQuantity الحالي (مثلاً كان مستاهل Buy 3 Get 5
  // وبعدين قلل لـ Buy 2 Get 3)، امسح الهدايا الزيادة فورًا.
  useEffect(() => {
    if (!eligibleNow) {
      if (gifts.length > 0) clearGifts()
      return
    }
    if (gifts.length > eligibleNow.freeQuantity) {
      clearGifts()
    }
  }, [eligibleNow, gifts.length, clearGifts])

  // ─── Gift nudge visibility ────────────────────────────────────────────
  // showGiftNudge لوحدها معناها "العميل حاول يكمل وكان لسه ناقص هدية" — مش
  // لازم تتقفل يدويًا أول ما يختار الهدايا، لأن ده derived state (نتيجة
  // currentCartQuantity + gifts) مش حالة مستقلة. كان فيه useEffect بينادي
  // setShowGiftNudge(false) كل مرة الشرط يتحقق، وده بالظبط الـ anti-pattern
  // اللي React بيحذر منه ("setState synchronously within an effect") —
  // اتشال، والقفل بيحصل تلقائي وقت الـ render نفسه عن طريق giftsComplete
  // تحت (لو الهدايا كملت، النودج مش هيتعرض خالص، من غير أي setState زيادة).
  const giftsComplete = areGiftsComplete(currentCartQuantity, gifts)

  React.useEffect(() => {
    const preloadRest = () => {
      images.forEach((src, i) => {
        if (i === 0) return
        const preloadImg = new window.Image()
        preloadImg.src = optimizeCloudinaryUrl(src, 900)
      })
    }
    if (document.readyState === "complete") {
      const timer = setTimeout(preloadRest, 300)
      return () => clearTimeout(timer)
    } else {
      window.addEventListener("load", preloadRest, { once: true })
      return () => window.removeEventListener("load", preloadRest)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productColor])

  // ─── Meta Pixel: ViewContent ────────────────────────────────────────────
  useEffect(() => {
    trackViewContent({
      content_ids: [product.id],
      content_name: product.name,
      value: Number(product.price),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id])

  const goToImage = (index: number) => setImgIndex(index)
  const nextImage = () => goToImage((imgIndex + 1) % images.length)
  const prevImage = () => goToImage((imgIndex - 1 + images.length) % images.length)

  // ─── Swipe support (mobile, redesigned) ───────────────────────────
  const touchStartX = React.useRef(0)
  const touchStartY = React.useRef(0)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [isSwiping, setIsSwiping] = useState(false)
  const containerWidthRef = React.useRef(1)
  const SWIPE_THRESHOLD = 40 // أقل مسافة أفقية (بالبكسل) عشان يتحسب swipe
  const DIRECTION_LOCK_THRESHOLD = 8

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
    containerWidthRef.current = e.currentTarget.clientWidth || 1
    setIsDragging(true)
    setIsSwiping(false)
    setDragOffset(0)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    const deltaX = e.touches[0].clientX - touchStartX.current
    const deltaY = e.touches[0].clientY - touchStartY.current

    if (!isSwiping) {
      if (Math.abs(deltaX) < DIRECTION_LOCK_THRESHOLD && Math.abs(deltaY) < DIRECTION_LOCK_THRESHOLD) return
      if (Math.abs(deltaY) > Math.abs(deltaX)) {
        setIsDragging(false)
        return
      }
      setIsSwiping(true)
    }

    const atStart = imgIndex === 0 && deltaX > 0
    const atEnd = imgIndex === images.length - 1 && deltaX < 0
    const eased = (atStart || atEnd) ? deltaX * 0.35 : deltaX
    setDragOffset(eased)
  }

  const handleTouchEnd = () => {
    if (isSwiping) {
      const effectiveThreshold = Math.min(containerWidthRef.current * 0.18, containerWidthRef.current * 0.4) || SWIPE_THRESHOLD
      if (dragOffset < -effectiveThreshold && dragOffset < -SWIPE_THRESHOLD) nextImage()
      else if (dragOffset > effectiveThreshold && dragOffset > SWIPE_THRESHOLD) prevImage()
    }
    setIsDragging(false)
    setIsSwiping(false)
    setDragOffset(0)
  }

  const buildCartItem = () => {
    const variant = variants.find((v) => v.size === selectedSize && v.color === selectedColor)
    if (!variant || variant.stockQuantity === 0) return null
    return {
      variantId: variant.id,
      productName: product.name,
      price: Number(product.price),
      color: variant.color,
      colorLabel: variant.colorLabel ?? undefined,
      size: variant.size,
      quantity,
      originalPrice: sale?.originalPrice,
      imageUrl: images[0],
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const inCartQuantity = items.find((i) => i.variantId === selectedVariant?.id)?.quantity ?? 0

  const handleAdd = () => {
    const item = buildCartItem()
    if (!item) return
    addItem(item)
    trackAddToCart({
      content_ids: [selectedVariant?.id || product.id],
      content_name: product.name,
      value: Number(product.price) * item.quantity,
      contents: [{ id: selectedVariant?.id || product.id, quantity: item.quantity, item_price: Number(product.price) }],
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const handleBuyNow = () => {
    if (buying) return
    const variant = variants.find((v) => v.size === selectedSize && v.color === selectedColor)
    if (!variant || variant.stockQuantity === 0) return

    const alreadyInCart = items.find((i) => i.variantId === variant.id)?.quantity ?? 0
    const toAdd = quantity - alreadyInCart

    if (toAdd > 0) {
      addItem({
        variantId: variant.id,
        productName: product.name,
        price: Number(product.price),
        color: variant.color,
        colorLabel: variant.colorLabel ?? undefined,
        size: variant.size,
        quantity: toAdd,
        originalPrice: sale?.originalPrice,
        imageUrl: images[0],
      })
      trackAddToCart({
        content_ids: [variant.id],
        content_name: product.name,
        value: Number(product.price) * toAdd,
        contents: [{ id: variant.id, quantity: toAdd, item_price: Number(product.price) }],
      })
    }

    // ─── Gift-selection gate ────────────────────────────────────────────
    // بعد ما ضفنا القطعة الجديدة للكارت، الكمية النهائية بالذاتي هي إجمالي
    // الكارت بعد الإضافة (مش currentCartQuantity القديمة اللي محسوبة قبل الإضافة) —
    // لو مستحق هدية ولسه مختارهاش، منروحشش للـ checkout — نظهرله رسالة لطيفة
    // ونسكرول لمكان اختيار الهدية بدل ما نروحله checkout وهية مش متحسبة له.
    const finalQuantity = alreadyInCart + Math.max(toAdd, 0)
    if (!areGiftsComplete(finalQuantity, gifts)) {
      setShowGiftNudge(true)
      bundleSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }

    setBuying(true)
    router.push("/checkout")
  }

  return (
    <div style={{ background: "#080808", minHeight: "100vh", fontFamily: "Space Mono, monospace" }}>
      <style>{`
        @media (min-width: 768px) { .product-grid { grid-template-columns: 1fr 1fr !important; gap: 64px !important; } }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
        @keyframes giftGlow { 0%, 100% { box-shadow: 0 0 0 0 rgba(200,240,79,0.15); } 50% { box-shadow: 0 0 0 6px rgba(200,240,79,0); } }
        @keyframes slideDown { from { opacity: 0; max-height: 0; transform: translateY(-6px); } to { opacity: 1; max-height: 1200px; transform: translateY(0); } }
        @keyframes checkPop { 0% { transform: scale(0); } 60% { transform: scale(1.3); } 100% { transform: scale(1); } }
        @keyframes nudgeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }

        .img-nav-btn {
          position: absolute; top: 50%; transform: translateY(-50%);
          width: 36px; height: 36px; border-radius: 50%;
          background: rgba(8,8,8,0.55); backdrop-filter: blur(6px);
          border: 1px solid rgba(240,237,230,0.15);
          color: #f0ede6; display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: background 0.2s;
          z-index: 2;
        }
        .img-nav-btn:hover { background: rgba(8,8,8,0.8); }

        .img-dots { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); display: flex; gap: 6px; z-index: 2; }
        .img-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(240,237,230,0.3); cursor: pointer; transition: background 0.2s; border: none; padding: 0; }
        .img-dot.active { background: #f0ede6; }

        .suggested-card { text-decoration: none; display: block; }
        .suggested-img { transition: transform 0.6s ease, opacity 0.4s ease; }
        .suggested-card:hover .suggested-img { transform: scale(1.04); opacity: 0.95 !important; }

        .suggested-name  { font-size: 14px; }
        .suggested-price { font-size: 12px; }
        @media (min-width: 640px) {
          .suggested-name  { font-size: 17px; }
          .suggested-price { font-size: 13px; }
        }

        /* ── Bundle box (outer container) ── */
        .bundle-box {
          border: 1px solid rgba(240,237,230,0.12);
          padding: 18px 18px 16px;
          margin-bottom: 10px;
          transition: border-color 0.3s ease, background 0.3s ease;
        }
        .bundle-box.eligible {
          border-color: rgba(200,240,79,0.4);
          background: rgba(200,240,79,0.02);
          animation: giftGlow 2.5s ease infinite;
          animation-delay: 1s;
        }

        /* ── Tier pills row — shows both offers at a glance, active one highlighted ── */
        .bundle-tier-pills { display: flex; gap: 6px; margin-bottom: 14px; flex-wrap: wrap; }
        .bundle-tier-pill {
          font-size: 8.5px;
          letter-spacing: 0.06em;
          padding: 5px 9px;
          border: 1px solid rgba(240,237,230,0.18);
          color: rgba(240,237,230,0.5);
          background: transparent;
          white-space: nowrap;
          transition: all 0.25s ease;
        }
        .bundle-tier-pill.active {
          border-color: ${ACCENT};
          color: ${ACCENT};
          background: rgba(200,240,79,0.08);
          font-weight: 700;
        }
        .bundle-tier-pill.reached {
          border-color: rgba(240,237,230,0.3);
          color: rgba(240,237,230,0.75);
        }

        /* ── Unified multi-tier progress bar (shows both milestones together) ── */
        .tier-progress { position: relative; margin-top: 6px; padding-top: 4px; padding-bottom: 10px; }
        .tier-progress-track {
          position: relative;
          height: 4px;
          background: rgba(240,237,230,0.08);
          border-radius: 2px;
          overflow: visible;
        }
        .tier-progress-fill {
          height: 100%;
          background: ${ACCENT};
          border-radius: 2px;
          transition: width 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .tier-progress-marker {
          position: absolute;
          top: 50%;
          width: 13px;
          height: 13px;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          background: #080808;
          border: 2px solid rgba(240,237,230,0.25);
          transition: border-color 0.3s ease, background 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .tier-progress-marker.reached {
          background: ${ACCENT};
          border-color: ${ACCENT};
        }
        .tier-progress-marker.reached::after {
          content: "✓";
          font-size: 8px;
          font-weight: 700;
          color: #080808;
        }
        .tier-progress-marker-label {
          position: absolute;
          top: 16px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 7.5px;
          letter-spacing: 0.03em;
          white-space: nowrap;
          color: rgba(240,237,230,0.4);
        }
        .tier-progress-marker-label.reached { color: ${ACCENT}; }

        /* ── Gift picker ── */
        .gift-picker { animation: slideDown 0.4s ease both; overflow: hidden; }
        .gift-picker-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 4px;
          margin-bottom: 14px;
        }
        .gift-picker-count {
          font-size: 9px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: ${ACCENT};
          font-weight: 700;
        }
        .gift-quick-fill-btn {
          font-size: 8px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.55);
          background: transparent;
          border: 1px solid rgba(240,237,230,0.2);
          padding: 5px 9px;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .gift-quick-fill-btn:hover { border-color: rgba(240,237,230,0.4); color: #f0ede6; }
        .gift-quick-fill-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        /* ── Gift nudge ── تنبيه لطيف لما العميل يحاول يكمل (Buy It Now) ولسه مختارش الهدية —
           لون عنبري/دافئ مش أحمر عشان ميحسسش إنه غلط أو error، دي خطوة ناقصة مش مشكلة ── */
        .gift-nudge {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 14px;
          padding: 11px 13px;
          background: rgba(224,160,82,0.08);
          border: 1px solid rgba(224,160,82,0.35);
          font-size: 10px;
          letter-spacing: 0.02em;
          line-height: 1.5;
          color: rgba(240,237,230,0.9);
          animation: nudgeIn 0.3s ease both;
        }

        /* Compact rows once there are multiple gift slots — each row is one line
           with an inline color+size picker that expands only when tapped, instead
           of showing 5 full swatch+size blocks stacked vertically at once. */
        .gift-slot { border: 1px solid rgba(240,237,230,0.08); margin-bottom: 8px; }
        .gift-slot:last-child { margin-bottom: 0; }
        .gift-slot-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          cursor: pointer;
          background: transparent;
          border: none;
          width: 100%;
          text-align: left;
          font-family: 'Space Mono', monospace;
        }
        .gift-slot-check {
          width: 16px; height: 16px; border-radius: 50%; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          border: 1px solid rgba(240,237,230,0.25);
          transition: all 0.2s ease;
        }
        .gift-slot-check.done { background: ${ACCENT}; border-color: ${ACCENT}; }
        .gift-slot-label { font-size: 9.5px; letter-spacing: 0.08em; text-transform: uppercase; color: #f0ede6; flex: 1; }
        .gift-slot-value { font-size: 9px; color: rgba(240,237,230,0.5); letter-spacing: 0.04em; }
        .gift-slot-value.done { color: ${ACCENT}; }
        .gift-slot-chevron { color: rgba(240,237,230,0.35); transition: transform 0.2s ease; flex-shrink: 0; }
        .gift-slot-chevron.open { transform: rotate(180deg); }
        .gift-slot-body {
          padding: 4px 12px 16px;
          border-top: 1px solid rgba(240,237,230,0.06);
          animation: slideDown 0.25s ease both;
        }

        .gift-swatch {
          width: 30px; height: 30px; border-radius: 50%;
          cursor: pointer; position: relative; flex-shrink: 0;
          transition: all 0.2s;
        }
        .gift-swatch-oos {
          position: relative;
        }
        .gift-swatch-oos::after {
          content: "";
          position: absolute;
          left: -2px;
          right: -2px;
          top: 50%;
          height: 1.5px;
          background: rgba(240,237,230,0.7);
          transform: translateY(-50%) rotate(-45deg);
          pointer-events: none;
        }
        .gift-size-btn {
          min-width: 36px; height: 32px; padding: 0 8px; font-size: 10px;
          font-family: 'Space Mono', monospace; letter-spacing: 0.05em;
          cursor: pointer; transition: all 0.15s; background: transparent;
        }
        .check-pop { animation: checkPop 0.3s ease; }

        /* ── Out-of-stock diagonal strike — used for size buttons (product page + gift picker).
           A single line across the whole button reads instantly as "exists but sold out",
           unlike a faint/disabled look which reads as "not offered". */
        .size-btn-oos {
          position: relative;
        }
        .size-btn-oos::after {
          content: "";
          position: absolute;
          left: 8%;
          right: 8%;
          top: 50%;
          height: 1px;
          background: rgba(240,237,230,0.55);
          transform: translateY(-50%) rotate(-14deg);
          pointer-events: none;
        }

        /* ── Shipping info banner (top of product page) ── */
        .shipping-info-banner {
          border: 1px solid rgba(240,237,230,0.1);
          background: rgba(240,237,230,0.02);
          margin-bottom: 20px;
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

        /* ── Other colors banner (product page) ── */
        .other-colors-banner {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          border: 1px solid rgba(240,237,230,0.1);
          background: rgba(240,237,230,0.02);
          margin-bottom: 20px;
          padding: 14px 16px;
        }
        .other-colors-label {
          font-family: 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: rgb(249, 248, 245);
          white-space: nowrap;
        }
        .other-colors-swatches {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
        }
        .other-colors-swatch-link {
          display: flex;
          align-items: center;
          gap: 7px;
          text-decoration: none;
          cursor: pointer;
        }
        .other-colors-swatch {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          display: inline-block;
          flex-shrink: 0;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .other-colors-swatch-link:hover .other-colors-swatch {
          transform: scale(1.15);
          box-shadow: 0 0 0 3px rgba(240,237,230,0.1);
        }
        .other-colors-swatch-name {
          font-family: 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(240,237,230,0.55);
          transition: color 0.15s ease;
        }
        .other-colors-swatch-link:hover .other-colors-swatch-name {
          color: #f0ede6;
        }

        /* ── Product info accordion ── */
        .info-accordion {
          margin-bottom: 28px;
          border-top: 1px solid rgba(240,237,230,0.08);
        }
        .info-accordion-item {
          border-bottom: 1px solid rgba(240,237,230,0.08);
        }
        .info-accordion-header {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: none;
          border: none;
          cursor: pointer;
          padding: 14px 0;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: #f0ede6;
        }
        .info-accordion-icon {
          font-size: 14px;
          color: rgba(240,237,230,0.4);
          transition: transform 0.2s ease;
        }
        .info-accordion-body {
          padding: 0 0 18px;
          font-size: 11px;
          line-height: 1.9;
          color: rgba(240,237,230,0.5);
          letter-spacing: 0.02em;
          animation: slideDown 0.3s ease both;
        }

        /* ── Size chart / size recommendation link row ── */
        .size-tools-row {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .size-tool-link {
          display: flex; align-items: center; gap: 6px;
          font-size: 9px; letter-spacing: 0.12em; text-transform: uppercase;
          color: #f0ede6; background: none;
          border: 1px solid rgba(240,237,230,0.3);
          padding: 6px 10px; cursor: pointer;
          font-family: 'Space Mono', monospace;
          transition: border-color 0.2s ease, color 0.2s ease;
        }
        .size-tool-link.accent {
          border-color: rgba(200,240,79,0.4);
          color: ${ACCENT};
        }
        .size-tool-link.accent:hover {
          border-color: ${ACCENT};
        }
      `}</style>

      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "70px 20px 80px" }}>

        <Link href="/products" style={{ fontSize: "9px", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(240,237,230,0.4)", textDecoration: "none", marginBottom: "20px", display: "inline-block" }}>
          ← Back to Products
        </Link>

        <ShippingInfoBanner />
        <ActiveOfferBanner /> 
        <OtherColorsBanner currentColor={productColor} currentGroup={product.colorGroup ?? null} suggestedProducts={suggestedProducts} />
        <div className="product-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: "40px", marginTop: "24px" }}>

          <div
            style={{ position: "relative", aspectRatio: "4/5", overflow: "hidden", background: "#0d0d0d", touchAction: "pan-y" }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div
              style={{
                display: "flex",
                width: `${images.length * 100}%`,
                height: "100%",
                transform: `translateX(calc(${-imgIndex * (100 / images.length)}% + ${dragOffset}px))`,
                transition: isDragging ? "none" : "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {images.map((src, i) => (
                <div key={src} style={{ width: `${100 / images.length}%`, height: "100%", flexShrink: 0 }}>
                  <img
                    src={optimizeCloudinaryUrl(src, 900)}
                    alt={product.name}
                    fetchPriority={i === 0 ? "high" : undefined}
                    draggable={false}
                    style={{ width: "100%", height: "100%", objectFit: src.includes("size-chart-") ? "contain" : "cover", display: "block", userSelect: "none" }}
                  />
                </div>
              ))}
            </div>
            <div style={{ position: "absolute", top: "16px", left: "16px", background: "rgba(8,8,8,0.7)", backdropFilter: "blur(8px)", padding: "6px 12px" }}>
              <span style={{ fontSize: "8px", letterSpacing: "0.25em", textTransform: "uppercase", color: "rgba(240,237,230,0.6)" }}>{product.category?.name}</span>
            </div>

            {images.length > 1 && (
              <>
                <button className="img-nav-btn" style={{ left: "12px" }} onClick={prevImage} aria-label="Previous image">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <button className="img-nav-btn" style={{ right: "12px" }} onClick={nextImage} aria-label="Next image">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
                <div className="img-dots">
                  {images.map((_, i) => (
                    <button key={i} className={`img-dot ${i === imgIndex ? "active" : ""}`} onClick={() => goToImage(i)} aria-label={`Image ${i + 1}`} />
                  ))}
                </div>
              </>
            )}

            {isSoldOut && (
              <div style={{
                position: "absolute", top: "16px", right: "16px",
                background: "rgba(8,8,8,0.75)", backdropFilter: "blur(8px)",
                border: "1px solid rgba(240,237,230,0.2)",
                padding: "7px 14px",
              }}>
                <p style={{ fontSize: "9px", letterSpacing: "0.3em", textTransform: "uppercase", color: "rgba(240,237,230,0.75)", margin: 0 }}>Sold Out</p>
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style={{ marginBottom: "32px" }}>
              <h1 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "clamp(36px, 6vw, 52px)", fontWeight: 300, lineHeight: 1, marginBottom: "16px", color: "#f0ede6", letterSpacing: "-0.01em" }}>
                {product.name}
              </h1>
              {sale ? (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "38px", fontWeight: 400, lineHeight: 1, color: "#f0ede6" }}>{sale.price}</span>
                    <span style={{ fontSize: "10px", letterSpacing: "0.2em", color: "rgba(240,237,230,0.6)" }}>EGP</span>
                    <s style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "22px", color: "rgba(240,237,230,0.5)", textDecorationColor: "rgba(240,237,230,0.5)" }}>{sale.originalPrice}</s>
                    <span style={{ background: ACCENT, color: "#080808", fontSize: "11px", fontWeight: 700, letterSpacing: "0.06em", padding: "5px 9px" }}>-{sale.percentOff}%</span>
                  </div>
                  <p style={{ fontSize: "11px", letterSpacing: "0.05em", color: ACCENT, margin: "12px 0 0" }}>You save {sale.savingsPerPiece} EGP</p>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "32px", fontWeight: 300, color: "#f0ede6" }}>{Number(product.price)}</span>
                  <span style={{ fontSize: "10px", letterSpacing: "0.2em", color: "rgba(240,237,230,0.6)" }}>EGP</span>
                </div>
              )}
            </div>

            <ProductInfoTabs description={product.colorGroup === "oversize-tee" ? null : product.description} />

            {colorsAvailable.length > 1 && (
              <div style={{ marginBottom: "20px" }}>
                <p style={{ fontSize: "9px", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(240,237,230,0.7)", marginBottom: "12px" }}>
                  Color
                </p>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {colorsAvailable.map((c) => {
                    const isSelected = c === selectedColor
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-label={colorDisplayName(c)}
                        aria-pressed={isSelected}
                        onClick={() => handleColorChange(c)}
                        style={{
                          flex: "1 1 0", minWidth: "140px",
                          display: "flex", alignItems: "center", gap: "12px",
                          padding: "12px 14px", cursor: "pointer",
                          background: isSelected ? "rgba(200,240,79,0.08)" : "transparent",
                          border: isSelected ? `1px solid ${ACCENT}` : "1px solid rgba(240,237,230,0.2)",
                          transition: "all 0.2s",
                        }}
                      >
                        <span
                          style={{
                            width: "22px", height: "22px", borderRadius: "50%", flexShrink: 0,
                            background: SWATCH_COLOR_HEX[c],
                            border: "1px solid rgba(240,237,230,0.45)",
                            boxShadow: isSelected ? `0 0 0 2px #080808, 0 0 0 3.5px ${ACCENT}` : "none",
                            transition: "box-shadow 0.2s",
                          }}
                        />
                        <span
                          dir="auto"
                          style={{
                            fontSize: "14px", letterSpacing: 0, textTransform: "none", whiteSpace: "nowrap",
                            fontFamily: "'Segoe UI', Tahoma, 'Space Mono', sans-serif",
                            fontWeight: isSelected ? 700 : 400,
                            color: isSelected ? "#f0ede6" : "rgba(240,237,230,0.75)",
                          }}
                        >
                          {colorDisplayName(c)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div style={{ marginBottom: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <p style={{ fontSize: "9px", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(240,237,230,0.7)", margin: 0 }}>Size</p>
                <div className="size-tools-row">
                  {showSizeRecommendation && (
                  <button
                    onClick={() => setSizeGuideTab("FINDER")}
                    className="size-tool-link accent"
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>
                    </svg>
                    Size Recommendation
                  </button>
                  )}
                  {showSizeChart && (
                  <button
                    onClick={() => setSizeGuideTab("CHART")}
                    className="size-tool-link"
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="2" y="7" width="20" height="10" rx="1"/>
                      <path d="M6 7v3M10 7v5M14 7v3M18 7v5"/>
                    </svg>
                    Size Chart
                  </button>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                {sizes.map((size) => {
                  const variant = variants.find((v) => v.size === size && v.color === selectedColor)
                  const stock = variant?.stockQuantity ?? 0
                  const disabled = stock === 0
                  const isSelected = selectedSize === size
                  return (
                    <button
                      key={size}
                      className={disabled ? "size-btn-oos" : ""}
                      onClick={() => { if (!disabled) { setSelectedSize(size); setQuantity(1) } }}
                      disabled={disabled}
                      title={disabled ? "Out of stock" : undefined}
                      style={{
                        flex: 1, padding: "14px 0", fontSize: "11px", fontFamily: "Space Mono, monospace",
                        letterSpacing: "0.1em", cursor: disabled ? "not-allowed" : "pointer",
                        background: isSelected ? "#f0ede6" : "transparent",
                        color: disabled ? "rgba(240,237,230,0.4)" : isSelected ? "#080808" : "#f0ede6",
                        border: isSelected ? "1px solid #f0ede6" : "1px solid rgba(240,237,230,0.15)",
                        transition: "all 0.2s",
                      }}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
              {(() => {
                const outOfStockSizes = sizes.filter((size) => (variants.find((v) => v.size === size && v.color === selectedColor)?.stockQuantity ?? 0) === 0)
                if (outOfStockSizes.length === 0) return null
                return (
                  <p style={{ fontSize: "11px", letterSpacing: "0.03em", color: "rgba(240,237,230,0.85)", marginTop: "10px", marginBottom: 0 }}>
                    Out of stock: <span style={{ color: "#f0ede6", fontWeight: 700 }}>{outOfStockSizes.join(", ")}</span>
                  </p>
                )
              })()}
            </div>

            {selectedSize && isLowStock && !isSoldOut && (
              <p style={{ fontSize: "9px", letterSpacing: "0.1em", color: "rgba(220,120,80,0.85)", marginBottom: "20px", display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "rgba(220,120,80,0.85)", display: "inline-block", animation: "pulse 1.5s ease infinite" }} />
                Only {stockQuantity} left in stock
              </p>
            )}

            <div style={{ marginBottom: "28px" }}>
              <p style={{ fontSize: "9px", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(240,237,230,0.7)", marginBottom: "12px" }}>Quantity</p>
              <div style={{ display: "flex", alignItems: "center", gap: "16px", opacity: quantityDisabled ? 0.3 : 1 }}>
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantityDisabled}
                  style={{ width: "36px", height: "36px", background: "transparent", border: "1px solid rgba(240,237,230,0.15)", color: "#f0ede6", cursor: quantityDisabled ? "not-allowed" : "pointer", fontSize: "14px" }}
                >
                  −
                </button>
                <span style={{ fontSize: "13px", minWidth: "20px", textAlign: "center" }}>{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(99, maxStock, q + 1))}
                  disabled={quantityDisabled || quantity >= maxStock || quantity >= 99}
                  style={{ width: "36px", height: "36px", background: "transparent", border: "1px solid rgba(240,237,230,0.15)", color: "#f0ede6", cursor: (quantityDisabled || quantity >= maxStock) ? "not-allowed" : "pointer", fontSize: "14px" }}
                >
                  +
                </button>
              </div>
            </div>

            <div ref={bundleSectionRef}>
              <BundleSection
                currentCartQuantity={currentCartQuantity}
                eligibleNow={eligibleNow}
                nextTier={nextTier}
                gifts={gifts}
                setGift={setGift}
                availableGiftVariants={availableGiftVariants}
                loadingGiftVariants={loadingGiftVariants}
                paidItems={items}
                showGiftNudge={showGiftNudge && !giftsComplete}
              />
            </div>

            <button
              onClick={handleAdd}
              disabled={quantityDisabled}
              style={{
                width: "100%", padding: "16px", fontSize: "10px", letterSpacing: "0.25em", textTransform: "uppercase",
                fontFamily: "Space Mono, monospace", cursor: quantityDisabled ? "not-allowed" : "pointer",
                background: added ? "rgba(100,200,150,0.9)" : isSoldOut ? "rgba(240,237,230,0.08)" : "#f0ede6",
                color: added ? "#080808" : isSoldOut ? "rgba(240,237,230,0.35)" : "#080808",
                border: !selectedSize && !isSoldOut ? "1px solid rgba(240,237,230,0.4)" : "none",
                opacity: !selectedSize && !isSoldOut ? 0.55 : 1,
                transition: "all 0.3s", marginBottom: "10px",
              }}
            >
              {added ? "✓ Added to Cart" : isSoldOut ? "Sold Out" : !selectedSize ? "Select a Size to Continue" : "Add to Cart"}
            </button>

            <button
              onClick={handleBuyNow}
              disabled={quantityDisabled || buying}
              style={{
                width: "100%", padding: "16px", fontSize: "10px", letterSpacing: "0.25em", textTransform: "uppercase",
                fontFamily: "Space Mono, monospace", cursor: (quantityDisabled || buying) ? "not-allowed" : "pointer",
                background: "transparent",
                color: isSoldOut ? "rgba(240,237,230,0.35)" : "#f0ede6",
                border: `1px solid ${isSoldOut ? "rgba(240,237,230,0.15)" : "rgba(240,237,230,0.5)"}`,
                opacity: (!selectedSize && !isSoldOut) ? 0.55 : 1,
                transition: "all 0.3s",
                marginBottom: "16px",
              }}
            >
              {buying ? "Redirecting…" : "Buy It Now"}
            </button>

          </div>

        </div>

        {suggestedProducts.length > 0 && (
          <div style={{ marginTop: "96px" }}>
            <div style={{ marginBottom: "28px", borderBottom: "1px solid rgba(240,237,230,0.06)", paddingBottom: "20px" }}>
              <p style={{ fontSize: "9px", letterSpacing: "0.3em", textTransform: "uppercase", color: "rgba(240,237,230,0.55)", marginBottom: "10px" }}>
                You Might Also Like
              </p>
              <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "clamp(24px, 4vw, 34px)", fontWeight: 300, color: "#f0ede6", margin: 0 }}>
                Complete The Look
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "2px" }}>
              {suggestedProducts.slice(0, 4).map((p) => {
                const color = p.variants?.[0]?.color || "BLACK"
                const colorLabel = color ? color.charAt(0) + color.slice(1).toLowerCase() : ""
                const coverImage = getCoverImage(p.images, color) ?? (colorImages[color] || colorImages.BLACK)[0]
                const [baseName, ...nameRest] = p.name.split(" — ")
                return (
                  <Link href={`/products/${p.id}`} key={p.id} className="suggested-card">
                    <div style={{ aspectRatio: "3/4", overflow: "hidden", background: "#111", position: "relative" }}>
                      <img
                        src={optimizeCloudinaryUrl(coverImage, 500)}
                        alt={p.name}
                        loading="lazy"
                        className="suggested-img"
                        style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }}
                      />
                      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, #080808 0%, rgba(8,8,8,0.5) 20%, transparent 45%)" }} />
                      <div style={{ position: "absolute", bottom: "14px", left: "14px", right: "14px" }}>
                        <p className="suggested-name" style={{ fontFamily: "Cormorant Garamond, serif", fontWeight: 300, color: "#f0ede6", margin: "0 0 5px", lineHeight: 1.15 }}>
                          {baseName}
                          {nameRest.length > 0 && (
                            <>
                              <br />
                              <span style={{ color: "rgba(240,237,230,0.75)" }}>— {nameRest.join(" — ")}</span>
                            </>
                          )}
                        </p>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: "7px", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(240,237,230,0.6)" }}>
                            {colorLabel}
                          </span>
                          <span className="suggested-price" style={{ color: "#f0ede6" }}>{p.price} EGP</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {sizeGuideTab && (
        <SizeRecommendationModal
          open={!!sizeGuideTab}
          onClose={() => setSizeGuideTab(null)}
          initialTab={sizeGuideTab}
          chartImage={sizeChartUrl}
          showFinder={showSizeRecommendation}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Bundle section — Buy 1 Get 1 Free
//
// كل هدية بتتعرض كصف قابل للطي (accordion-style row) بدل بلوك كامل مفتوح
// على طول — مهم لما العدد يوصل لأكتر من هدية مع بعض. الصف المقفول بيوري
// ملخص سريع ("BLACK / L") والمستخدم يفتحه بس لما يحب يغيّر اختياره.
// ─────────────────────────────────────────────────────────────────────────

const SWATCH_COLORS: Record<string, string> = {
  BLACK: "#1a1a1a",
  WHITE: "#f0ede6",
  GREY:  "#8a8a85",
  BEIGE: "#d8c8a8",
}

function BundleSection({
  currentCartQuantity,
  eligibleNow,
  nextTier,
  gifts,
  setGift,
  availableGiftVariants,
  loadingGiftVariants,
  paidItems,
  showGiftNudge = false,
}: {
  currentCartQuantity: number
  eligibleNow: { triggerQuantity: number; freeQuantity: number } | null
  nextTier: { triggerQuantity: number; freeQuantity: number } | null
  gifts: { variantId: string; productName: string; color: string; size: string; imageUrl?: string }[]
  setGift: (index: number, gift: { variantId: string; productName: string; color: string; size: string; imageUrl?: string }) => void
  availableGiftVariants: AvailableGiftVariant[]
  loadingGiftVariants: boolean
  paidItems: { variantId: string; quantity: number }[]
  showGiftNudge?: boolean
}) {
  // أول slot مفتوح افتراضيًا (أول حاجة يشوفها اليوزر لما يستاهل عرض)، والباقي مقفول
  const [openSlot, setOpenSlot] = useState<number | null>(0)
  // بيتبع آخر قيمة اتعاملنا معاها لـ showGiftNudge — بنستخدمها عشان نفتح أول
  // slot ناقص بس أول لحظة النودج يتفعل (مش كل render لسه هو true). لازم
  // يتعرف هنا (فوق أي return مبكر) عشان يفضل ثابت الترتيب مع باقي الـ hooks.
  const [prevShowGiftNudge, setPrevShowGiftNudge] = useState(false)

  // لو مفيش أي تير خالص متعرف في النظام، منعرضش حاجة — لازم يجي بعد كل الـ
  // hooks فوق (useState، useRef) عشان عدد وترتيب الـ hooks يفضل ثابت في كل render
  if (TIERS.length === 0) return null

  // كل التيرز مرتبة تصاعدي عشان نرسم البار من الأصغر للأكبر
  const sortedTiers = TIERS.slice().sort((a, b) => a.triggerQuantity - b.triggerQuantity)
  const maxTrigger = sortedTiers[sortedTiers.length - 1].triggerQuantity
  const fillPercent = Math.min(100, (currentCartQuantity / maxTrigger) * 100)

  const completedGifts = gifts.filter((g) => g?.variantId).length
  const totalGiftSlots = eligibleNow?.freeQuantity ?? 0

  // ─── Auto-open first incomplete slot on nudge ──────────────────────────
  // بدل useEffect + setState (كان بيعمل cascading render وكمان بيتنادى بعد
  // return مبكر فوق، وده بيكسر قاعدة "نفس عدد وترتيب الـ hooks في كل render")،
  // بنحسب الفتح ده مباشرة وقت الـ render نفسه: أول مرة showGiftNudge بتتحول
  // لـ true (مش كل مرة الكومبوننت بيعمل render والقيمة لسه true)، نغيّر
  // openSlot من جوه الـ render مباشرة. ده مسموح بيه في React (calling
  // setState during render) طالما بيحصل مرة واحدة وشرطي — وبيبقى أرخص
  // وأوضح من effect منفصل.
  if (showGiftNudge !== prevShowGiftNudge) {
    setPrevShowGiftNudge(showGiftNudge)
    if (showGiftNudge) {
      const firstIncomplete = gifts.findIndex((g, i) => i < totalGiftSlots && !g?.variantId)
      const idx = firstIncomplete === -1 ? 0 : firstIncomplete
      if (openSlot !== idx) setOpenSlot(idx)
    }
  }

  // ─── Stock-aware gift picker ─────────────────────────────────────────
  // availableGiftVariants.stockQuantity هو المخزون الخام (سنابشوت وقت الـ fetch) —
  // مش كافي لوحده لأن نفس الـ variant ممكن يبقى محجوز جزئيًا من:
  //   1) القطعة المدفوعة اللي في الكارت أصلاً (paidItems)
  //   2) أي slot هدية تاني مختار نفس الـ variant ده (مثلاً العميل اختار Black/L
  //      للهدية 1 والهدية 2 مع بعض)
  // getRemainingStock بتحسب المتبقي الفعلي لـ slot معين (باستثناء حجز الـ slot
  // نفسه عشان لو العميل بيعدّل اختياره لنفس الـ slot ده، مايتحجزش ضد نفسه).
  const getRemainingStock = (variantId: string, excludeSlotIdx: number) => {
    const variant = availableGiftVariants.find((v) => v.variantId === variantId)
    if (!variant) return 0
    const reservedByCart = paidItems.find((i) => i.variantId === variantId)?.quantity ?? 0
    const reservedByOtherGiftSlots = gifts.reduce(
      (count, g, i) => (i !== excludeSlotIdx && g?.variantId === variantId ? count + 1 : count),
      0
    )
    return variant.stockQuantity - reservedByCart - reservedByOtherGiftSlots
  }

  const handleQuickFill = () => {
    const first = gifts[0]
    if (!first?.color) return
    const variant = availableGiftVariants.find((v) => v.color === first.color && v.size === first.size)
    if (!variant) return
    // كام قطعة متبقية فعلاً من نفس الـ variant ده بعد ما نطرح القطعة اللي الهدية
    // الأولى أصلاً حاجزاها (excludeSlotIdx: 0 عشان منحسبشش حجزها ضد نفسها)
    let remaining = getRemainingStock(variant.variantId, 0)
    for (let i = 1; i < totalGiftSlots; i++) {
      if (remaining <= 0) break
      setGift(i, {
        variantId: variant.variantId,
        productName: variant.productName,
        color: first.color,
        size: first.size,
        imageUrl: gifts[0]?.imageUrl,
      })
      remaining -= 1
    }
  }

  return (
    <div className={`bundle-box ${eligibleNow ? "eligible" : ""}`}>
      {/* ── عرض واحد (Buy 1 Get 1): رسالة واضحة بدل pills/progress bar متصممين لعرضين ── */}
      {sortedTiers.length === 1 ? (
        <p style={{ fontSize: "11px", letterSpacing: "0.05em", color: eligibleNow ? ACCENT : "rgba(240,237,230,0.75)", margin: "0 0 4px", fontWeight: eligibleNow ? 700 : 400 }}>
          🎁 Buy 1, Get 1 Free — any color, any size
        </p>
      ) : (
        <div className="bundle-tier-pills">
          {sortedTiers.map((t) => {
            const reached = currentCartQuantity >= t.triggerQuantity
            const isCurrentBest = eligibleNow?.triggerQuantity === t.triggerQuantity
            return (
              <span key={t.triggerQuantity} className={`bundle-tier-pill ${isCurrentBest ? "active" : reached ? "reached" : ""}`}>
                {reached ? "✓ " : ""}Buy {t.triggerQuantity} Get {t.freeQuantity} Free
              </span>
            )
          })}
        </div>
      )}

      {/* رسالة الحالة الحالية — بتتخفي مع عرض واحد لأن الرسالة الفوقانية (Buy 1 Get 1 Free) كفاية، ومنعرضش تكرار */}
      {sortedTiers.length > 1 && nextTier ? (
        <p style={{ fontSize: "10px", letterSpacing: "0.05em", color: "rgba(240,237,230,0.6)", margin: 0 }}>
          🎁 Add <span style={{ color: ACCENT, fontWeight: 700 }}>{nextTier.triggerQuantity - currentCartQuantity}</span> more piece{nextTier.triggerQuantity - currentCartQuantity > 1 ? "s" : ""} to unlock <span style={{ color: ACCENT }}>Buy {nextTier.triggerQuantity} Get {nextTier.freeQuantity} Free</span>
        </p>
      ) : sortedTiers.length > 1 && eligibleNow ? (
        <p style={{ fontSize: "10px", letterSpacing: "0.05em", color: ACCENT, margin: 0 }}>
          🎉 Unlocked — pick your {eligibleNow.freeQuantity} free piece{eligibleNow.freeQuantity > 1 ? "s" : ""} below
        </p>
      ) : null}

      {/* بار موحّد — لعرض واحد بيبان خط تقدم بسيط لحد أول (وبس) marker، بدل بار متعدد المراحل */}
      <div className="tier-progress">
        <div className="tier-progress-track">
          <div className="tier-progress-fill" style={{ width: `${fillPercent}%` }} />
          {sortedTiers.map((t) => {
            const reached = currentCartQuantity >= t.triggerQuantity
            const leftPct = (t.triggerQuantity / maxTrigger) * 100
            return (
              <div key={t.triggerQuantity}>
                <div
                  className={`tier-progress-marker ${reached ? "reached" : ""}`}
                  style={{ left: `${leftPct}%` }}
                />
                {sortedTiers.length > 1 && (
                  <span className={`tier-progress-marker-label ${reached ? "reached" : ""}`} style={{ left: `${leftPct}%` }}>
                    {t.triggerQuantity}pc
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {eligibleNow && showGiftNudge && completedGifts < totalGiftSlots && (
        <div className="gift-nudge" role="status">
          <span style={{ fontSize: "13px", lineHeight: 1 }}>🎁</span>
          <span>
            Almost there — pick your free gift{totalGiftSlots > 1 ? "s" : ""} below to continue
          </span>
        </div>
      )}

      {eligibleNow && (
        <div className="gift-picker" style={{ marginTop: "22px" }}>
          <div className="gift-picker-summary">
            <span className="gift-picker-count">
              {completedGifts} / {totalGiftSlots} gifts selected
            </span>
            {totalGiftSlots > 1 && (
              <button
                type="button"
                className="gift-quick-fill-btn"
                onClick={handleQuickFill}
                disabled={!gifts[0]?.color || loadingGiftVariants}
                title={!gifts[0]?.color ? "Pick gift 1 first" : undefined}
              >
                Same as gift 1 for all
              </button>
            )}
          </div>

          {loadingGiftVariants ? (
            <p style={{ fontSize: "9px", color: "rgba(240,237,230,0.3)" }}>Loading options...</p>
          ) : (
            Array.from({ length: totalGiftSlots }).map((_, idx) => {
              const currentGift = gifts[idx]
              const colorOptions = colorsList.filter((c) => availableGiftVariants.some((v) => v.color === c))
              // مقاسات متاحة فعلاً للـ slot ده دلوقتي — مش سنابشوت ثابت زي قبل كده، دلوقتي
              // بتطرح المحجوز من الكارت + باقي slots الهدايا التانية
              const sizeOptionsForColor = currentGift?.color
                ? availableGiftVariants
                    .filter((v) => v.color === currentGift.color && getRemainingStock(v.variantId, idx) > 0)
                    .map((v) => v.size)
                : []
              const colorHasRemainingStock = (c: string) =>
                availableGiftVariants.some((v) => v.color === c && getRemainingStock(v.variantId, idx) > 0)
              const isDone = !!currentGift?.variantId
              const isOpen = openSlot === idx
              const summaryLabel = isDone
                ? `${currentGift.color.charAt(0) + currentGift.color.slice(1).toLowerCase()} / ${currentGift.size}`
                : "Tap to choose"

              return (
                <div key={idx} className="gift-slot">
                  <button
                    type="button"
                    className="gift-slot-header"
                    onClick={() => setOpenSlot(isOpen ? null : idx)}
                  >
                    <span className={`gift-slot-check ${isDone ? "check-pop done" : ""}`}>
                      {isDone && <span style={{ fontSize: "8px", color: "#080808", lineHeight: 1 }}>✓</span>}
                    </span>
                    <span className="gift-slot-label">
                      {totalGiftSlots > 1 ? `Free Gift ${idx + 1}` : "Your Free Gift"}
                    </span>
                    <span className={`gift-slot-value ${isDone ? "done" : ""}`}>{summaryLabel}</span>
                    <svg className={`gift-slot-chevron ${isOpen ? "open" : ""}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>

                  {isOpen && (
                    <div className="gift-slot-body">
                      <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
                        <div>
                          <p style={{ fontSize: "8px", letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(240,237,230,0.9)", marginBottom: "7px" }}>
                            Color
                          </p>
                          <div style={{ display: "flex", gap: "8px" }}>
                            {colorOptions.map((c) => {
                              const isSelected = currentGift?.color === c
                              const isOutOfStockForSlot = !isSelected && !colorHasRemainingStock(c)
                              return (
                                <button
                                  key={c}
                                  className={`gift-swatch ${isOutOfStockForSlot ? "gift-swatch-oos" : ""}`}
                                  disabled={isOutOfStockForSlot}
                                  title={isOutOfStockForSlot ? "Out of stock" : c.charAt(0) + c.slice(1).toLowerCase()}
                                  onClick={() => {
                                    if (isOutOfStockForSlot) return
                                    const firstAvailable = availableGiftVariants.find((v) => v.color === c && getRemainingStock(v.variantId, idx) > 0)
                                    const giftImages = colorImages[c] || colorImages.BLACK
                                    setGift(idx, {
                                      variantId: firstAvailable?.variantId || "",
                                      productName: firstAvailable?.productName || "Oversize T-Shirt",
                                      color: c,
                                      size: firstAvailable?.size || "",
                                      imageUrl: giftImages[0],
                                    })
                                  }}
                                  aria-label={c}
                                  style={{
                                    background: SWATCH_COLORS[c],
                                    border: isSelected ? `2px solid ${ACCENT}` : "1px solid rgba(240,237,230,0.2)",
                                    boxShadow: isSelected ? "0 0 0 3px rgba(200,240,79,0.15)" : "none",
                                    cursor: isOutOfStockForSlot ? "not-allowed" : "pointer",
                                    opacity: isOutOfStockForSlot ? 0.35 : 1,
                                  }}
                                >
                                  {isSelected && (
                                    <span style={{
                                      position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                                      color: c === "WHITE" || c === "BEIGE" ? "#080808" : "#f0ede6", fontSize: "11px",
                                    }}>✓</span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        <div>
                          <p style={{ fontSize: "8px", letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(240,237,230,0.9)", marginBottom: "7px" }}>
                            Size
                          </p>
                          <div style={{ display: "flex", gap: "6px" }}>
                            {giftSizes.map((s) => {
                              const colorPicked = !!currentGift?.color
                              const isOutOfStock = colorPicked && !sizeOptionsForColor.includes(s)
                              const isSelected = currentGift?.size === s
                              const disabled = !colorPicked || isOutOfStock
                              return (
                                <button
                                  key={s}
                                  className={`gift-size-btn ${isOutOfStock ? "size-btn-oos" : ""}`}
                                  disabled={disabled}
                                  title={isOutOfStock ? "Out of stock" : undefined}
                                  onClick={() => {
                                    const variant = availableGiftVariants.find((v) => v.color === currentGift?.color && v.size === s)
                                    if (currentGift) setGift(idx, { ...currentGift, variantId: variant?.variantId || "", size: s })
                                  }}
                                  style={{
                                    cursor: disabled ? "not-allowed" : "pointer",
                                    background: isSelected ? ACCENT : "transparent",
                                    color: isOutOfStock ? "rgba(240,237,230,0.4)" : !colorPicked ? "rgba(240,237,230,0.35)" : isSelected ? "#080808" : "#f0ede6",
                                    borderColor: isSelected ? ACCENT : "rgba(240,237,230,0.3)",
                                  }}
                                >
                                  {s}
                                </button>
                              )
                            })}
                          </div>
                          {!currentGift?.color && (
                            <p style={{ fontSize: "8px", color: "rgba(240,237,230,0.4)", marginTop: "7px", letterSpacing: "0.02em" }}>
                              Pick a color first
                            </p>
                          )}
                          {currentGift?.color && (() => {
                            const outOfStockSizes = giftSizes.filter((s) => !sizeOptionsForColor.includes(s))
                            if (outOfStockSizes.length === 0) return null
                            return (
                              <p style={{ fontSize: "9.5px", letterSpacing: "0.02em", color: "rgba(240,237,230,0.8)", marginTop: "8px" }}>
                                Out of stock: <span style={{ color: "#f0ede6", fontWeight: 700 }}>{outOfStockSizes.join(", ")}</span>
                              </p>
                            )
                          })()}
                        </div>
                      </div>

                      {isDone && (
                        <p style={{ fontSize: "8px", letterSpacing: "0.04em", color: ACCENT, marginTop: "12px" }}>
                          ✓ Ready — added free to your order
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Other colors banner — كل لون منتج منفصل في الداتابيز (مش variant واحد).
// الـ banner ده بيوضح للعميل إن اللون تاني = منتج تاني، ويدّيله طريقة سريعة
// يوصل بيها لصفحة اللون اللي عايزه من غير ما يدور تحت في "You Might Also Like".
// ─────────────────────────────────────────────────────────────────────────

const SWATCH_COLOR_HEX: Record<string, string> = {
  BLACK: "#1a1a1a",
  WHITE: "#f0ede6",
  GREY:  "#8a8a85",
  BEIGE: "#d8c8a8",
  OLIVE: "#55583a",
}

function OtherColorsBanner({
  currentColor,
  currentGroup,
  suggestedProducts,
}: {
  currentColor: string
  currentGroup: string | null
  suggestedProducts: SuggestedProduct[]
}) {
  // نفس المنتج (Oversize T-Shirt) بألوان تانية بس — suggestedProducts أصلاً مفلترة من السيرفر (mysweatpants
  // مستبعدة في getSuggestedProducts)، فاللي تاني بس هو استبعاد نفس اللون الحالي
  const otherColorProducts = suggestedProducts.filter(
    (p) =>
      currentGroup !== null &&
      p.colorGroup === currentGroup &&
      (p.variants?.[0]?.color || "BLACK") !== currentColor
  )

  if (otherColorProducts.length === 0) return null

  return (
    <div className="other-colors-banner">
      <span className="other-colors-label">Also available in</span>
      <div className="other-colors-swatches">
        {otherColorProducts.map((p) => {
          const color = p.variants?.[0]?.color || "BLACK"
          const colorLabel = color.charAt(0) + color.slice(1).toLowerCase()
          return (
            <Link
              href={`/products/${p.id}`}
              key={p.id}
              className="other-colors-swatch-link"
              aria-label={`View ${colorLabel} colorway`}
              title={colorLabel}
            >
              <span
                className="other-colors-swatch"
                style={{
                  background: SWATCH_COLOR_HEX[color],
                  border: color === "WHITE" ? "1px solid rgba(240,237,230,0.3)" : "1px solid rgba(240,237,230,0.15)",
                }}
              />
              <span className="other-colors-swatch-name">{colorLabel}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Shipping info banner — replaces the promo banner at top of product page
// ─────────────────────────────────────────────────────────────────────────

function ShippingInfoBanner() {
  return (
    <div className="shipping-info-banner">
      <div className="shipping-info-row">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="1" y="6" width="14" height="11"/><path d="M15 9h4l3 3v5h-7z"/><circle cx="6" cy="19" r="2"/><circle cx="17.5" cy="19" r="2"/>
        </svg>
        <span className="shipping-info-text">Estimated delivery: <strong> 2-5 business days</strong></span>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Product info accordion — Description / Shipping & Returns / Return Policies
// ─────────────────────────────────────────────────────────────────────────

// description: وصف المنتج من الداتابيز. لو null أو فاضي (التيشيرتات) بتظهر قايمة التيشيرت القديمة (Material / Fit / Construction)
function ProductInfoTabs({ description }: { description: string | null }) {
  const [openSection, setOpenSection] = useState<string | null>(null)

  const toggle = (key: string) => setOpenSection((prev) => (prev === key ? null : key))

  const sections = [
    {
      key: "description",
      title: "Description",
      content: description?.trim() ? (
        <span style={{ whiteSpace: "pre-line" }}>{description.trim()}</span>
      ) : (
        <>
          <strong>Material:</strong> 100% Premium Interlock Cotton<br />
          <strong>Fit:</strong> Relaxed Oversized Boxy Fit<br />
          <strong>Construction:</strong> Double-Sided Interlock Fabric<br />
          <strong>Designed &amp; Made in:</strong> Cairo, Egypt
        </>
      ),
    },
    {
      key: "shipping",
      title: "Shipping and Returns",
      content: (
        <>
          shiping all over Egypt. Orders are processed within 24 hours and delivered within 2-5 business days. Delivery estimates may vary due to holidays, weather, or courier delays.
          <br /><br />
          To be eligible for a return or exchange, items must be unused, unwashed, and with all original tags attached. Manufacturing defects or incorrectly shipped items are handled entirely at 2Z&apos;s expense.
        </>
      ),
    },
    {
      key: "returns",
      title: "Return Policies",
      content: (
        <>
          You retain all rights granted under the Egyptian Consumer Protection Law. Returns and exchanges are accepted on unused, unwashed items with original tags attached.
          <br /><br />
          If an item arrives defective or incorrect, contact us at <strong>2z.eg2004@gmail.com</strong> and we&apos;ll handle the return at our own expense after verification.
        </>
      ),
    },
  ]

  return (
    <div className="info-accordion">
      {sections.map((s) => {
        const isOpen = openSection === s.key
        return (
          <div key={s.key} className="info-accordion-item">
            <button className="info-accordion-header" onClick={() => toggle(s.key)}>
              <span>{s.title}</span>
              <span className={`info-accordion-icon ${isOpen ? "open" : ""}`}>{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen && (
              <div className="info-accordion-body">
                {s.content}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
