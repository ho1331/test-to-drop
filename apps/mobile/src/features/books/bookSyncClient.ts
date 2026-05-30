import { createAuthenticatedApiClient } from '../auth/authApiClient';
import { OfflineBookSyncClient } from './offlineBookRepository';

type SyncResponse = {
  applied: number;
  skipped: number;
  books: Array<{ id: string }>;
  synced_mutation_ids?: string[];
  id_mappings?: Array<{ local_id: string; server_id: string }>;
};

export function createBookSyncClient(): OfflineBookSyncClient {
  const api = createAuthenticatedApiClient();
  return {
    async syncBooks(mutations) {
      const response = await api.request<SyncResponse>('/sync/books', {
        method: 'POST',
        body: JSON.stringify({
          mutations: mutations.map((mutation) => ({
            client_mutation_id: mutation.id,
            operation: mutation.operation,
            book_id: mutation.bookId,
            completed_at: mutation.completedAt,
            book: mutation.book
              ? {
                  title: mutation.book.title,
                  author: mutation.book.author,
                  image_url: mutation.book.imageUrl,
                  description: mutation.book.description,
                  source_link: mutation.book.sourceLink,
                  planned_date: mutation.book.plannedDate,
                }
              : undefined,
          })),
        }),
      });
      return {
        syncedMutationIds: response.synced_mutation_ids ?? mutations.slice(0, response.applied + response.skipped).map((mutation) => mutation.id),
        idMappings: response.id_mappings?.map((mapping) => ({
          localId: mapping.local_id,
          serverId: mapping.server_id,
        })),
      };
    },
  };
}
