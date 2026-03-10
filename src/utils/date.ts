/** 是否为今天（仅比较日期） */
export function isToday(isoDate: string): boolean {
  const d = new Date(isoDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d.getTime() === today.getTime();
}

/** 是否已过期（截止日早于今天） */
export function isOverdue(isoDate: string): boolean {
  const d = new Date(isoDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d.getTime() < today.getTime();
}

/** 今天日期的 YYYY-MM-DD，用于 input[type=date] */
export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** 根据重复规则计算下一次截止日（基于当前日期，若已过则从今天起算） */
export function getNextOccurrence(
  dueIso: string,
  repeat: "daily" | "weekly" | "monthly"
): string {
  const due = new Date(dueIso);
  const now = new Date();
  due.setHours(23, 59, 59, 999);
  now.setHours(0, 0, 0, 0);

  let next = new Date(due);
  while (next.getTime() < now.getTime()) {
    if (repeat === "daily") next.setDate(next.getDate() + 1);
    else if (repeat === "weekly") next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1);
  }
  return next.toISOString();
}
