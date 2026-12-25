/** となり町の看板, the photographs: one press steps up to a sign, the next steps back. */
export function stepUp(root: HTMLElement, signal: AbortSignal) {
  root.addEventListener(
    'click',
    async (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-near]');
      if (!b) return;
      const near = b.getAttribute('aria-pressed') !== 'true';
      const far = b.querySelector('img')!;
      let close = b.querySelector<HTMLImageElement>('.kp-near');
      if (near && !close) {
        close = new Image();
        close.className = 'kp-near';
        close.src = b.dataset.near!;
        close.alt = b.dataset.alt!;
        b.classList.add('is-coming');
        try {
          await close.decode();
        } catch {
          b.classList.remove('is-coming');
          return;
        }
        // Pressed twice while it was on its way: one picture is enough.
        if (signal.aborted || b.querySelector('.kp-near')) return;
        far.after(close);
        void close.offsetWidth;
        b.classList.remove('is-coming');
      }
      b.setAttribute('aria-pressed', String(near));
      far.setAttribute('aria-hidden', String(near));
      if (close) close.setAttribute('aria-hidden', String(!near));
      b.querySelector('.kp-step')!.textContent = near ? 'はなれる' : '近づく';
    },
    { signal },
  );
}
