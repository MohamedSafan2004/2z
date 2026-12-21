import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireAdmin } from "@/lib/middleware"
import { parseSeason, seasonWhere } from "@/lib/season"

// Endpoint خفيف مخصوص للأرقام في أعلى صفحة الأدمن (Total, Revenue, عدّ كل status).
// بيستخدم count/groupBy/aggregate بس — من غير items أو user include — عشان يفضل
// سريع حتى لو عدد الأوردرات كبر لآلاف. لازم ينادى منفصل عن /api/admin/orders
// اللي دلوقتي بيرجع صفحة واحدة بس مش كل الأوردرات.
export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdmin(req)
    if ("error" in auth) return auth.error

    const season = parseSeason(new URL(req.url).searchParams.get("season"))
    const inSeason = seasonWhere(season)

    const [totalOrders, statusGroups, revenueAgg, awaitingInstapay, archiveOpen] = await Promise.all([
      db.order.count({ where: inSeason }),
      db.order.groupBy({
        by: ["status"],
        where: inSeason,
        _count: { _all: true },
      }),
      db.order.aggregate({
        where: { ...inSeason, status: { in: ["PAID", "DELIVERED"] } },
        _sum: { totalAmount: true },
      }),
      db.order.count({
        where: {
          ...inSeason,
          paymentMethod: "INSTAPAY",
          paymentStatus: { not: "PAID" },
          status: { not: "CANCELLED" },
        },
      }),
      // أوردرات قديمة لسه ماخلصتش — عشان ماتتنسيش وهي مستخبية في الأرشيف
      db.order.count({
        where: { ...seasonWhere("ARCHIVE"), status: { notIn: ["DELIVERED", "CANCELLED"] } },
      }),
    ])

    const byStatus: Record<string, number> = {}
    for (const group of statusGroups) {
      byStatus[group.status] = group._count._all
    }

    const toShip = (byStatus["PAID"] || 0) + (byStatus["CONFIRMED"] || 0)

    return NextResponse.json({
      totalOrders,
      revenue: Number(revenueAgg._sum.totalAmount || 0),
      awaitingInstapay,
      toShip,
      byStatus,
      archiveOpen,
    })
  } catch {
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    )
  }
}
