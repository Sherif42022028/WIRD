export const TOTAL_MUSHAF_PAGES = 604;

export function computeKhatmahMetrics(input: {
  completedPages: number;
  targetDate: string;
  now?: Date;
}): {
  completedPages: number;
  remainingPages: number;
  daysRemaining: number;
  dailyTargetPages: number;
  completedJuz: number;
  currentPage: number;
} {
  const completedPages = Math.max(
    0,
    Math.min(TOTAL_MUSHAF_PAGES, Math.floor(input.completedPages)),
  );
  const remainingPages = TOTAL_MUSHAF_PAGES - completedPages;
  const today = input.now ?? new Date();
  const todayMidnight = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  ).getTime();

  let targetMs: number;
  const isoParts = /^(\d{4})-(\d{2})-(\d{2})/.exec(input.targetDate);
  if (isoParts) {
    targetMs = new Date(
      Number(isoParts[1]),
      Number(isoParts[2]) - 1,
      Number(isoParts[3]),
    ).getTime();
  } else {
    targetMs = new Date(input.targetDate).getTime();
  }

  const rawDays = Number.isFinite(targetMs)
    ? Math.round((targetMs - todayMidnight) / 86_400_000)
    : 30;
  const daysRemaining = Math.max(1, rawDays);
  const dailyTargetPages =
    remainingPages === 0 ? 0 : Math.max(1, Math.ceil(remainingPages / daysRemaining));
  const completedJuz = Math.min(30, Math.floor((completedPages / TOTAL_MUSHAF_PAGES) * 30));
  const currentPage = Math.min(TOTAL_MUSHAF_PAGES, completedPages + 1);

  return {
    completedPages,
    remainingPages,
    daysRemaining,
    dailyTargetPages,
    completedJuz,
    currentPage,
  };
}
