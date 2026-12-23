/*
 * はじめの画面と「遊び方」。絵はゲームの canvas が描き、題名とボタンは上に重ねた HTML（#app）。
 * o: slug, start(), played()（前に遊んだ記録があるか）, sound()（音を切りかえる）, refresh()（出すたびに文を直す）, off（こども向けでは使わない）
 */
function posterScreen(o) {
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  if (o.off) {
    app.remove();
    return { sync() {}, open() {}, key: () => false, play: () => o.start(), first: () => false, learned() {}, box: () => null };
  }
  const rules = $('rules');
  const title = $('title');
  const KEY = o.slug + ':rules';
  let shown = null;
  let done = false; // 記録を残せない端末でも、教えるのは1回だけ

  function seen() {
    if (done || o.played()) return true;
    try {
      return localStorage.getItem(KEY) === '1';
    } catch (e) {
      return false;
    }
  }
  function blur() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  /** 「遊び方」の札。はじめる前には出さない（はじめての人には、遊びの中で教える）。 */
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
  function play() {
    blur();
    o.start();
  }
  $('goPlay').addEventListener('click', () => play());
  $('goHelp').addEventListener('click', () => open());
  $('titleSound').addEventListener('click', () => o.sound());
  $('rulesGo').addEventListener('click', close);
  rules.addEventListener('click', (e) => {
    if (e.target === rules) close();
  });

  return {
    play,
    open: () => open(),
    /** はじめての人か（まだ教えていないか）。 */
    first: () => !seen(),
    /** 教えおわった。次からは出さない。 */
    learned() {
      done = true;
      try {
        localStorage.setItem(KEY, '1');
      } catch (e) {}
    },
    /** 毎コマ呼ぶ: タイトルのときだけ重ねた画面を出す。 */
    sync(on, muted) {
      if (on !== shown) {
        shown = on;
        app.dataset.screen = on ? 'title' : 'play';
        if (!on && !rules.hidden) close();
        if (on && o.refresh) o.refresh();
      }
      const label = muted ? '音 切' : '音 入';
      const b = $('titleSound');
      if (b.textContent !== label) {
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
    },
    /** 絵を置く場所（CSS px）。 */
    box: () => document.querySelector('.poster-art').getBoundingClientRect(),
  };
}
