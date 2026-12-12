/**
 * Secret handouts are shipped as an encoded payload and only decoded when the reader
 * breaks the seal, so reader view, find-in-page, screen readers and a glance at the
 * page source do not reveal them. This is not encryption: it only prevents accidents.
 */

function toBinary(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return out;
}

/** Encodes HTML as reversed base64 of its UTF-8 bytes (reversed so it is not a plain base64 decode away). */
export function encodeSealed(html: string): string {
  const base64 = btoa(toBinary(new TextEncoder().encode(html)));
  return base64.split('').reverse().join('');
}

export function decodeSealed(payload: string): string {
  const binary = atob(payload.trim().split('').reverse().join(''));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
