import Constants from 'expo-constants';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type ApiClientOptions = {
  baseUrl?: string;
  getAccessToken?: () => Promise<string | null>;
  refreshSession?: () => Promise<string | null>;
  onUnauthorized?: () => Promise<void>;
};

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? (Constants.expoConfig?.extra?.apiBaseUrl as string);

  async function send(path: string, init: RequestInit, token: string | null) {
    return fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  }

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = options.getAccessToken ? await options.getAccessToken() : null;
    let response = await send(path, init, token);
    if (response.status === 401 && options.refreshSession) {
      const refreshedToken = await options.refreshSession();
      if (refreshedToken) {
        response = await send(path, init, refreshedToken);
      }
    }
    if (response.status === 401 && options.onUnauthorized) {
      await options.onUnauthorized();
    }
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new ApiError(response.status, body.detail ?? 'Request failed');
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return { request };
}
