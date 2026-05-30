import { createApiClient } from '../client';

test('api client refreshes session and retries once after unauthorized response', async () => {
  let accessToken = 'expired-token';
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ detail: 'Invalid token' }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
  globalThis.fetch = fetchMock as typeof fetch;

  const client = createApiClient({
    baseUrl: 'https://api.example.test',
    getAccessToken: async () => accessToken,
    refreshSession: async () => {
      accessToken = 'fresh-token';
      return 'fresh-token';
    },
  });

  const response = await client.request<{ ok: boolean }>('/users/me');

  expect(response).toEqual({ ok: true });
  expect(fetchMock).toHaveBeenNthCalledWith(
    2,
    'https://api.example.test/users/me',
    expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer fresh-token' }),
    }),
  );
});
