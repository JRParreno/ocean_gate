/**
 * Get the API URL, automatically detecting if we're accessing via IP address
 * Falls back to environment variable or localhost
 */
export function getApiUrl(): string {
  // If VITE_API_URL is explicitly set, use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // If running in browser, detect the current hostname
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    const port = '3001'; // Backend port
    
    // If accessing via IP address (not localhost), use the same IP for API
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return `${protocol}//${hostname}:${port}/api`;
    }
  }

  // Default fallback
  return 'http://localhost:3001/api';
}

