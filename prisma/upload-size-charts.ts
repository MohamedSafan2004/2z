import * as dotenv from "dotenv"
dotenv.config()

import { v2 as cloudinary } from "cloudinary"
import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import * as fs from "fs"

cloudinary.config(true)

// بيرفع صورتين السايز تشارت على Cloudinary وبيضيفهم آخر صور كل منتج في الكاتيجوري بتاعته.
// آمن تشغّله أكتر من مرة. لو شغّلت upload-winter-images.ts تاني، شغّل ده بعده.
//
//   npx tsx prisma/upload-size-charts.ts

const CHARTS = [
  { file: "D:\\2Z\\Sweter_Size_chart.png", publicId: "size-chart-sweatshirt", categorySlug: "sweatshirts" },
  { file: "D:\\2Z\\Sweat_Pants_Size_chart.png", publicId: "size-chart-sweatpants", categorySlug: "sweatpants" },
]

// position كبير عشان التشارت يفضل آخر صورة في المعرض ومايبقاش صورة الكارت
const CHART_POSITION = 99

async function main() {
  const missing = CHARTS.filter((c) => !fs.existsSync(c.file))
  if (missing.length > 0) {
    missing.forEach((c) => console.log("✗ الملف مش موجود: " + c.file))
    process.exit(1)
  }

  const pool = new Pool({
    connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL,
  })
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

  try {
    for (const chart of CHARTS) {
      const result = await cloudinary.uploader.upload(chart.file, {
        folder: "2z-store/winter",
        public_id: chart.publicId,
        overwrite: true,
        invalidate: true,
        format: "jpg",
        transformation: [{ quality: 92 }],
      })
      const url = result.secure_url.replace(/\/v\d+\//, "/")
      console.log(`✓ ${url}`)

      const products = await prisma.product.findMany({
        where: { category: { slug: chart.categorySlug } },
        select: { id: true, name: true },
      })

      for (const product of products) {
        await prisma.$transaction([
          prisma.productImage.deleteMany({ where: { productId: product.id, url } }),
          prisma.productImage.create({
            data: { productId: product.id, color: null, url, position: CHART_POSITION },
          }),
        ])
        console.log(`   ✓ اتضاف لـ ${product.name}`)
      }
    }
  } finally {
    await prisma.$disconnect()
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
