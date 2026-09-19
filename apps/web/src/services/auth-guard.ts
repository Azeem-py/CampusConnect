const AUTH_SESSION_KEY = 'logos_auth_active';

/**
 * Checks if the client has an active authenticated session flag.
 */
export function hasAuthSession(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(AUTH_SESSION_KEY) === 'true';
}

/**
 * Sets the active session flag in client storage.
 */
export function setAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_SESSION_KEY, 'true');
}

/**
 * Clears the active session flag from client storage.
 */
export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_SESSION_KEY);
}

/**
 * Determines whether a given request URL points to a public API endpoint
 * that does not require an authenticated user session.
 */
export function isPublicEndpoint(url?: string): boolean {
  if (!url) return false;

  // Strip query strings and hashes
  let path = url.split('?')[0].split('#')[0];

  // If absolute URL, extract the pathname
  if (path.startsWith('http://') || path.startsWith('https://')) {
    try {
      path = new URL(path).pathname;
    } catch {
      // Fall back to raw path string
    }
  }

  // Strip /api/v1 prefix if present
  path = path.replace(/^\/?api\/v1/, '');

  // Ensure leading slash for uniform matching
  if (!path.startsWith('/')) {
    path = `/${path}`;
  }

  // Exact public endpoints
  if (
    path === '/' ||
    path === '/auth/login' ||
    path === '/auth/signup' ||
    path === '/auth/refresh' ||
    path === '/auth/logout' ||
    path === '/notifications/vapid-public-key'
  ) {
    return true;
  }

  // Public hierarchy: /institutions, /institutions/:id, /institutions/:id/departments
  if (path === '/institutions' || path.startsWith('/institutions/')) {
    return true;
  }

  return false;
}
