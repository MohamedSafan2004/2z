import * as dotenv from "dotenv"
dotenv.config()

import { v2 as cloudinary } from "cloudinary"
import * as path from "path"

cloudinary.config(true)

// صورة الـ Winter Collection teaser (الكولاج) — بتتستخدم في components/home/ComingSoonTeaser.tsx
// الرابط النهائي: https://res.cloudinary.com/ghetnovd/image/upload/2z-store/winter-drop.jpg
const IMAGES_FOLDER = "D:\\2Z"
const FILENAME = "coming-soon.jpeg"
const PUBLIC_ID = "winter-drop"

async function main() {
  const filePath = path.join(IMAGES_FOLDER, FILENAME)
  console.log(`📤 برفع ${filePath} ...`)

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: "2z-store",
      public_id: PUBLIC_ID,
      overwrite: true,
      invalidate: true,
      resource_type: "image",
    })

    console.log(`✓ نجح الرفع → ${result.secure_url}`)
    console.log(`  public_id: ${result.public_id}`)
    console.log(`  size: ${result.width}x${result.height}`)
    console.log(`  bytes: ${result.bytes}`)

    if (result.width !== 1254 || result.height !== 1254) {
      console.log("⚠️  المقاس مش 1254×1254 — لازم تعدّل أرقام CELLS في ComingSoonTeaser.tsx عشان التقطيع يظبط")
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`✗ فشل الرفع: ${message}`)
  }
}

main().catch(console.error)
