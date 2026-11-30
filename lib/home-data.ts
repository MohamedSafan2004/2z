import { cache } from "react"
import { db } from "@/lib/db"

export const colorImages: Record<string, string> = {
  BLACK: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black.jpg",
  WHITE: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white.jpg",
  GREY:  "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey.jpg",
  BEIGE: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige.jpg",
}

export function optimizeCloudinaryUrl(url: string, width: number): string {
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`)
}

// query واحد مشترك بين New In وBest Sellers — كانوا بيعملوا نفس الـ findMany
// مرتين في نفس الـ render. React cache() بتخليه يتنفذ مرة واحدة بس لكل
// request/regeneration والاتنين ياخدوا نفس النتيجة. مرتّب الأحدث الأول.
const getActiveProducts = cache(async () => {
  const products = await db.product.findMany({
    where: { isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      variants: {
        select: { id: true, color: true, size: true, stockQuantity: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return products
    .filter((p) => p.category?.slug !== "sweatpants")
    .map((p) => ({
      ...p,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
    }))
})

export async function getFeaturedProducts() {
  const products = await getActiveProducts()
  return products.slice(0, 4)
}

// Best Sellers — التيشيرت الأسود والأبيض تحديدًا (أكتر 2 لون مبيعًا)
// بندور من الأقدم للأحدث: الأول كان الترتيب هنا غير محدد (من غير orderBy)،
// فلما نضيف منتجات الشتا بنفس الألوان ميتغيّرش اللي بيتعرض كـ Best Seller.
export async function getBestSellers() {
  const products = await getActiveProducts()
  const oldestFirst = [...products].reverse()

  const black = oldestFirst.find((p) => p.variants?.some((v) => v.color === "BLACK"))
  const white = oldestFirst.find((p) => p.variants?.some((v) => v.color === "WHITE"))

  return [black, white].filter((p): p is NonNullable<typeof p> => Boolean(p))
}
