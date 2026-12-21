import * as dotenv from "dotenv"
dotenv.config()

import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"

// بيفعّل منتجات الشتا التلاتة (isActive: true) عشان يظهروا في الهوم وصفحة المنتجات.
// مابيغيّرش السعر ولا المخزون ولا الوصف — دول بتظبطهم من الأدمن قبل ما تفعّل.
//
// تشغيل:
//   npx tsx prisma/activate-winter.ts --dry   ← تشييك بس (بيطبع الحالة من غير ما يفعّل)
//   npx tsx prisma/activate-winter.ts         ← تفعيل فعلي
//   npx tsx prisma/activate-winter.ts --off   ← إيقاف (يرجّعهم isActive: false)

const DRY_RUN = process.argv.includes("--dry")
const TURN_OFF = process.argv.includes("--off")

const WINTER_NAMES = [
  { name: "Printed Sweatshirt — Black", categorySlug: "sweatshirts" },
  { name: "Printed Sweatshirt — Olive", categorySlug: "sweatshirts" },
  { name: "Sweatpants", categorySlug: "sweatpants" },
]

async function main() {
  const pool = new Pool({
    connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL,
  })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  try {
    const winterIds: string[] = []

    console.log(DRY_RUN ? "🔍 Dry run\n" : TURN_OFF ? "⏸️  إيقاف منتجات الشتا\n" : "❄️  تفعيل منتجات الشتا\n")

    for (const w of WINTER_NAMES) {
      const product = await prisma.product.findFirst({
        where: { name: w.name, category: { slug: w.categorySlug } },
        include: {
          variants: { select: { stockQuantity: true } },
          images: { select: { id: true } },
        },
      })

      if (!product) {
        console.log(`✗ مش موجود: "${w.name}" — شغّل add-winter-collection.ts الأول`)
        continue
      }

      winterIds.push(product.id)
      const totalStock = product.variants.reduce((sum, v) => sum + v.stockQuantity, 0)
      console.log(`• ${product.name}`)
      console.log(`    السعر: ${Number(product.price)} EGP | الصور: ${product.images.length} | المخزون الكلي: ${totalStock} | isActive الحالي: ${product.isActive}`)

      if (!TURN_OFF) {
        if (product.images.length === 0) console.log("    ⚠️  مفيش صور مربوطة — شغّل upload-winter-images.ts الأول")
        if (totalStock === 0) console.log("    ⚠️  المخزون 0 — هيظهر Sold Out")
        if (product.description?.startsWith("Placeholder")) console.log("    ⚠️  الوصف لسه Placeholder")
      }

      if (!DRY_RUN) {
        await prisma.product.update({
          where: { id: product.id },
          data: { isActive: !TURN_OFF },
        })
      }
    }

    // أي منتج تاني نشط في نفس كاتيجوريز الشتا (مثلاً Placeholder قديم) هيظهر في الشتا — بنحذّر بس ومابنلمسوش
    const strays = await prisma.product.findMany({
      where: {
        isActive: true,
        category: { slug: { in: ["sweatshirts", "sweatpants"] } },
        id: { notIn: winterIds },
      },
      select: { id: true, name: true },
    })
    for (const s of strays) {
      console.log(`\n⚠️  منتج نشط تاني في كاتيجوري الشتا هيظهر في السبوت لايت: "${s.name}" (${s.id}) — لو مش عايزه، عطّله من الأدمن`)
    }

    console.log(
      DRY_RUN
        ? "\n✓ التشييك تمام — مفيش تغيير اتعمل"
        : "\n✓ تمام — الصفحات بتتحدث خلال 5 دقايق (أو مع أي deploy جديد)",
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
