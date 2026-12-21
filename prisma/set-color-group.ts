import * as dotenv from "dotenv"
dotenv.config()

import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"

// بيحط colorGroup = "oversize-tee" على تيشيرتات الصيف الأربعة عشان الـ banner
// "Also available in" يفضل شغّال بينهم. بيشتغل على الأسماء اللي بتبدأ بـ
// "Oversize T-Shirt" بس، ومبيلمسش أي منتج تاني. آمن تشغّله أكتر من مرة.
const GROUP = "oversize-tee"
const NAME_PREFIX = "Oversize T-Shirt"

async function main() {
  const pool = new Pool({ connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  const result = await prisma.product.updateMany({
    where: { name: { startsWith: NAME_PREFIX } },
    data: { colorGroup: GROUP },
  })

  console.log(`✓ اتحدّث ${result.count} منتج → colorGroup = "${GROUP}"`)

  const check = await prisma.product.findMany({
    where: { colorGroup: GROUP },
    select: { name: true, colorGroup: true },
    orderBy: { name: "asc" },
  })
  for (const p of check) console.log(`  - ${p.name}`)

  await prisma.$disconnect()
  await pool.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
