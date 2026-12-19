export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(500, 'CONFIG_ERROR', 'VITE_API_BASE_URL belum dikonfigurasi.');
  }

  const url = `${API_BASE_URL}${path}`;
  const isJsonBody = options.body && !(options.body instanceof FormData);

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    body: isJsonBody && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  });

  if (options.rawResponse) {
    if (!response.ok) {
      throw new ApiError(response.status, 'REQUEST_FAILED', 'Gagal mengunduh data dari server.');
    }
    return response;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok || (payload && payload.success === false)) {
    const errInfo = payload?.error || {};
    throw new ApiError(
      response.status,
      errInfo.code || 'API_ERROR',
      errInfo.message || 'Permintaan ke server gagal.',
      errInfo.details || []
    );
  }

  return payload;
}
