export const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : 'https://api.hyai.kr')).replace(/\/$/, '')

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
      const csrfResponse = await fetch(`${API_URL}/api/auth/csrf`, { credentials: 'include', cache: 'no-store' })
      if (!csrfResponse.ok) throw new ApiError(csrfResponse.status, '보안 토큰을 가져오지 못했습니다.')
      const csrf = await csrfResponse.json() as { token: string }
      headers.set('X-CSRF-TOKEN', csrf.token)
    }
    response = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: 'include', cache: 'no-store' })
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(0, '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { detail?: unknown }
    if (response.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('hyai:unauthorized'))
    throw new ApiError(response.status, typeof body.detail === 'string' ? body.detail : '요청을 처리하지 못했습니다.')
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}

export function loginWithGoogle() { window.location.assign(`${API_URL}/api/auth/google`) }
