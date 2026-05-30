import { calculateReadingStreak, groupBooksByMonth } from '../stats';

test('groups completed books by month', () => {
  const grouped = groupBooksByMonth([
    { id: '1', completedAt: '2026-05-02T00:00:00.000Z' },
    { id: '2', completedAt: '2026-05-20T00:00:00.000Z' },
  ]);

  expect(grouped).toEqual([{ month: '2026-05', count: 2 }]);
});

test('calculates consecutive daily reading streak ending today', () => {
  const streak = calculateReadingStreak(
    ['2026-05-24T00:00:00.000Z', '2026-05-25T00:00:00.000Z', '2026-05-26T00:00:00.000Z'],
    new Date('2026-05-26T12:00:00.000Z'),
  );

  expect(streak).toBe(3);
});
