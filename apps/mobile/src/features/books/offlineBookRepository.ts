import { Book, BookInput, BookStatus, OfflineMutation } from './types';

type RepositoryState = {
  books: Book[];
  mutations: OfflineMutation[];
  idMappings: Array<{ localId: string; serverId: string }>;
};

export type OfflineBookSyncClient = {
  syncBooks: (mutations: OfflineMutation[]) => Promise<{
    syncedMutationIds: string[];
    idMappings?: Array<{ localId: string; serverId: string }>;
  }>;
};

export type OfflineStorage = {
  load: () => Promise<RepositoryState | null>;
  save: (state: RepositoryState) => Promise<void>;
};

const emptyState = (): RepositoryState => ({ books: [], mutations: [], idMappings: [] });

export type OfflineBookRepository = ReturnType<typeof createOfflineBookRepository>;

function now() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

export function createInMemoryBookRepository() {
  return createOfflineBookRepository(createKeyValueStorage());
}

export function createKeyValueStorage(initialState: RepositoryState = emptyState()): OfflineStorage {
  let state = structuredClone(initialState);
  return {
    async load() {
      return structuredClone(state);
    },
    async save(nextState) {
      state = structuredClone(nextState);
    },
  };
}

export function createOfflineBookRepository(storage: OfflineStorage) {
  async function loadState() {
    return (await storage.load()) ?? emptyState();
  }

  async function saveState(state: RepositoryState) {
    await storage.save(state);
  }

  async function enqueue(state: RepositoryState, mutation: Omit<OfflineMutation, 'id' | 'createdAt'>) {
    const record: OfflineMutation = { ...mutation, id: id('mutation'), createdAt: now() };
    state.mutations.push(record);
    return record;
  }

  return {
    async addPlannedBook(input: BookInput) {
      const state = await loadState();
      const timestamp = now();
      const book: Book = {
        id: id('local-book'),
        title: input.title,
        author: input.author,
        imageUrl: input.imageUrl,
        description: input.description,
        sourceLink: input.sourceLink,
        plannedDate: input.plannedDate,
        status: 'planned',
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      state.books.push(book);
      await enqueue(state, { operation: 'create', bookId: book.id, book: input });
      await saveState(state);
      return book;
    },
    async listBooks(status?: BookStatus) {
      const state = await loadState();
      return state.books.filter((book) => !status || book.status === status);
    },
    async markCompleted(bookId: string, completedAt = now()) {
      const state = await loadState();
      const index = state.books.findIndex((book) => book.id === bookId);
      if (index === -1) throw new Error('Book not found');
      const book = state.books[index];
      const updated = { ...book, status: 'completed' as const, completedAt, updatedAt: now() };
      state.books[index] = updated;
      await enqueue(state, { operation: 'complete', bookId, completedAt });
      await saveState(state);
      return updated;
    },
    async removeBook(bookId: string) {
      const state = await loadState();
      state.books = state.books.filter((book) => book.id !== bookId);
      await enqueue(state, { operation: 'delete', bookId });
      await saveState(state);
    },
    async pendingMutations() {
      const state = await loadState();
      return state.mutations.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async markMutationSynced(mutationId: string) {
      const state = await loadState();
      state.mutations = state.mutations.filter((mutation) => mutation.id !== mutationId);
      await saveState(state);
    },
    async syncPendingMutations(client: OfflineBookSyncClient) {
      const state = await loadState();
      const pending = state.mutations.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      if (pending.length === 0) return;
      const mappings = new Map(state.idMappings.map((mapping) => [mapping.localId, mapping.serverId]));
      const translated = pending.map((mutation) => ({
        ...mutation,
        bookId: mutation.bookId ? mappings.get(mutation.bookId) ?? mutation.bookId : mutation.bookId,
      }));
      const result = await client.syncBooks(translated);
      const syncedIds = new Set(result.syncedMutationIds);
      state.mutations = state.mutations.filter((mutation) => !syncedIds.has(mutation.id));
      state.idMappings.push(...(result.idMappings ?? []));
      await saveState(state);
    },
    async resolveServerId(localId: string) {
      const state = await loadState();
      return state.idMappings.find((mapping) => mapping.localId === localId)?.serverId ?? null;
    },
  };
}
