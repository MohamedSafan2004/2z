// بيحسب بيانات الخصم المعروضة (سعر قبل / بعد / نسبة / التوفير) من سعر المنتج وoriginalPrice.
// الحساب الحقيقي للفلوس بيحصل دايمًا على product.price (سيرفر + كارت) — originalPrice هنا للعرض بس.
//
// التيشيرتات (colorGroup "oversize-tee") مستبعدة: سعرها الحالي هو سعرها الطبيعي ومفيش لها
// عرض خصم ظاهر. لو عايز تفعّله عليها بعدين، شيل الشرط ده بس.
export interface SaleInfo {
  price: number
  originalPrice: number
  percentOff: number
  savingsPerPiece: number
}

export function getSaleInfo(product: {
  price: number | string
  originalPrice: number | string | null | undefined
  colorGroup?: string | null
}): SaleInfo | null {
  if (product.colorGroup === "oversize-tee") return null
  if (product.originalPrice === null || product.originalPrice === undefined) return null

  const price = Number(product.price)
  const originalPrice = Number(product.originalPrice)
  if (!Number.isFinite(price) || !Number.isFinite(originalPrice)) return null
  if (originalPrice <= price) return null

  const percentOff = Math.round((1 - price / originalPrice) * 100)
  if (percentOff < 1) return null

  return {
    price,
    originalPrice,
    percentOff,
    savingsPerPiece: originalPrice - price,
  }
}
