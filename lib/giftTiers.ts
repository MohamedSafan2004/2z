// المصدر الوحيد لتعريف عروض الهدايا (Buy X Get Y Free) في الفرونت إند —
// product page, cart, checkout لازم ياخدوا منه بدل ما كل صفحة تكرر
// الأرقام بنفسها. كان فيه باج حقيقي حصل بالظبط بسبب التكرار ده: صفحة
// الـ Cart كانت لسه شايلة صيغة قديمة (Buy 2 Get 1 / Buy 3 Get 2) بعد ما
// العروض اتغيرت لـ Buy 2 Get 3 / Buy 3 Get 5 في صفحة المنتج، فكانت بتمسح
// هدايا العميل بمجرد ما يوصل الـ Cart لأنها بتحسب "عدد الهدايا المستحقة"
// غلط.
//
// لازم يتطابق دايمًا مع الـ Promotion rows الفعّالة (isActive: true) في
// الداتابيز — شوف prisma/seed-promotions.ts. لو غيّرت هنا لازم تغيّر
// هناك كمان (والعكس)، والسيرفر (lib/promotions.ts → getEligiblePromotion)
// هو المصدر الحقيقي النهائي وقت إنشاء الأوردر على أي حال — القيم هنا
// بس للـ UI/preview قبل ما الطلب يتبعت.

// ── Kill switch لعرض الهدايا (Buy 1 Get 1 Free) ──────────────────────────
// false = العرض معطّل بالكامل: مفيش gift picker ولا bundle box في صفحة المنتج،
// ولا اختيار هدية في الكارت، ولا هدايا في الـ checkout، والسيرفر
// (lib/promotions.ts) كمان بيتجاهل العرض حتى لو الـ Promotion row لسه
// isActive: true في الداتابيز — يعني مفيش أي احتمال إن الواجهة تخفيه والسيرفر
// يطلب هدية فالأوردر يفشل.
// لإرجاع العرض: غيّر القيمة دي لـ true وبس — الكود كله تحتها لسه موجود زي ما هو.
export const GIFT_PROMO_ENABLED: boolean = false

export interface GiftTier {
  triggerQuantity: number
  freeQuantity: number
}

// تعريف العرض نفسه (Buy 1 Get 1) — محفوظ هنا كامل حتى وهو معطّل
const ALL_GIFT_TIERS: GiftTier[] = [
  { triggerQuantity: 1, freeQuantity: 1 },
]

export const GIFT_TIERS: GiftTier[] = (GIFT_PROMO_ENABLED ? ALL_GIFT_TIERS : []).sort(
  (a, b) => b.triggerQuantity - a.triggerQuantity
)

/** أعلى تير مستحق حاليًا (تيرد مش تراكمي — الأعلى بس اللي العميل وصله) */
export function getEligibleGiftTier(paidQuantity: number): GiftTier | null {
  return GIFT_TIERS.find((t) => paidQuantity >= t.triggerQuantity) ?? null
}

/** أقرب تير جاي لسه معملوش unlock */
export function getNextGiftTier(paidQuantity: number): GiftTier | null {
  return GIFT_TIERS.slice()
    .sort((a, b) => a.triggerQuantity - b.triggerQuantity)
    .find((t) => t.triggerQuantity > paidQuantity) ?? null
}

/**
 * بيتحقق إن العميل اختار كل الهدايا المستحقة له فعلاً (كل الـ slots معبأة
 * بـ variantId حقيقي) قبل ما نسمحله يكمل لأي checkout flow (Buy It Now،
 * Proceed to Checkout، إلخ). بيرجع true لو مفيش عرض مستحق أصلاً (مفيش حاجة
 * تتمنع بسببها)، أو لو العرض مستحق والهدايا كلها متختارة.
 */
export function areGiftsComplete(paidQuantity: number, gifts: { variantId?: string }[]): boolean {
  const tier = getEligibleGiftTier(paidQuantity)
  if (!tier) return true
  const completed = gifts.filter((g) => g?.variantId).length
  return completed >= tier.freeQuantity
}
