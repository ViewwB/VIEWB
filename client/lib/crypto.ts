export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function maskKey(key?: string): string {
  if (!key) return '';
  const last4 = key.slice(-4);
  return `••••••••••••••••${last4}`;
}
