// app/api/products/cart-prices/route.ts
// بيرجّع الأسعار الحالية (من الداتابيز) لمجموعة variants — الكارت والشيك أوت بيستخدموه
// عشان اللي العميل شايفه يطابق اللي السيرفر هيحسبه فعليًا في /api/orders.
// بيانات الأسعار عامة أصلاً (ظاهرة في صفحات المنتجات)، فمفيش حاجة حساسة هنا.
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSaleInfo } from "@/lib/sale"

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json().catch(() => null)
    const raw = body && typeof body === "object" ? (body as { variantIds?: unknown }).variantIds : null
    if (!Array.isArray(raw)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 })
    }

    const variantIds = raw.filter((v): v is string => typeof v === "string").slice(0, 50)
    if (variantIds.length === 0) {
      return NextResponse.json({ prices: {} })
    }

    const variants = await db.productVariant.findMany({
      where: { id: { in: variantIds }, product: { isActive: true } },
      select: {
        id: true,
        product: { select: { price: true, originalPrice: true, colorGroup: true } },
      },
    })

    const prices: Record<string, { price: number; originalPrice: number | null }> = {}
    for (const v of variants) {
      const price = Number(v.product.price)
      const sale = getSaleInfo({
        price,
        originalPrice: v.product.originalPrice ? Number(v.product.originalPrice) : null,
        colorGroup: v.product.colorGroup,
      })
      prices[v.id] = { price, originalPrice: sale ? sale.originalPrice : null }
    }

    return NextResponse.json({ prices }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("Cart prices error:", error instanceof Error ? error.message : error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
