import { createAuthenticatedApiClient } from '../auth/authApiClient';

export type ParsedBookMetadata = {
  title: string | null;
  author: string | null;
  image_url: string | null;
  description: string | null;
  source_link: string;
  partial?: boolean;
  warning?: string | null;
};

export async function parseBookLink(url: string): Promise<ParsedBookMetadata> {
  const api = createAuthenticatedApiClient();
  return api.request<ParsedBookMetadata>('/books/parse-link', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}
