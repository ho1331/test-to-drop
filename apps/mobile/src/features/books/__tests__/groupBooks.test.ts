import { groupCompletedBooks, groupPlannedBooks } from '../groupBooks';
import { Book } from '../types';

function book(id: string, overrides: Partial<Book> = {}): Book {
  return {
    id,
    title: `Book ${id}`,
    author: 'Author',
    status: 'planned',
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}

test('groups planned books by week sections', () => {
  const today = new Date('2026-05-27T12:00:00.000Z');
  const sections = groupPlannedBooks(
    [
      book('1', { plannedDate: '2026-05-26T00:00:00.000Z' }),
      book('2', { plannedDate: '2026-06-10T00:00:00.000Z' }),
      book('3'),
    ],
    today,
  );

  expect(sections.map((section) => section.key)).toEqual(['this-week', 'later', 'undated']);
  expect(sections[0].books).toHaveLength(1);
  expect(sections[1].books).toHaveLength(1);
  expect(sections[2].books).toHaveLength(1);
});

test('groups completed books by month newest first', () => {
  const sections = groupCompletedBooks([
    book('1', { status: 'completed', completedAt: '2026-04-02T00:00:00.000Z' }),
    book('2', { status: 'completed', completedAt: '2026-05-20T00:00:00.000Z' }),
  ]);

  expect(sections[0].key).toBe('2026-05');
  expect(sections[1].key).toBe('2026-04');
});
