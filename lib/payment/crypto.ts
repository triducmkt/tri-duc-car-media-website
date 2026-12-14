/** HMAC helpers on Web Crypto (works on Cloudflare Workers and Node 20+). */
async function hmacHex(algo: "SHA-256" | "SHA-512", key: string, data: string) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: algo }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const hmacSha256 = (key: string, data: string) => hmacHex("SHA-256", key, data);
export const hmacSha512 = (key: string, data: string) => hmacHex("SHA-512", key, data);

/** Constant-time-ish compare for hex signatures. */
export function safeEqual(a: string, b: string) {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
