const API_BASE = '/api';

export function getToken(): string | null {
  return localStorage.getItem('campusiq_token');
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem('campusiq_token', token);
  } else {
    localStorage.removeItem('campusiq_token');
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const resp = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!resp.ok) {
    let message = `Request failed (${resp.status})`;
    try {
      const errData = await resp.json();
      if (errData?.detail) {
        message = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return resp.json();
}
