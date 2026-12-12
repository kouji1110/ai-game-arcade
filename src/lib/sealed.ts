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

const CLUE = /<details class="clue">\s*(<summary>[\s\S]*?<\/summary>)([\s\S]*?)<\/details>/g;

/**
 * Takes the text out of every `<details class="clue">` card in rendered HTML and ships it
 * as a sealed payload on an empty `.clue-body`, so a reader who looks over the intro page
 * before the game cannot open or find-in-page the clues. The page decodes a card when it is opened.
 */
export function sealClues(html: string): { html: string; count: number } {
  let count = 0;
  const out = html.replace(CLUE, (_m, summary: string, body: string) => {
    count += 1;
    return `<details class="clue">${summary}<div class="clue-body" data-sealed="${encodeSealed(body.trim())}"></div></details>`;
  });
  return { html: out, count };
}
