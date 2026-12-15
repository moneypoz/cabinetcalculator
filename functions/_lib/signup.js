// Shared by the Pages Function and the unit tests. No network, no secrets.
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function cleanSignup(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Enter an email address.' };
  const trap = body.company ?? body.website;
  if (typeof trap === 'string' && trap.trim()) return { ok: true, ignored: true };
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  let page = String(body.page ?? '/').trim().split('?')[0].split('#')[0];
  if (!page.startsWith('/') || page.length > 200 || page.includes('//')) page = '/';
  return { ok: true, email, page };
}
