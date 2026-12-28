// A public build must never send browser requests to the visitor's localhost.
const base = process.env.VITE_API_BASE_URL;
const url = URL.parse(base ?? '');
if (!url || url.protocol !== 'https:' || url.origin !== base.replace(/\/$/, '') ||
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
  throw new Error('Set VITE_API_BASE_URL to the HTTPS backend origin without /api or credentials.');
}
