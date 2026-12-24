/**
 * 「めを つぶる」: 部長 never takes a step while somebody looks. So the child shuts its eyes, hears him come and press his
 * foot on the page, and when the eyes open the はなまる is there.
 */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function thump(ac: AudioContext, at: number, f: number, vol: number, len: number): void {
  const o = ac.createOscillator();
  const v = ac.createGain();
  const t = ac.currentTime + at;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.5, t + len);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.05);
}

/** Resolves twice: `shut` runs while nothing can be seen, the promise ends when the eyes are open again. */
export async function shutEyes(box: HTMLElement, shut: () => void): Promise<void> {
  const words = box.querySelector<HTMLElement>('[data-ki-hear]')!;
  let ac: AudioContext | undefined;
  try {
    ac = new AudioContext();
  } catch {
    /* he comes without a sound */
  }
  const hear = (text: string, size: string) => {
    const b = document.createElement('b');
    b.textContent = text;
    b.dataset.size = size;
    words.append(b);
  };
  words.replaceChildren();
  box.hidden = false;
  void box.offsetWidth;
  box.classList.add('is-shut');
  await wait(700);
  shut();
  for (const [i, size] of ['1', '2', '3'].entries()) {
    hear('のそ', size);
    if (ac) for (const k of [0, 0.16]) thump(ac, k, 90 + i * 8, 0.05 + i * 0.05, 0.14);
    await wait(620);
  }
  await wait(200);
  words.replaceChildren();
  hear('ぺったん', '4');
  if (ac) {
    thump(ac, 0, 170, 0.4, 0.2);
    thump(ac, 0.13, 420, 0.12, 0.09);
  }
  await wait(950);
  box.classList.remove('is-shut');
  await wait(420);
  box.hidden = true;
  words.replaceChildren();
  ac?.close().catch(() => {});
}
