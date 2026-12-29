import { revalidatePath } from "next/cache"

// بيمسح كاش صفحات المتجر (الهوم + قايمة المنتجات + صفحة المنتج) فورًا — بيتنادى
// بعد أي حاجة بتغيّر الستوك أو السعر أو حالة المنتج (أوردر جديد، إلغاء أوردر،
// تعديل أوردر من الأدمن، تعديل منتج/variant). من غيره الصفحات كانت بتستنى
// لحد ما الـ revalidate يخلص (3600 ثانية) عشان "Sold Out" أو السعر الجديد يبان.
//
// مقصود إنه مبيرميش error أبدًا: لو الـ revalidate فشل لأي سبب، الأوردر أو
// التعديل اللي قبله لازم يكمل عادي — أسوأ حالة إن الكاش يتحدث بعد الـ
// revalidate بتاع الصفحة نفسها.
export function revalidateStorefront() {
  try {
    revalidatePath("/")
    revalidatePath("/products")
    revalidatePath("/products/[id]", "page")
  } catch (error) {
    console.error("revalidateStorefront failed:", error instanceof Error ? error.message : error)
  }
}
