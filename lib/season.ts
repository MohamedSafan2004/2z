// فصل السيزونات في الأدمن — بالتاريخ بس، مفيش أي حاجة بتتمسح أو بتتغيّر في الداتابيز.
// أي أوردر من التاريخ ده وطالع = الشتا (الحالي)، وأي أوردر قبله = الأرشيف.
// لو الشتا بدأ عندك في يوم تاني، غيّر السطر ده بس.
export const WINTER_SEASON_START = new Date("2026-12-22T00:00:00+02:00")

export type Season = "WINTER" | "ARCHIVE" | "ALL"

export function parseSeason(value: string | null): Season {
  return value === "WINTER" || value === "ARCHIVE" ? value : "ALL"
}

export function seasonWhere(season: Season) {
  if (season === "WINTER") return { createdAt: { gte: WINTER_SEASON_START } }
  if (season === "ARCHIVE") return { createdAt: { lt: WINTER_SEASON_START } }
  return {}
}
