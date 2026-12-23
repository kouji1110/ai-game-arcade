/*
 * はじめの画面と「遊び方」。ゲームの画面の上に重ねた HTML（#app）。
 * o: slug, start(), first(start)（初めての人には、紙を読ませずに、これから始める）, played()（前に遊んだ記録があるか）, sound()（音を切りかえる）, refresh()（出すたびに文を直す）, off（こども向けでは使わない）
 */
function posterScreen(o) {
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  if (o.off) {
    app.remove();
    return { sync() {}, open() {}, key: () => false, play: (s) => (s || o.start)() };
  }
  const rules = $('rules');
  const title = $('title');
  const KEY = o.slug + ':rules';
  let shown = null;

  function seen() {
    if (o.played()) return true;
    try {
      return localStorage.getItem(KEY) === '1';
    } catch (e) {
      return false;
    }
  }
  function blur() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function open() {
    rules.hidden = false;
    title.inert = true;
    $('rulesGo').focus({ preventScroll: true });
  }
  function close() {
    rules.hidden = true;
    title.inert = false;
    blur();
  }
  function play(start) {
    const s = start || o.start;
    blur();
    if (seen()) return s();
    o.first(s, () => {
      try {
        localStorage.setItem(KEY, '1');
      } catch (e) {}
    });
  }
  $('goPlay').addEventListener('click', () => play());
  $('goHelp').addEventListener('click', () => open());
  if ($('titleSound')) $('titleSound').addEventListener('click', () => o.sound());
  $('rulesGo').addEventListener('click', close);
  rules.addEventListener('click', (e) => {
    if (e.target === rules) close();
  });

  return {
    play,
    open: () => open(),
    /** 画面を切りかえるたびに呼ぶ: タイトルのときだけ重ねた画面を出す。 */
    sync(on, muted) {
      if (on !== shown) {
        shown = on;
        app.dataset.screen = on ? 'title' : 'play';
        if (!on && !rules.hidden) close();
        if (on && o.refresh) o.refresh();
      }
      const label = muted ? '音 切' : '音 入';
      const b = $('titleSound');
      if (b && b.textContent !== label) {
        b.textContent = label;
        b.setAttribute('aria-pressed', String(!muted));
      }
    },
    /** タイトルでのキー。true ならゲーム側では何もしない。 */
    key(e) {
      const onButton = !!(e.target.closest && e.target.closest('button'));
      const go = e.code === 'Enter' || e.code === 'Space';
      if (!rules.hidden) {
        if (e.code === 'Escape' || e.code === 'KeyH') close();
        else if (go && !onButton) {
          e.preventDefault();
          if (!e.repeat) $('rulesGo').click();
        }
        return true;
      }
      if (e.code === 'KeyH') {
        open();
        return true;
      }
      return go && onButton;
    }
  };
}
