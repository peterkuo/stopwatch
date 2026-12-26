'use strict';

const SCHEMA_VERSION = 1;

function initialWatch() {
  return {schemaVersion:SCHEMA_VERSION, running:false, elapsed:0, started:0, laps:[]};
}

// Record timestamps only at state transitions. Frames never advance the clock.
function reading(w, now) {
  return w.elapsed + (w.running ? Math.max(0, now - w.started) : 0);
}

function toggle(w, now) {
  w.elapsed = reading(w, now);
  w.running = !w.running;
  w.started = w.running ? now : 0;
}

function record(w, now) {
  if (w.running) w.laps.push(reading(w, now));
}

const pad = n => String(n).padStart(2,'0');
function format(ms) {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  return (hours ? pad(hours) + ':' : '') + pad(Math.floor(seconds / 60) % 60) +
    ':' + pad(seconds % 60) + '.' + pad(Math.floor(ms / 10) % 100);
}

function restore(raw) {
  try {
    const w = JSON.parse(raw);
    const valid = n => Number.isSafeInteger(n) && n >= 0;
    if (!w || typeof w !== 'object' || Array.isArray(w)) return initialWatch();
    const hasSchema = Object.prototype.hasOwnProperty.call(w, 'schemaVersion');
    if (hasSchema && w.schemaVersion !== SCHEMA_VERSION) return initialWatch();
    if (typeof w.running === 'boolean' && valid(w.elapsed) && valid(w.started) &&
        Array.isArray(w.laps) && w.laps.every(valid)) {
      return {schemaVersion:SCHEMA_VERSION, running:w.running, elapsed:w.elapsed, started:w.started, laps:w.laps};
    }
  } catch {}
  return initialWatch();
}

function setRichText(node, text) {
  if (typeof text !== 'string' || !text.includes('**')) {
    node.textContent = text;
    return;
  }
  const parts = text.split(/\*\*([^*]+)\*\*/g);
  node.replaceChildren();
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = parts[i];
      node.append(strong);
    } else {
      node.append(document.createTextNode(parts[i]));
    }
  }
}

function lapSplits(laps) {
  return laps.map((total, i) => Math.max(0, total - (laps[i - 1] || 0)));
}

function lapExtremes(laps) {
  if (!Array.isArray(laps) || laps.length < 2) return { best: -1, worst: -1 };
  const splits = lapSplits(laps);
  let min = Infinity, max = -Infinity;
  for (const ms of splits) {
    if (ms < min) min = ms;
    if (ms > max) max = ms;
  }
  if (min === max) return { best: -1, worst: -1 };
  return { best: min, worst: max };
}

function formatLapsText(laps, t) {
  const splits = lapSplits(laps);
  const { best, worst } = lapExtremes(laps);
  const lapLabel = (t && t.lap) || 'Lap';
  const fastest = (t && t.fastestLap) || 'Fastest';
  const slowest = (t && t.slowestLap) || 'Slowest';
  return laps.map((total, i) => {
    const tag = splits[i] === best ? ` (${fastest})` : splits[i] === worst ? ` (${slowest})` : '';
    return `${lapLabel} ${i + 1}\t${format(splits[i])}\t${format(total)}${tag}`;
  }).join('\n');
}

let watch = initialWatch();
if (typeof module !== 'undefined') module.exports = {SCHEMA_VERSION, initialWatch, reading, toggle, record, format, restore, lapSplits, lapExtremes, formatLapsText};
if (typeof document !== 'undefined') init();

function init() {
  const el = id => document.getElementById(id);
  const storageKey = 'webStopwatch.language';
  const language = el('language');
  const dialog = el('info');
  const key = 'webStopwatch.session';
  let temporary = false;
  try { watch = restore(localStorage.getItem(key)); } catch { temporary = true; }
  const params = typeof URLSearchParams === 'function' ? new URLSearchParams(location.search) : null;
  let choice = matchLanguage(params?.get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

  const shareStatus = el('shareStatus');
  const shareToast = el('shareToast');
  const lapsToast = el('lapsToast');
  const historyDialog = el('history');
  const confirmResetDialog = el('confirmReset');
  let toastTimer;
  let lapsToastTimer;
  function clearShareFeedback() {
    clearTimeout(toastTimer);
    shareStatus.textContent = '';
    shareStatus.hidden = true;
    shareToast.classList.remove('show');
    shareToast.textContent = '';
  }
  function clearLapsFeedback() {
    clearTimeout(lapsToastTimer);
    if (!lapsToast) return;
    lapsToast.classList.remove('show');
    lapsToast.textContent = '';
  }
  function showToast(text) {
    clearTimeout(toastTimer);
    shareToast.textContent = text;
    shareToast.classList.add('show');
    toastTimer = setTimeout(() => {
      shareToast.classList.remove('show');
    }, 1800);
  }
  function showLapsToast(text) {
    if (!lapsToast) return;
    clearTimeout(lapsToastTimer);
    lapsToast.textContent = text;
    lapsToast.classList.add('show');
    lapsToastTimer = setTimeout(() => {
      lapsToast.classList.remove('show');
    }, 1800);
  }

  let wakeLock = null;
  let wakeLockPending = false;
  function releaseWakeLock() {
    if (!wakeLock) return;
    const current = wakeLock;
    wakeLock = null;
    try { current.release().catch(() => {}); } catch {}
  }
  function syncWakeLock() {
    if (!watch.running || document.hidden) {
      releaseWakeLock();
      return;
    }
    if (wakeLock || wakeLockPending || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    wakeLockPending = true;
    navigator.wakeLock.request('screen').then(sentinel => {
      wakeLockPending = false;
      if (!watch.running || document.hidden) {
        try { sentinel.release().catch(() => {}); } catch {}
        return;
      }
      wakeLock = sentinel;
      if (typeof sentinel.addEventListener === 'function') {
        sentinel.addEventListener('release', () => {
          if (wakeLock === sentinel) wakeLock = null;
        });
      }
    }).catch(() => {
      wakeLockPending = false;
    });
  }

  function translate() {
    const code = choice || detectLanguage(navigator.languages, navigator.language);
    const t = messages[code];
    document.documentElement.lang = code;
    updateInstallName(code);
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    el('closeLaps').setAttribute('aria-label',t.close);
    el('moreApps').setAttribute('aria-label',t.moreAppsAria);
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language','help','close']) el(id).setAttribute('aria-label',t[id]);
    for (const node of document.querySelectorAll('[data-text]')) setRichText(node, t[node.dataset.text]);
    clearShareFeedback();
    controls();
  }
  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(storageKey, choice);
      else localStorage.removeItem(storageKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null,'',url);
    }
    translate();
  };
  window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
  el('help').onclick = () => openDialog(dialog);
  const shareUrl = 'https://peterkuo.github.io/stopwatch/';
  el('share').onclick = async () => {
    const t = words();
    clearShareFeedback();
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: shareUrl });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t.shareCopied);
    } catch {
      shareStatus.textContent = t.shareFallback + ' ' + shareUrl;
      shareStatus.hidden = false;
    }
  };


  const dial = el('face').parentElement;
  const scale = el('scale');
  const whole = el('whole');
  const fraction = el('fraction');
  const value = el('value');
  const hand = el('hand');
  const arc = el('arc');
  const primary = el('primary');
  const secondary = el('secondary');
  const last = el('last');
  const state = el('state').firstElementChild;
  const words = () => messages[document.documentElement.lang];

  function drawScale() {
    const make = (type, props) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', type);
      for (const [key,v] of Object.entries(props)) node.setAttribute(key,v);
      scale.append(node);
      return node;
    };
    for (let i=0; i<120; i++) {
      const major = i%10 === 0;
      make('line', {x1:300, x2:300, y1:24, y2:major ? 58 : i%2 ? 34 : 43,
        class:major ? 'major' : i%2 ? 'tick' : 'second', transform:'rotate('+i*3+' 300 300)'});
      if (i%20 === 0) {
        const a = i*Math.PI/60;
        make('text',{x:300+210*Math.sin(a), y:309-210*Math.cos(a),'text-anchor':'middle'}).textContent = i ? i/2 : 60;
      }
    }
  }

  function openDialog(panel) {
    if (panel === dialog) clearShareFeedback();
    if (panel === historyDialog) clearLapsFeedback();
    panel.showModal();
    panel.scrollTop = 0;
  }
  dialog.addEventListener('close', clearShareFeedback);
  historyDialog.addEventListener('close', clearLapsFeedback);

  function save() {
    try {
      localStorage.setItem(key,JSON.stringify(watch));
      temporary = false;
    } catch { temporary = true; }
  }

  function fitKeys() {
    for (const button of [primary,secondary]) {
      const text = button.lastElementChild;
      text.style.fontSize = '';
      const max = button.clientWidth * .79;
      if (text.offsetWidth > max) {
        text.style.fontSize = parseFloat(getComputedStyle(text).fontSize) * max / text.offsetWidth + 'px';
      }
    }
  }

  // System numeral widths differ by device. Leave room for the two longest ticks.
  function fitReading() {
    const limit = dial.clientWidth * .75;
    if (!limit || !value.offsetWidth) return;
    const ratio = Math.min(1, limit / value.offsetWidth);
    value.style.transform = 'translate(-50%,-50%) scaleX(' + ratio + ')';
  }

  function split(i) {
    return format(Math.max(0,watch.laps[i] - (watch.laps[i-1] || 0)));
  }

  function controls() {
    const t = words();
    const paused = !watch.running && (watch.elapsed > 0 || watch.laps.length > 0);
    document.body.classList.toggle('running',watch.running);
    document.body.classList.toggle('paused',paused);
    state.textContent = watch.running ? t.running : paused ? t.paused : t.ready;
    primary.lastElementChild.textContent = watch.running ? t.pause : paused ? t.resume : t.start;
    secondary.lastElementChild.textContent = paused ? t.reset : t.lap;
    secondary.disabled = !paused && !watch.running;
    const n = watch.laps.length;
    last.hidden = n === 0;
    if (n) {
      el('lapNumber').textContent = n;
      el('split').textContent = split(n-1);
      last.setAttribute('aria-label',t.laps + ' · ' + n + ' · ' + split(n-1));
    }
    el('notice').hidden = !temporary;
    fitKeys();
  }

  function render(now) {
    const ms = reading(watch,now);
    const time = format(ms);
    const big = time.slice(0,-3);
    if (whole.textContent !== big) {
      const changedLength = big.length !== whole.textContent.length;
      whole.textContent = big;
      value.className = big.length > 8 ? 'long' : big.length > 5 ? 'hours' : '';
      if (changedLength) fitReading();
    }
    fraction.textContent = time.slice(-3);
    const sec = ms % 60000 / 1000;
    hand.setAttribute('transform','rotate('+sec*6+' 300 300)');
    arc.setAttribute('stroke-dasharray',sec+' 60');
  }

  let frame;
  function paint() {
    render(Date.now());
    if (watch.running && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    controls();
    paint();
    syncWakeLock();
  }

  function changed() {
    save();
    refresh();
  }

  primary.onclick = () => {
    toggle(watch,Date.now());
    changed();
  };
  secondary.onclick = () => {
    if (watch.running) {
      record(watch,Date.now());
      changed();
    } else {
      el('result').textContent = format(watch.elapsed);
      const resetLaps = el('resetLaps');
      if (resetLaps) {
        if (watch.laps.length > 0) {
          const t = words();
          resetLaps.textContent = (t.resetLapsCount || 'Clears {n} laps').replace('{n}', String(watch.laps.length));
          resetLaps.hidden = false;
        } else {
          resetLaps.textContent = '';
          resetLaps.hidden = true;
        }
      }
      openDialog(confirmResetDialog);
    }
  };
  el('reset').onclick = () => {
    watch = initialWatch();
    changed();
  };
  last.onclick = () => {
    const rows = el('rows');
    rows.replaceChildren();
    const t = words();
    const splits = lapSplits(watch.laps);
    const { best, worst } = lapExtremes(watch.laps);
    for (let i=watch.laps.length-1; i>=0; i--) {
      const row = rows.insertRow();
      const isBest = splits[i] === best;
      const isWorst = splits[i] === worst;
      if (isBest) row.className = 'best';
      else if (isWorst) row.className = 'worst';
      const numCell = row.insertCell();
      numCell.dir = 'ltr';
      numCell.append(document.createTextNode(String(i + 1)));
      if (isBest || isWorst) {
        const badge = document.createElement('span');
        badge.className = 'lap-badge';
        badge.textContent = isBest ? t.fastestLap : t.slowestLap;
        numCell.append(badge);
      }
      for (const text of [format(splits[i]), format(watch.laps[i])]) {
        const cell = row.insertCell();
        cell.dir = 'ltr';
        cell.textContent = text;
      }
    }
    openDialog(historyDialog);
  };
  const copyLapsBtn = el('copyLaps');
  if (copyLapsBtn) {
    copyLapsBtn.onclick = async () => {
      if (!watch.laps.length) return;
      const t = words();
      const payload = formatLapsText(watch.laps, t);
      try {
        await navigator.clipboard.writeText(payload);
        showLapsToast(t.lapsCopied);
      } catch {
        showLapsToast(t.lapsCopyFailed);
      }
    };
  }

  // Native buttons handle Enter and Space. Holding Enter/Space must not repeat actions.
  // '?' opens Help; Space starts/pauses/resumes; L records a lap while running; native <dialog> handles Escape.
  document.addEventListener('keydown', event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') && event.target instanceof HTMLButtonElement) {
      event.preventDefault();
    }
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
    if (dialog.open || historyDialog.open || confirmResetDialog.open) return;
    if (event.key === '?') {
      event.preventDefault();
      openDialog(dialog);
      return;
    }
    if (event.code === 'Space' || event.key === ' ') {
      if (target instanceof HTMLElement && target.closest('button, a, summary')) return;
      event.preventDefault();
      primary.click();
      return;
    }
    if (event.key === 'l' || event.key === 'L') {
      if (watch.running) {
        event.preventDefault();
        secondary.click();
      }
    }
  });
  // Allow tapping outside non-destructive dialogs to close them (never Confirm Reset).
  for (const panel of [dialog, historyDialog]) {
    let pressedOutside = false;
    panel.addEventListener('pointerdown', event => { pressedOutside = event.target === panel; });
    panel.addEventListener('click', event => {
      if (pressedOutside && event.target === panel) panel.close();
      pressedOutside = false;
    });
  }
  function installRecovery() {
    const panel = el('fatalNotice');
    const resetBtn = el('fatalReset');
    const reloadBtn = el('fatalReload');
    if (!panel || !resetBtn || !reloadBtn) return;
    const show = () => {
      try {
        const t = (typeof messages !== 'undefined' && messages[document.documentElement.lang]) || {};
        el('fatalText').textContent = t.fatalTitle || 'Something went wrong.';
        resetBtn.textContent = t.fatalReset || 'Reset settings';
        reloadBtn.textContent = t.fatalReload || 'Reload';
      } catch {}
      panel.hidden = false;
    };
    const shouldIgnore = message => {
      const text = String(message || '');
      return !text || text === 'Script error.' || /ResizeObserver loop/i.test(text);
    };
    window.addEventListener('error', event => {
      if (event && event.filename && location.origin && location.origin !== 'null' && !event.filename.startsWith(location.origin)) return;
      if (shouldIgnore(event && event.message) && !(event && event.error)) return;
      show();
    });
    window.addEventListener('unhandledrejection', event => {
      const reason = event && event.reason;
      if (reason && reason.name === 'AbortError') return;
      show();
    });
    resetBtn.onclick = () => {
      try { localStorage.removeItem(key); } catch {}
      try { localStorage.removeItem(storageKey); } catch {}
      watch = initialWatch();
      choice = null;
      temporary = false;
      panel.hidden = true;
      try { translate(); } catch {}
      try { refresh(); } catch {}
    };
    reloadBtn.onclick = () => {
      try { window.location.assign(window.location.href); } catch {}
    };
  }
  function sync() {
    if (!temporary) {
      try { watch = restore(localStorage.getItem(key)); } catch { temporary = true; }
    }
    el('confirmReset').close();
    el('history').close();
    refresh();
  }
  window.addEventListener('storage',event => { if (event.key === key || event.key === null) sync(); });
  window.addEventListener('pageshow',event => { if (event.persisted) sync(); });
  document.addEventListener('visibilitychange',refresh);
  const layout = () => { fitKeys(); fitReading(); };
  window.addEventListener('resize',layout);
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(dial);
  installRecovery();
  drawScale();
  translate();
  fitReading();
  paint();
  syncWakeLock();
}
