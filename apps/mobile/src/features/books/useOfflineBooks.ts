import { useEffect, useMemo } from 'react';

import { useSessionStore } from '../auth/sessionStore';
import { useBooksStore } from './booksStore';
import { BookInput, BookStatus } from './types';

export function useOfflineBooks(status: BookStatus) {
  const sessionHydrated = useSessionStore((state) => state.hydrated);
  const accessToken = useSessionStore((state) => state.accessToken);
  const allBooks = useBooksStore((state) => state.books);
  const loading = useBooksStore((state) => state.loading);
  const hydrate = useBooksStore((state) => state.hydrate);
  const syncInBackground = useBooksStore((state) => state.syncInBackground);
  const addBook = useBooksStore((state) => state.addBook);
  const markCompleted = useBooksStore((state) => state.markCompleted);
  const removeBook = useBooksStore((state) => state.removeBook);

  const books = useMemo(() => allBooks.filter((book) => book.status === status), [allBooks, status]);

  useEffect(() => {
    if (sessionHydrated) void hydrate();
  }, [hydrate, sessionHydrated]);

  useEffect(() => {
    if (sessionHydrated && accessToken) void syncInBackground();
  }, [accessToken, sessionHydrated, syncInBackground]);

  return { books, loading, addBook, markCompleted, removeBook };
}

export type { BookInput };
