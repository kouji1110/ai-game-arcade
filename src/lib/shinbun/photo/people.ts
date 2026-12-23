import { type Ctx, box, fill, g, line, lin, mix, oval, placed, some } from './stage';

/**
 * The people of the town as a press photograph has them: mostly from behind, or with the head bowed, in heavy coats.
 * Feet at (0, 0), one unit tall. `k` picks the build, the coat and the hat; the same k is the same person.
 */
export interface Body {
  k: number;
  /** The darkest and the lightest their clothes get here: far away both come near the grey of the air. */
  dark?: number;
  light?: number;
  /** Where the light comes from: −1 left … 1 right. */
  from?: number;
  /** A bright line along the lit side. */
  rim?: number;
  /** Bowed forward: the head sits lower, and one sees the crown. */
  bow?: number;
  arms?: 'down' | 'up' | 'phone' | 'wide' | 'both-up';
  hat?: 'knit' | 'brim' | 'hood' | 'cap' | 'none' | 'long' | 'bun' | 'bald' | 'straw';
  /** From the front: with a face. */
  face?: boolean;
  legs?: boolean;
}
const HATS = ['knit', 'none', 'hood', 'brim', 'long', 'knit', 'none', 'cap', 'bun', 'none'] as const;

function coat(w: number, flare: number, hem: number, up: 0 | 1 | 2): Path2D {
  const p = new Path2D();
  p.moveTo(-0.045, -0.868);
  const side = (m: 1 | -1, raised: boolean) => {
    if (raised) {
      // The sleeve of this side is painted by itself.
      p.bezierCurveTo(m * 0.06, -0.835, m * w * 0.8, -0.835, m * w * 0.96, -0.79);
      p.bezierCurveTo(m * w, -0.72, m * w * 0.93, -0.6, m * w * 0.92, -0.46);
    } else {
      p.bezierCurveTo(m * 0.06, -0.835, m * w * 0.82, -0.83, m * w, -0.775);
      p.bezierCurveTo(m * w * 1.2, -0.71, m * w * 1.3, -0.6, m * w * 1.22, -0.5);
      p.bezierCurveTo(m * w * 1.18, -0.445, m * w * 1.06, -0.43, m * w * 0.98, -0.455);
    }
    p.lineTo(m * w * flare, -hem);
  };
  side(-1, up === 2);
  p.quadraticCurveTo(0, -hem + 0.022, w * flare, -hem);
  // Back up the right side.
  if (up) {
    p.lineTo(w * 0.92, -0.46);
    p.bezierCurveTo(w * 0.93, -0.6, w, -0.72, w * 0.96, -0.79);
    p.bezierCurveTo(w * 0.8, -0.835, 0.06, -0.835, 0.045, -0.868);
  } else {
    p.lineTo(w * 0.98, -0.455);
    p.bezierCurveTo(w * 1.06, -0.43, w * 1.18, -0.445, w * 1.22, -0.5);
    p.bezierCurveTo(w * 1.3, -0.6, w * 1.2, -0.71, w, -0.775);
    p.bezierCurveTo(w * 0.82, -0.83, 0.06, -0.835, 0.045, -0.868);
  }
  p.closePath();
  return p;
}

/** A person standing at (x, y), h tall. */
export function person(c: Ctx, x: number, y: number, h: number, body: Body): void {
  const { k, dark = 0.06, light = 0.42, from = -1, rim = 0, bow = 0, arms = 'down', face = false, legs = true } = body;
  const hat = body.hat ?? HATS[k % HATS.length];
  const w = some(k + 3, 0.118, 0.152);
  const flare = some(k + 5, 0.98, 1.28);
  const hem = some(k + 7, 0.24, 0.42);
  const own = dark + mix(k + 11) ** 1.6 * (light - dark) * 0.62;
  const shade = (v: number, far = 0.2) => lin(c, -far, 0, far, 0, ...(from < 0 ? ([[0, g(v + (light - dark) * 0.55)], [0.32, g(v + 0.04)], [1, g(Math.max(dark * 0.6, v * 0.45))]] as const) : ([[0, g(Math.max(dark * 0.6, v * 0.45))], [0.68, g(v + 0.04)], [1, g(v + (light - dark) * 0.55)]] as const)));
  placed(c, x, y, h, h, some(k + 1, -0.02, 0.02), () => {
    if (legs) {
      const trousers = dark + mix(k + 13) * (light - dark) * 0.3;
      const bare = hem > 0.36 && k % 3 === 1;
      for (const m of [-1, 1]) {
        fill(c, shade(trousers, 0.13), bare ? `M${m * 0.018} -0.4H${m * 0.085}L${m * 0.07} -0.03H${m * 0.034}Z` : `M${m * 0.006} -0.46H${m * 0.105}L${m * 0.088} -0.02H${m * 0.02}Z`);
        fill(c, g(dark * 0.7), `M${m * 0.014} -0.045Q${m * 0.05} -0.06 ${m * 0.088} -0.045L${m * 0.1} 0.008H${m * 0.01}Z`);
      }
    }
    const up = arms === 'wide' || arms === 'both-up' ? 2 : arms === 'down' ? 0 : 1;
    const cloth = coat(w, flare, hem, up);
    // The arms that are not at the side.
    const sleeve = (d: string, hx: number, hy: number) => {
      line(c, shade(own + 0.02), 0.072, d);
      oval(c, g(own * 0.4 + 0.4 * light + 0.12), hx, hy, 0.027, 0.032);
    };
    if (arms === 'up' || arms === 'both-up') sleeve(`M${w * 0.8} -0.79Q${w * 1.5} -0.86 ${w * 1.35} -1.03`, w * 1.33, -1.075);
    if (arms === 'both-up') sleeve(`M${-w * 0.8} -0.79Q${-w * 1.6} -0.87 ${-w * 1.2} -1.05`, -w * 1.17, -1.095);
    if (arms === 'phone') sleeve(`M${w * 0.8} -0.78Q${w * 1.55} -0.75 ${w * 0.95} -0.9`, w * 0.9, -0.93);
    if (arms === 'wide') {
      sleeve(`M${w * 0.7} -0.785L0.4 -0.8`, 0.445, -0.8);
      sleeve(`M${-w * 0.7} -0.785L-0.4 -0.795`, -0.445, -0.795);
    }
    fill(c, shade(own), cloth);
    c.save();
    c.clip(cloth);
    // Folds, the seam of the back, and the dark under the hem.
    line(c, g(own * 0.35, 0.8), 0.009, `M${w * 0.06} -0.8Q${w * 0.02} -0.6 ${w * 0.08} ${-hem}`);
    line(c, g(own * 0.4, 0.55), 0.016, `M${-w * 0.72} -0.7Q${-w * 0.86} -0.57 ${-w * 0.78} -0.46M${w * 0.74} -0.7Q${w * 0.9} -0.57 ${w * 0.8} -0.45`);
    line(c, g(own + 0.12, 0.35), 0.012, `M${-w * 0.4} -0.62Q${-w * 0.5} -0.45 ${-w * 0.55} ${-hem}M${w * 0.42} -0.56L${w * 0.5} ${-hem}`);
    c.fillStyle = lin(c, 0, -hem - 0.16, 0, -hem, [0, g(0, 0)], [1, g(0, 0.4)]);
    c.fillRect(-0.4, -hem - 0.16, 0.8, 0.2);
    if (rim) {
      c.translate(from < 0 ? 0.006 : -0.006, 0.006);
      line(c, g(rim, 0.9), 0.013, cloth);
    }
    c.restore();
    if (k % 5 === 2 && !face) {
      // A shoulder bag, across.
      line(c, g(own * 0.3), 0.012, `M${-w * 0.75} -0.81Q0 -0.68 ${w * 0.95} -0.5`);
      fill(c, shade(own * 0.7 + 0.03), `M${w * 0.55} -0.53H${w * 1.35}L${w * 1.4} -0.37H${w * 0.5}Z`);
    }
    head(c, k, hat, own, { dark, light, from, rim, bow, face });
  });
}

function head(c: Ctx, k: number, hat: string, own: number, { dark, light, from, rim, bow, face }: { dark: number; light: number; from: number; rim: number; bow: number; face: boolean }): void {
  const y = -0.925 + bow * 0.055;
  const skin = Math.min(0.82, light * 0.72 + 0.26);
  const hair = k % 7 === 4 ? light * 0.95 + 0.12 : dark + 0.03;
  const lit = (v: number, spread = 0.055) => lin(c, -spread, 0, spread, 0, ...(from < 0 ? ([[0, g(v * 1.3 + 0.05)], [0.45, g(v)], [1, g(v * 0.5)]] as const) : ([[0, g(v * 0.5)], [0.55, g(v)], [1, g(v * 1.3 + 0.05)]] as const)));
  if (!bow) box(c, lit(skin * 0.7), -0.028, -0.885, 0.056, 0.05);
  // The scarf or the collar.
  if (k % 3 !== 1) {
    const scarf = k % 2 ? light * 0.95 + 0.1 : own + 0.14;
    fill(c, lit(scarf, 0.08), 'M-0.062 -0.875Q0 -0.842 0.062 -0.875Q0.082 -0.84 0.064 -0.815Q0 -0.785 -0.064 -0.815Q-0.082 -0.84 -0.062 -0.875Z');
    line(c, g(scarf * 0.5, 0.6), 0.006, 'M-0.055 -0.835Q0 -0.81 0.058 -0.838');
    if (k % 4 === 3) fill(c, lit(scarf * 0.9), 'M0.012 -0.82H0.055L0.062 -0.66H0.02Z');
  } else fill(c, lit(own + 0.05, 0.08), 'M-0.055 -0.885L-0.07 -0.82Q0 -0.79 0.07 -0.82L0.055 -0.885Q0 -0.855 -0.055 -0.885Z');
  if (hat === 'hood') {
    fill(c, lit(own + 0.04, 0.075), `M-0.07 -0.81Q-0.09 ${y - 0.02} -0.05 ${y - 0.062}Q0 ${y - 0.1} 0.05 ${y - 0.062}Q0.09 ${y - 0.02} 0.07 -0.81Q0 -0.775 -0.07 -0.81Z`);
    if (face) oval(c, lit(skin), 0, y + 0.012, 0.043, 0.052);
  } else {
    // Ears, then the skull.
    if (hat !== 'long') for (const m of [-1, 1]) oval(c, g(skin * (m === from ? 1 : 0.55)), m * 0.05, y + 0.012, 0.011, 0.018);
    oval(c, lit(face || hat === 'bald' ? skin : hair), 0, y, 0.049, 0.062);
  }
  if (face) {
    const e = y + 0.004;
    if (hat !== 'hood') fill(c, lit(hair), `M-0.05 ${y + 0.012}Q-0.06 ${y - 0.066} 0 ${y - 0.068}Q0.06 ${y - 0.066} 0.05 ${y + 0.012}Q0.045 ${y - 0.03} 0 ${y - 0.034}Q-0.045 ${y - 0.03} -0.05 ${y + 0.012}Z`);
    c.fillStyle = g(0.04);
    for (const m of [-1, 1]) {
      oval(c, g(0, 0.28), m * 0.018, e, 0.011, 0.01);
      oval(c, g(0.03), m * 0.018, e + 0.002, 0.0048, 0.0052);
      line(c, g(0.08, 0.8), 0.004, `M${m * 0.028} ${e - 0.013}Q${m * 0.018} ${e - 0.018} ${m * 0.009} ${e - 0.013}`);
    }
    line(c, g(skin * 0.55, 0.8), 0.005, `M0.002 ${e + 0.004}L${from < 0 ? 0.007 : -0.007} ${e + 0.02}H-0.002`);
    line(c, g(0.12, 0.85), 0.0045, `M-0.011 ${e + 0.034}Q0 ${e + 0.034 + some(k + 21, -0.006, 0.008)} 0.011 ${e + 0.034}`);
  } else if (hat === 'none' || hat === 'long' || hat === 'bun') {
    // Hair seen from behind, down to the collar when it is long.
    const low = hat === 'long' ? -0.77 : y + 0.05;
    fill(c, lit(hair, 0.06), `M-0.05 ${y}Q-0.062 ${y - 0.07} 0 ${y - 0.072}Q0.062 ${y - 0.07} 0.05 ${y}Q0.062 ${(y + low) / 2} 0.045 ${low}Q0 ${low + 0.014} -0.045 ${low}Q-0.062 ${(y + low) / 2} -0.05 ${y}Z`);
    line(c, g(hair + 0.2, 0.5), 0.005, `M${from * 0.02} ${y - 0.055}Q${from * 0.043} ${y - 0.03} ${from * 0.036} ${low - 0.01}`);
    if (hat === 'bun') oval(c, lit(hair + 0.03, 0.03), 0.006, y - 0.066, 0.03, 0.026);
  }
  if (hat === 'knit') {
    const wool = k % 2 ? light * 0.9 + 0.08 : own + 0.1;
    fill(c, lit(wool, 0.06), `M-0.056 ${y - 0.01}Q-0.06 ${y - 0.086} 0 ${y - 0.09}Q0.06 ${y - 0.086} 0.056 ${y - 0.01}Q0 ${y + 0.012} -0.056 ${y - 0.01}Z`);
    line(c, g(wool * 0.55, 0.9), 0.008, `M-0.055 ${y - 0.032}Q0 ${y - 0.012} 0.055 ${y - 0.032}`);
    if (k % 3 === 0) oval(c, lit(wool + 0.12, 0.03), 0, y - 0.098, 0.024, 0.022);
  } else if (hat === 'brim') {
    fill(c, lit(own + 0.03, 0.05), `M-0.052 ${y - 0.03}Q-0.05 ${y - 0.098} -0.02 ${y - 0.096}Q0 ${y - 0.088} 0.022 ${y - 0.097}Q0.05 ${y - 0.098} 0.052 ${y - 0.03}Z`);
    fill(c, lit(own + 0.06, 0.09), `M-0.092 ${y - 0.026}Q0 ${y - 0.058} 0.092 ${y - 0.026}Q0 ${y + 0.012} -0.092 ${y - 0.026}Z`);
  } else if (hat === 'cap') {
    fill(c, lit(own + 0.02, 0.06), `M-0.056 ${y - 0.018}Q-0.06 ${y - 0.076} 0 ${y - 0.08}Q0.06 ${y - 0.076} 0.056 ${y - 0.018}Q0 ${y - 0.002} -0.056 ${y - 0.018}Z`);
    if (face) fill(c, g(dark * 0.5), `M-0.05 ${y - 0.022}Q0 ${y - 0.004} 0.05 ${y - 0.022}Q0.03 ${y + 0.002} 0 ${y + 0.002}Q-0.03 ${y + 0.002} -0.05 ${y - 0.022}Z`);
  } else if (hat === 'straw') {
    fill(c, lit(0.62, 0.05), `M-0.045 ${y - 0.03}Q-0.04 ${y - 0.09} 0 ${y - 0.092}Q0.04 ${y - 0.09} 0.045 ${y - 0.03}Z`);
    fill(c, lit(0.66, 0.12), `M-0.125 ${y - 0.012}Q0 ${y - 0.066} 0.125 ${y - 0.012}Q0 ${y + 0.014} -0.125 ${y - 0.012}Z`);
    line(c, g(0.2), 0.01, `M-0.046 ${y - 0.036}Q0 ${y - 0.018} 0.046 ${y - 0.036}`);
    if (face) spotShadow(c, y);
  }
  if (rim) {
    c.save();
    c.globalAlpha = 0.85;
    line(c, g(rim), 0.008, from < 0 ? `M-0.05 ${y + 0.03}Q-0.066 ${y - 0.05} -0.012 ${y - 0.075}` : `M0.05 ${y + 0.03}Q0.066 ${y - 0.05} 0.012 ${y - 0.075}`);
    c.restore();
  }
}
const spotShadow = (c: Ctx, y: number) => {
  c.fillStyle = lin(c, 0, y - 0.03, 0, y + 0.035, [0, g(0, 0.6)], [1, g(0, 0)]);
  c.fillRect(-0.048, y - 0.02, 0.096, 0.055);
};
