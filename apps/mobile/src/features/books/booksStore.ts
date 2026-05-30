import NetInfo from '@react-native-community/netinfo';
import { create } from 'zustand';

import { useSessionStore } from '../auth/sessionStore';
import { createBookSyncClient } from './bookSyncClient';
import { createOfflineBookRepository, OfflineBookRepository } from './offlineBookRepository';
import { createSQLiteBookStorage } from './sqliteBookStorage';
import { Book, BookInput } from './types';

type BooksState = {
  books: Book[];
  hydrated: boolean;
  loading: boolean;
  revision: number;
  repository: OfflineBookRepository | null;
  hydrate: () => Promise<void>;
  reloadBooks: () => Promise<void>;
  syncInBackground: () => Promise<void>;
  addBook: (input: BookInput) => Promise<void>;
  markCompleted: (book: Book) => Promise<void>;
  removeBook: (book: Book) => Promise<void>;
};

let hydratePromise: Promise<void> | null = null;

export const useBooksStore = create<BooksState>((set, get) => ({
  books: [],
  hydrated: false,
  loading: true,
  revision: 0,
  repository: null,

  async reloadBooks() {
    const { repository } = get();
    if (!repository) return;
    const books = await repository.listBooks();
    set({ books, revision: get().revision + 1 });
  },

  async syncInBackground() {
    const { repository, reloadBooks } = get();
    if (!repository) return;
    const { accessToken } = useSessionStore.getState();
    if (!accessToken) return;
    const network = await NetInfo.fetch();
    if (!network.isConnected) return;
    await repository.syncPendingMutations(createBookSyncClient());
    await reloadBooks();
  },

  async hydrate() {
    if (get().hydrated) return;
    if (hydratePromise) return hydratePromise;

    hydratePromise = (async () => {
      set({ loading: true });
      const storage = await createSQLiteBookStorage();
      const repository = createOfflineBookRepository(storage);
      set({ repository });
      await get().syncInBackground();
      await get().reloadBooks();
      set({ hydrated: true, loading: false });
    })();

    try {
      await hydratePromise;
    } finally {
      hydratePromise = null;
    }
  },

  async addBook(input) {
    const { repository, reloadBooks, syncInBackground } = get();
    if (!repository) throw new Error('Library is still loading');
    await repository.addPlannedBook(input);
    await reloadBooks();
    void syncInBackground();
  },

  async markCompleted(book) {
    const { repository, reloadBooks, syncInBackground } = get();
    if (!repository) return;
    await repository.markCompleted(book.id);
    await reloadBooks();
    void syncInBackground();
  },

  async removeBook(book) {
    const { repository, reloadBooks, syncInBackground } = get();
    if (!repository) return;
    await repository.removeBook(book.id);
    await reloadBooks();
    void syncInBackground();
  },
}));
