// Anonymous visitor identity, stored as a long-lived cookie. This is the
// only "identity" a non-logged-in reader has — good enough to dedupe
// reactions and views on the same browser, not a real user account.
export function getVisitorId(): string {
  const match = document.cookie.match(/(?:^|; )av_id=([^;]+)/);
  if (match) return decodeURIComponent(match[1]);

  const id = crypto.randomUUID();
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 365 * 2).toUTCString();
  document.cookie = `av_id=${encodeURIComponent(id)}; expires=${expires}; path=/; SameSite=Lax`;
  return id;
}
