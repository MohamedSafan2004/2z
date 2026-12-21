"use client"

import { useEffect } from "react"
import { useCart } from "@/lib/store/cart"

// بيزامن أسعار الكارت مع الداتابيز لما صفحة الكارت/الشيك أوت تفتح (وكل ما قطع تتضاف/تتشال).
// السيرفر في /api/orders بيحسب دايمًا من سعر الداتابيز الحالي، فالمزامنة دي بتضمن إن الإجمالي
// اللي العميل شايفه = اللي هيتدفع، حتى لو السعر اتغير بعد ما ضاف القطعة للكارت.
export function useCartPriceSync() {
  const variantKey = useCart((s) =>
    s.items
      .map((i) => i.variantId)
      .sort()
      .join(",")
  )
  const syncPrices = useCart((s) => s.syncPrices)

  useEffect(() => {
    if (!variantKey) return
    const controller = new AbortController()

    fetch("/api/products/cart-prices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantIds: variantKey.split(",") }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.prices) syncPrices(data.prices)
      })
      .catch(() => {
        // لو الطلب فشل (شبكة / abort) نسيب الأسعار المحفوظة — السيرفر هو المرجع النهائي وقت الأوردر
      })

    return () => controller.abort()
  }, [variantKey, syncPrices])
}
