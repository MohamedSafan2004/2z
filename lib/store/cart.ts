import { create } from "zustand"
import { persist } from "zustand/middleware"

const MAX_QUANTITY = 99
const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

interface CartItem {
  variantId: string
  productName: string
  price: number
  originalPrice?: number // سعر قبل الخصم — للعرض بس، الحساب الحقيقي دايمًا على price
  color: string
  colorLabel?: string // اسم اللون اللي بيظهر للعميل (مثل "اسود محجر") — اختياري، الكارت القديم المحفوظ مفيهوش
  size: string
  quantity: number
  image?: string
  imageUrl?: string
}

interface GiftItem {
  variantId: string
  productName: string
  color: string
  size: string
  image?: string
  imageUrl?: string
}

interface CartStore {
  items: CartItem[]
  gifts: GiftItem[]
  expiresAt: number | null
  addItem: (item: CartItem) => void
  removeItem: (variantId: string) => void
  updateQuantity: (variantId: string, quantity: number) => void
  clearCart: () => void
  total: () => number
  paidQuantity: () => number
  savings: () => number
  syncPrices: (prices: Record<string, { price: number; originalPrice: number | null }>) => void

  // ─── Gift selection ───────────────────────────────────────────────────────
  setGift: (index: number, gift: GiftItem) => void
  removeGift: (index: number) => void
  clearGifts: () => void
}

const freshExpiry = () => Date.now() + CART_TTL_MS

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      gifts: [],
      expiresAt: null,

      addItem: (item) => {
        const items = get().items
        const existing = items.find((i) => i.variantId === item.variantId)

        if (existing) {
          set({
            items: items.map((i) =>
              i.variantId === item.variantId
                ? { ...i, quantity: Math.min(i.quantity + item.quantity, MAX_QUANTITY) }
                : i
            ),
            expiresAt: freshExpiry(),
          })
        } else {
          set({
            items: [...items, { ...item, quantity: Math.min(item.quantity, MAX_QUANTITY) }],
            expiresAt: freshExpiry(),
          })
        }
      },

      removeItem: (variantId) => {
        set({ items: get().items.filter((i) => i.variantId !== variantId) })
      },

      updateQuantity: (variantId, quantity) => {
        if (quantity === 0) {
          get().removeItem(variantId)
          return
        }
        const clamped = Math.min(quantity, MAX_QUANTITY)
        set({
          items: get().items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: clamped } : i
          ),
          expiresAt: freshExpiry(),
        })
      },

      clearCart: () => set({ items: [], gifts: [], expiresAt: null }),

      total: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),

      paidQuantity: () =>
        get().items.reduce((sum, i) => sum + i.quantity, 0),

      // إجمالي التوفير من الخصم على المنتجات (للعرض بس — total() هو اللي بيتدفع فعليًا ومش متأثر)
      savings: () =>
        get().items.reduce(
          (sum, i) => sum + Math.max(0, (i.originalPrice ?? i.price) - i.price) * i.quantity,
          0
        ),

      // بيحدّث أسعار الكارت المحفوظة بأسعار الداتابيز الحالية — عشان اللي العميل شايفه
      // في الكارت/الشيك أوت يطابق اللي السيرفر هيحسبه بالظبط (حتى لو السعر اتغير بعد ما ضاف القطعة)
      syncPrices: (prices) => {
        let changed = false
        const next = get().items.map((i) => {
          const p = prices[i.variantId]
          if (!p) return i
          const orig = p.originalPrice ?? undefined
          if (i.price === p.price && i.originalPrice === orig) return i
          changed = true
          return { ...i, price: p.price, originalPrice: orig }
        })
        if (changed) set({ items: next })
      },

      // ─── Gift selection ───────────────────────────────────────────────────
      // index: ترتيب الهدية (0 للهدية الأولى، 1 للتانية لو عرض buy3get2)
      setGift: (index, gift) => {
        const gifts = [...get().gifts]
        gifts[index] = gift
        set({ gifts })
      },

      removeGift: (index) => {
        const gifts = [...get().gifts]
        gifts.splice(index, 1)
        set({ gifts })
      },

      clearGifts: () => set({ gifts: [] }),
    }),
    {
      name: "cart-storage",
      onRehydrateStorage: () => (state) => {
        // لو الكارت عدى عليه أكتر من 7 أيام من آخر تعديل، امسحه أوتوماتيك
        if (state && state.expiresAt && Date.now() > state.expiresAt) {
          state.items = []
          state.gifts = []
          state.expiresAt = null
        }
      },
    }
  )
)