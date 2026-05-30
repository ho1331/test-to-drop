import { Book } from './types';

export type BookSection = {
  key: string;
  label: string;
  books: Book[];
};

function startOfWeek(date: Date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfWeek(date: Date) {
  const start = startOfWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

function bookDate(book: Book) {
  return new Date(book.plannedDate ?? book.createdAt);
}

export function groupPlannedBooks(books: Book[], today = new Date()): BookSection[] {
  const weekStart = startOfWeek(today);
  const weekEnd = endOfWeek(today);
  const thisWeek: Book[] = [];
  const later: Book[] = [];
  const undated: Book[] = [];

  for (const book of books) {
    if (!book.plannedDate) {
      undated.push(book);
      continue;
    }
    const date = bookDate(book);
    if (date >= weekStart && date <= weekEnd) thisWeek.push(book);
    else later.push(book);
  }

  const sections: BookSection[] = [];
  if (thisWeek.length) sections.push({ key: 'this-week', label: 'This week', books: thisWeek });
  if (later.length) sections.push({ key: 'later', label: 'Later', books: later });
  if (undated.length) sections.push({ key: 'undated', label: 'No date set', books: undated });
  return sections;
}

export function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function groupCompletedBooks(books: Book[]): BookSection[] {
  const buckets = new Map<string, Book[]>();
  for (const book of books) {
    const key = book.completedAt ? book.completedAt.slice(0, 7) : 'unknown';
    const list = buckets.get(key) ?? [];
    list.push(book);
    buckets.set(key, list);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, sectionBooks]) => ({
      key,
      label: key === 'unknown' ? 'Unknown date' : formatMonthLabel(key),
      books: sectionBooks.sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    }));
}

export function formatBookDate(value?: string | null) {
  if (!value) return 'No date';
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
