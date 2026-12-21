import * as dotenv from "dotenv"
dotenv.config()

import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"

// بيكتب اسم اللون اللي بيظهر للعميل (colorLabel) على variants السويت بانتس.
// الاسم بيتحدد من أول جزء من الـ SKU: 2Z-SWP-B-… = أسود، 2Z-SWP-W-… = أبيض.
// لتغيير أي اسم عدّله هنا وشغّل السكريبت تاني (آمن تشغّله أكتر من مرة، وبيلمس الـ SKUs دي بس).
const LABELS = [
  { skuPrefix: "2Z-SWP-B-", label: "اسود محجر" },
  { skuPrefix: "2Z-SWP-W-", label: "ابيض محجر" },
]

async function main() {
  const pool = new Pool({ connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  for (const { skuPrefix, label } of LABELS) {
    const result = await prisma.productVariant.updateMany({
      where: { sku: { startsWith: skuPrefix } },
      data: { colorLabel: label },
    })
    console.log(`✓ ${skuPrefix}* → "${label}" (${result.count} variants)`)
  }

  await prisma.$disconnect()
  await pool.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
