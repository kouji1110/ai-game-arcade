/**
 * The words under a tool stand on the ground of its own sign (tool-signs/<slug>.html), and the sign hangs beside them
 * so large that its ground and the wall are one (src/components/ToolSheet.astro).
 */
export interface ToolGround {
  ground: string;
  /** What reads on it. */
  ink: '#0f1014' | '#ffffff';
  /** The sign has a floor or a pattern that runs out of it: it fills its half of the wall instead of standing on it. */
  fills: boolean;
  /** It runs out at the bottom only, and would lose its sides if it were cut: it stands on the lower edge. */
  stands: boolean;
}

const FILLS: ReadonlySet<string> = new Set(['nazori', 'gyakusan', 'kuji', 'nenga', 'riseki', 'stamp', 'tenohira']);
const STANDS: ReadonlySet<string> = new Set(['hako', 'kagu']);

const part = (hex: string, at: number) => {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const light = (hex: string) => 0.2126 * part(hex, 1) + 0.7152 * part(hex, 3) + 0.0722 * part(hex, 5);
export const contrast = (a: string, b: string): number => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

export function groundIn(slug: string, html: string): ToolGround | undefined {
  const ground = /body\s*\{[^}]*background:\s*(#[0-9a-f]{6})/i.exec(html)?.[1];
  if (!ground) return undefined;
  const ink = contrast(ground, '#ffffff') >= 4.5 ? '#ffffff' : '#0f1014';
  return { ground, ink, fills: FILLS.has(slug), stands: STANDS.has(slug) };
}
