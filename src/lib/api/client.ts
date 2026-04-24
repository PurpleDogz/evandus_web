import { BACKEND_BASE_URL } from "@/lib/env";

type FetchOptions = RequestInit & {
  token?: string | null;
  query?: Record<string, string | number | boolean | null | undefined>;
};

export async function backendFetch<T>(
  path: string,
  { token, query, headers, ...init }: FetchOptions = {},
): Promise<T> {
  const url = new URL(
    path.startsWith("http") ? path : `${BACKEND_BASE_URL}${path}`,
  );

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value == null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Cookie: `access_EVANDER=${token}` } : {}),
      ...headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${message}`);
  }

  return response.json() as Promise<T>;
}
