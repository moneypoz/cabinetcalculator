import { cleanSignup } from '../_lib/signup.js';

const SCHEMA = `CREATE TABLE IF NOT EXISTS signups (
  email TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  page TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    const type = request.headers.get('content-type') || '';
    if (type.includes('application/json')) body = await request.json();
    else body = Object.fromEntries(await request.formData());
  } catch (e) {
    return json({ ok: false, error: 'Enter an email address.' }, 400);
  }
  const cleaned = cleanSignup(body);
  if (!cleaned.ok) return json({ ok: false, error: cleaned.error }, 400);
  if (cleaned.ignored) return json({ ok: true });
  if (!env.SIGNUPS) return json({ ok: false, error: 'Signup is not available right now.' }, 503);
  try {
    await env.SIGNUPS.prepare(SCHEMA).run();
    const now = new Date().toISOString();
    await env.SIGNUPS.prepare(
      `INSERT INTO signups (email, created_at, page, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET page = excluded.page, updated_at = excluded.updated_at`
    ).bind(cleaned.email, now, cleaned.page, now).run();
  } catch (e) {
    return json({ ok: false, error: 'Signup is not available right now.' }, 503);
  }
  return json({ ok: true });
}

export function onRequest() {
  return json({ ok: false, error: 'Send the form to subscribe.' }, 405);
}
