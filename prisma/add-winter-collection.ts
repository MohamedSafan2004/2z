import * as dotenv from "dotenv";
dotenv.config();

import { PrismaClient, Size } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const COLOR_CODES = { BLACK: "B", WHITE: "W", OLIVE: "OL" } as const;
type WinterColor = keyof typeof COLOR_CODES;

const SIZES: Size[] = ["L", "XL", "XXL"];

const WINTER = [
  {
    category: { name: "Sweatshirts", slug: "sweatshirts" },
    products: [
      {
        name: "Printed Sweatshirt — Black",
        description: "Placeholder — description coming soon.",
        price: 1000,
        skuPrefix: "2Z-SWS",
        colors: ["BLACK"] as WinterColor[],
      },
      {
        name: "Printed Sweatshirt — Olive",
        description: "Placeholder — description coming soon.",
        price: 1000,
        skuPrefix: "2Z-SWS",
        colors: ["OLIVE"] as WinterColor[],
      },
    ],
  },
  {
    category: { name: "Sweatpants", slug: "sweatpants" },
    products: [
      {
        name: "Sweatpants",
        description: "Placeholder — description coming soon.",
        price: 800,
        skuPrefix: "2Z-SWP",
        colors: ["BLACK", "WHITE"] as WinterColor[],
      },
    ],
  },
];

async function main() {
  const pool = new Pool({
    connectionString: process.env.DIRECT_URL || process.env.DIRECT_DATABASE_URL,
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  for (const group of WINTER) {
    const category = await prisma.category.upsert({
      where: { slug: group.category.slug },
      update: {},
      create: group.category,
    });
    console.log(`\n📁 ${category.name} (${category.slug})`);

    for (const item of group.products) {
      let product = await prisma.product.findFirst({
        where: { name: item.name, categoryId: category.id },
      });

      if (product) {
        console.log(`  = ${item.name} — موجود، متخطي`);
      } else {
        product = await prisma.product.create({
          data: {
            name: item.name,
            description: item.description,
            price: item.price,
            categoryId: category.id,
            isActive: false,
          },
        });
        console.log(`  + ${item.name} — اتعمل (isActive: false)`);
      }

      for (const color of item.colors) {
        for (const size of SIZES) {
          const sku = `${item.skuPrefix}-${COLOR_CODES[color]}-${size}`;
          await prisma.productVariant.upsert({
            where: { sku },
            update: {},
            create: {
              productId: product.id,
              color,
              size,
              sku,
              stockQuantity: 0,
              openingStock: 0,
            },
          });
          console.log(`      ${sku}`);
        }
      }
    }

    const known = group.products.map((p) => p.name);
    const others = await prisma.product.findMany({
      where: { categoryId: category.id, name: { notIn: known } },
      select: { name: true, isActive: true },
    });
    for (const o of others) {
      console.log(
        `  ⚠️  منتج تاني في نفس الكاتيجوري: "${o.name}" (isActive: ${o.isActive})`,
      );
    }
  }

  await prisma.$disconnect();
  await pool.end();
  console.log("\n✓ تمام");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
