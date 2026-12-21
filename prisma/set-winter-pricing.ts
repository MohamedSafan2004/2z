import * as dotenv from "dotenv"
dotenv.config()

import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"

// بيظبط السعر (بعد الخصم) + originalPrice (قبل الخصم) + الوصف لمنتجات الشتا التلاتة.
// مابيلمسش المخزون ولا isActive ولا أي منتج تاني.
//
// تشغيل:
//   npx tsx prisma/set-winter-pricing.ts --dry   ← بيطبع اللي هيتغير من غير ما يكتب
//   npx tsx prisma/set-winter-pricing.ts         ← تطبيق فعلي
//
// price = اللي العميل بيدفعه فعليًا (السيرفر بيحسب منه). originalPrice = للعرض بس (السعر المشطوب).

const DRY_RUN = process.argv.includes("--dry")

const SWEATSHIRT_DESCRIPTION = [
  "Material: Premium Milton Fabric",
  "Fit: Relaxed Oversized Fit",
  "Construction: Ribbed Collar, Cuffs & Hem",
  "Print: Front Graphic Print",
  "Designed & Made in: Cairo, Egypt",
].join("\n")

const SWEATPANTS_DESCRIPTION = [
  "Material: Premium Milton Fabric",
  "Fit: Relaxed Wide-Leg Fit",
  "Construction: Washed All-Over Pattern",
  "Designed & Made in: Cairo, Egypt",
].join("\n")

const WINTER_PRICING = [
  {
    name: "Printed Sweatshirt — Black",
    categorySlug: "sweatshirts",
    price: 899,
    originalPrice: 1000,
    description: SWEATSHIRT_DESCRIPTION,
  },
  {
    name: "Printed Sweatshirt — Olive",
    categorySlug: "sweatshirts",
    price: 899,
    originalPrice: 1000,
    description: SWEATSHIRT_DESCRIPTION,
  },
  {
    name: "Sweatpants",
    categorySlug: "sweatpants",
    price: 949,
    originalPrice: 1100,
    description: SWEATPANTS_DESCRIPTION,
  },
]

async function main() {
  const pool = new Pool({
    connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL,
  })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  try {
    console.log(DRY_RUN ? "🔍 Dry run — مفيش كتابة\n" : "💰 تحديث أسعار ووصف الشتا\n")

    for (const item of WINTER_PRICING) {
      const product = await prisma.product.findFirst({
        where: { name: item.name, category: { slug: item.categorySlug } },
        select: { id: true, price: true, originalPrice: true },
      })

      if (!product) {
        console.log(`✗ مش موجود: "${item.name}"`)
        continue
      }

      const percentOff = Math.round((1 - item.price / item.originalPrice) * 100)
      console.log(`• ${item.name}`)
      console.log(
        `    قبل: price=${Number(product.price)} originalPrice=${product.originalPrice ? Number(product.originalPrice) : "—"}`,
      )
      console.log(
        `    بعد: price=${item.price} originalPrice=${item.originalPrice} (خصم ${percentOff}%، توفير ${item.originalPrice - item.price} EGP)`,
      )

      if (!DRY_RUN) {
        await prisma.product.update({
          where: { id: product.id },
          data: {
            price: item.price,
            originalPrice: item.originalPrice,
            description: item.description,
          },
        })
      }
    }

    console.log(
      DRY_RUN
        ? "\n✓ التشييك تمام — مفيش تغيير اتعمل"
        : "\n✓ تمام — الصفحات بتتحدث خلال 5 دقايق أو مع أي deploy",
    )
  } finally {
    await prisma.$disconnect()
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
