import { createInMemoryBookRepository, createKeyValueStorage, createOfflineBookRepository } from '../offlineBookRepository';

test('offline repository stores optimistic book mutations and replays once', async () => {
  const repository = createInMemoryBookRepository();

  const book = await repository.addPlannedBook({ title: 'Offline Book', author: 'Local Author' });
  await repository.markCompleted(book.id, '2026-05-26T00:00:00.000Z');

  expect(await repository.listBooks('completed')).toHaveLength(1);
  expect(await repository.pendingMutations()).toHaveLength(2);

  await repository.markMutationSynced((await repository.pendingMutations())[0].id);

  expect(await repository.pendingMutations()).toHaveLength(1);
});

test('offline repository persists books and mutations across repository instances', async () => {
  const storage = createKeyValueStorage();
  const firstRepository = createOfflineBookRepository(storage);
  const book = await firstRepository.addPlannedBook({ title: 'Durable Book', author: 'Local Author' });
  await firstRepository.markCompleted(book.id, '2026-05-26T00:00:00.000Z');

  const secondRepository = createOfflineBookRepository(storage);

  expect(await secondRepository.listBooks('completed')).toHaveLength(1);
  expect(await secondRepository.pendingMutations()).toHaveLength(2);
});

test('sync replays pending mutations and stores server id mapping', async () => {
  const repository = createInMemoryBookRepository();
  const book = await repository.addPlannedBook({ title: 'Offline Book', author: 'Local Author' });
  const syncedMutationIds: string[] = [];

  await repository.syncPendingMutations({
    syncBooks: async (mutations) => {
      syncedMutationIds.push(...mutations.map((mutation) => mutation.id));
      return {
        syncedMutationIds: mutations.map((mutation) => mutation.id),
        idMappings: [{ localId: book.id, serverId: 'server-book-1' }],
      };
    },
  });

  expect(syncedMutationIds).toHaveLength(1);
  expect(await repository.resolveServerId(book.id)).toBe('server-book-1');
  expect(await repository.pendingMutations()).toHaveLength(0);
});

test('sync translates mapped local ids in later mutations', async () => {
  const repository = createInMemoryBookRepository();
  const book = await repository.addPlannedBook({ title: 'Offline Book', author: 'Local Author' });
  await repository.syncPendingMutations({
    syncBooks: async (mutations) => ({
      syncedMutationIds: mutations.map((mutation) => mutation.id),
      idMappings: [{ localId: book.id, serverId: 'server-book-1' }],
    }),
  });
  await repository.markCompleted(book.id, '2026-05-26T00:00:00.000Z');

  await repository.syncPendingMutations({
    syncBooks: async (mutations) => {
      expect(mutations[0].bookId).toBe('server-book-1');
      return { syncedMutationIds: mutations.map((mutation) => mutation.id) };
    },
  });
});
