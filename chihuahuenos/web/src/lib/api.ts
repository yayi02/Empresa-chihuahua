const PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const INTERNAL_URL = process.env.API_INTERNAL_URL ?? PUBLIC_URL;

const baseUrl = () => (typeof window === 'undefined' ? INTERNAL_URL : PUBLIC_URL);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = Array.isArray(body.message) ? body.message.join(', ') : body.message ?? message;
    } catch {
    }
    throw new ApiError(res.status, message);
  }
  return res.json() as Promise<T>;
}

export async function openAdminFile(path: string, token: string) {
  const res = await fetch(`${baseUrl()}${path}`, {
    headers: { 'x-admin-token': token },
  });
  if (!res.ok) throw new ApiError(res.status, 'No se pudo abrir el archivo');
  const blob = await res.blob();
  window.open(URL.createObjectURL(blob), '_blank');
}

export const errorMessage = (e: unknown): string =>
  e instanceof Error ? e.message : 'Ocurrió un error inesperado';
