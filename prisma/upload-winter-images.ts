import * as dotenv from "dotenv"
dotenv.config()

import { v2 as cloudinary } from "cloudinary"
import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import * as fs from "fs"
import * as path from "path"

cloudinary.config(true)

// ─── Config ────────────────────────────────────────────────────────────────
// سكريبت بيرفع صور كولكشن الشتا من D:\2Z\Winter على Cloudinary (فولدر 2z-store/winter)
// وبعدين يربطها بجدول ProductImage في الداتابيز.
//
// تشغيل:
//   npx tsx prisma/upload-winter-images.ts --dry   ← تشييك بس (ملفات + منتجات) من غير رفع
//   npx tsx prisma/upload-winter-images.ts         ← رفع + ربط فعلي
//
// آمن تشغّله أكتر من مرة: الرفع overwrite، والصور القديمة للمنتج/اللون بتتمسح وتتكتب من جديد.

const IMAGES_FOLDER = "D:\\2Z\\Winter"
const CLOUDINARY_FOLDER = "2z-store/winter"
const DRY_RUN = process.argv.includes("--dry")

type WinterColor = "BLACK" | "WHITE"

interface WinterEntry {
  label: string
  productName: string // لازم يطابق الاسم في الداتابيز بالظبط
  categorySlug: string
  color: WinterColor | null // null = صورة للمنتج كله، وإلا صورة خاصة بلون معيّن
  slug: string // بيتحول لـ public_id: {slug}-1, {slug}-2 ...
  files: string[] // بالترتيب اللي هتظهر بيه في المعرض (الأول = الصورة الرئيسية)
}

const ENTRIES: WinterEntry[] = [
  {
    label: "Sweatshirt — Black",
    productName: "Printed Sweatshirt — Black",
    categorySlug: "sweatshirts",
    color: null,
    slug: "sweatshirt-black",
    files: ["B-switer1.PNG", "B-switer2.PNG", "B-switer3.PNG"],
  },
  {
    label: "Sweatshirt — Olive",
    productName: "Printed Sweatshirt — Olive",
    categorySlug: "sweatshirts",
    color: null,
    slug: "sweatshirt-olive",
    files: ["O-switer1.PNG", "O-switer2.PNG", "O-switer3.PNG"],
  },
  {
    label: "Sweatpants — Black checkered",
    productName: "Sweatpants",
    categorySlug: "sweatpants",
    color: "BLACK",
    slug: "sweatpants-black",
    files: ["B-pant1.PNG", "B-pant2.PNG", "B-pant3.PNG"],
  },
  {
    label: "Sweatpants — White checkered",
    productName: "Sweatpants",
    categorySlug: "sweatpants",
    color: "WHITE",
    slug: "sweatpants-white",
    // انتبه: أسامي الملفات مش متسقة (W-pants1 / W-pant2 / W-pants3) — هي كده فعلاً في الفولدر
    files: ["W-pants1.PNG", "W-pant2.PNG", "W-pants3.PNG"],
  },
]

// بنشيل رقم الـ version من الرابط (زي باقي صور الموقع)
function stripVersion(url: string): string {
  return url.replace(/\/v\d+\//, "/")
}

async function main() {
  console.log(DRY_RUN ? "🔍 Dry run — مفيش رفع ولا كتابة في الداتابيز\n" : "🚀 رفع كولكشن الشتا\n")

  // 1) تأكد إن كل الملفات موجودة قبل أي حاجة
  const missing: string[] = []
  for (const entry of ENTRIES) {
    for (const file of entry.files) {
      const full = path.join(IMAGES_FOLDER, file)
      if (!fs.existsSync(full)) missing.push(full)
    }
  }
  if (missing.length > 0) {
    console.log("✗ ملفات ناقصة:")
    missing.forEach((m) => console.log("   - " + m))
    process.exit(1)
  }
  console.log("✓ كل الـ 12 ملف موجودين")

  const pool = new Pool({
    connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL,
  })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  try {
    // 2) تأكد إن المنتجات موجودة في الداتابيز
    const productIds = new Map<string, string>()
    for (const entry of ENTRIES) {
      const product = await prisma.product.findFirst({
        where: { name: entry.productName, category: { slug: entry.categorySlug } },
        select: { id: true },
      })
      if (!product) {
        console.log(`✗ المنتج مش موجود في الداتابيز: "${entry.productName}" (${entry.categorySlug})`)
        console.log("   شغّل prisma/add-winter-collection.ts الأول، أو راجع الاسم في الداتابيز")
        process.exit(1)
      }
      productIds.set(entry.slug, product.id)
    }
    console.log("✓ كل المنتجات موجودة في الداتابيز\n")

    if (DRY_RUN) {
      for (const entry of ENTRIES) {
        console.log(`• ${entry.label} → ${entry.files.length} صور`)
      }
      console.log("\n✓ التشييك تمام — شغّل من غير --dry عشان يرفع")
      return
    }

    // 3) رفع + ربط
    for (const entry of ENTRIES) {
      console.log(`\n📦 ${entry.label}`)
      const urls: string[] = []
      let failed = false

      for (let i = 0; i < entry.files.length; i++) {
        const file = entry.files[i]
        const filePath = path.join(IMAGES_FOLDER, file)
        const publicId = `${entry.slug}-${i + 1}`

        try {
          const result = await cloudinary.uploader.upload(filePath, {
            folder: CLOUDINARY_FOLDER,
            public_id: publicId,
            overwrite: true,
            invalidate: true,
            resource_type: "image",
            format: "jpg", // الصور PNG تقيلة (~2MB) — بنحولها JPG وقت الرفع
            transformation: [{ quality: 90 }],
          })
          const url = stripVersion(result.secure_url)
          urls.push(url)
          console.log(`   ✓ ${file} → ${url} (${Math.round(result.bytes / 1024)} KB)`)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          console.log(`   ✗ ${file} فشل: ${message}`)
          failed = true
          break
        }
      }

      if (failed) {
        console.log("   ⚠️  اتخطى الربط بالداتابيز للمنتج ده (الرفع ماكملش) — الصور القديمة زي ما هي")
        continue
      }

      const productId = productIds.get(entry.slug)!
      await prisma.$transaction([
        prisma.productImage.deleteMany({ where: { productId, color: entry.color } }),
        prisma.productImage.createMany({
          data: urls.map((url, position) => ({
            productId,
            color: entry.color,
            url,
            position,
          })),
        }),
      ])
      console.log(`   ✓ اتربط ${urls.length} صور بالمنتج (color: ${entry.color ?? "كل المنتج"})`)
    }

    console.log("\n✓ تمام — خلصنا")
  } finally {
    await prisma.$disconnect()
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
