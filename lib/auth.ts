const encoder = new TextEncoder();
const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

// Session token = "admin:<timestamp>.<hmac signature>". Stateless — no
// database lookup needed to verify it, which is what keeps this fast in
// edge middleware. Signed with SESSION_SECRET so it can't be forged.
export async function createSessionToken(): Promise<string> {
  const secret = process.env.SESSION_SECRET!;
  const key = await getKey(secret);
  const payload = `admin:${Date.now()}`;
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [payload, sigHex] = token.split('.');
  if (!payload || !sigHex) return false;

  const [, tsStr] = payload.split(':');
  const ts = Number(tsStr);
  if (!ts || Date.now() - ts > THIRTY_DAYS_MS) return false;

  const secret = process.env.SESSION_SECRET!;
  const key = await getKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return toHex(sig) === sigHex;
}
