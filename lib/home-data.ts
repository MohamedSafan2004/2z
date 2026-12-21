import { cache } from "react"
import { db } from "@/lib/db"
import { getCoverImage } from "@/lib/product-images"

export const colorImages: Record<string, string> = {
  BLACK: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-black.jpg",
  WHITE: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-white.jpg",
  GREY:  "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-grey.jpg",
  BEIGE: "https://res.cloudinary.com/ghetnovd/image/upload/2z-store/tee-beige.jpg",
}

export function optimizeCloudinaryUrl(url: string, width: number): string {
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`)
}

// كولكشن الشتا = كاتيجوري السويتشيرت + السويت بانتس. أي حاجة تانية = كولكشن الصيف (التيشيرتات).
// الترتيب هنا هو ترتيب ظهور الشتا في السبوت لايت: سويتشيرتات الأول وبعدها البنطلون.
const WINTER_CATEGORY_RANK: Record<string, number> = {
  sweatshirts: 0,
  sweatpants: 1,
}

function isWinterProduct(p: { category: { slug: string } | null }): boolean {
  return (p.category?.slug ?? "") in WINTER_CATEGORY_RANK
}

// query واحد مشترك بين Winter Spotlight وNew In وBest Sellers — React cache()
// بتخليه يتنفذ مرة واحدة بس لكل request/regeneration والكل ياخد نفس النتيجة.
// مرتّب الأحدث الأول. coverImage = أول صورة من جدول ProductImage (الخاصة بلون المنتج
// الأول لو فيه)، وإلا صورة اللون القديمة (التيشيرتات).
const getActiveProducts = cache(async () => {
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
  })

  return products.map((p) => {
    const color = p.variants?.[0]?.color ?? "BLACK"
    return {
      ...p,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
      coverImage: getCoverImage(p.images, color) ?? colorImages[color] ?? null,
    }
  })
})

// السبوت لايت في الهوم — منتجات الشتا (سويتشيرتات الأول وبعدها السويت بانتس)
export async function getWinterProducts() {
  const products = await getActiveProducts()
  return products
    .filter(isWinterProduct)
    .sort(
      (a, b) =>
        (WINTER_CATEGORY_RANK[a.category?.slug ?? ""] ?? 99) -
        (WINTER_CATEGORY_RANK[b.category?.slug ?? ""] ?? 99),
    )
}

// New In (كولكشن الصيف) — أحدث 4 تيشيرتات
export async function getFeaturedProducts() {
  const products = await getActiveProducts()
  return products.filter((p) => !isWinterProduct(p)).slice(0, 4)
}

// Best Sellers — التيشيرت الأسود والأبيض تحديدًا (أكتر 2 لون مبيعًا)
// بندور من الأقدم للأحدث: الأول كان الترتيب هنا غير محدد (من غير orderBy)،
// فلما نضيف منتجات جديدة بنفس الألوان ميتغيّرش اللي بيتعرض كـ Best Seller.
// الشتا مستبعد — Best Sellers دايمًا من كولكشن الصيف.
export async function getBestSellers() {
  const products = await getActiveProducts()
  const oldestFirst = products.filter((p) => !isWinterProduct(p)).reverse()

  const black = oldestFirst.find((p) => p.variants?.some((v) => v.color === "BLACK"))
  const white = oldestFirst.find((p) => p.variants?.some((v) => v.color === "WHITE"))

  return [black, white].filter((p): p is NonNullable<typeof p> => Boolean(p))
}
