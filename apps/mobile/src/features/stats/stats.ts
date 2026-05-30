export type CompletedBookLike = { id: string; completedAt?: string | null };

export function groupBooksByMonth(books: CompletedBookLike[]) {
  const counts = new Map<string, number>();
  for (const book of books) {
    if (!book.completedAt) continue;
    const month = book.completedAt.slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count }));
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function calculateReadingStreak(completedAtValues: string[], today = new Date()) {
  const days = new Set(completedAtValues.map((value) => dateKey(new Date(value))));
  let cursor = new Date(today);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
