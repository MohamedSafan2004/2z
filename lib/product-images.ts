// بيختار صورة الغلاف (اللي بتظهر على كارت المنتج) من جدول ProductImage.
// الصور لازم تتجاب من الـ query مرتبة بالـ position (الأولى الأول).
// بيرجع null لو المنتج ملوش صور في الجدول — وقتها الصفحة بترجع للـ colorImages
// القديم (التيشيرتات كلها كده دلوقتي، فمفيش حاجة فيها بتتغيّر).
type ImageRow = { color: string | null; url: string }

export function getCoverImage(images: ImageRow[] | undefined, color?: string): string | null {
  if (!images || images.length === 0) return null

  // أول صورة مخصوصة للون ده (للمنتج متعدد الألوان زي السويت بانتس)
  const forColor = color ? images.find((img) => img.color === color) : undefined
  // وإلا أول صورة عامة للمنتج كله (color = null)
  const general = images.find((img) => img.color === null)

  return (forColor ?? general ?? images[0]).url
}
