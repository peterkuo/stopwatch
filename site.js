'use strict';

function canApplyUpdate() {
  return !watch.running && watch.elapsed === 0 && !watch.laps.length;
}

const launchParams = typeof URLSearchParams === 'function' ? new URLSearchParams(location.search) : null;
const fromWebApps = (typeof window !== 'undefined' && window.__fromWebApps === true) ||
  launchParams?.get('from') === 'webApps';
if (location.protocol !== 'file:' && typeof history !== 'undefined' &&
    (launchParams?.get('from') === 'webApps' || launchParams?.has('__launch'))) {
  const cleanUrl = new URL(location.href);
  if (cleanUrl.searchParams.get('from') === 'webApps') cleanUrl.searchParams.delete('from');
  cleanUrl.searchParams.delete('__launch');
  history.replaceState(history.state, '', cleanUrl.href);
}
const installedMode = !fromWebApps && (navigator.standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches));
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  // On a first, uncontrolled visit the network has already supplied this page.
  if (!workers.controller) {
    workers.ready.then(reg => reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser'))
      .catch(()=>{});
  }
  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    const text = messages[document.documentElement.lang].updates;
    if (typeof setRichText === 'function') setRichText(hint, text);
    else hint.textContent = text;
  }
  button.hidden = !installedMode;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
        // Only reload while the person who requested the update is still here.
        if (document.visibilityState === 'visible' && document.getElementById('info').open &&
            canApplyUpdate()) location.reload();
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// Only explicit language URLs have their own canonical address.
const canonical = document.querySelector('link[rel="canonical"]');
if (canonical) {
  const home = canonical.href;
  const code = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (code) canonical.href = home + '?lang=' + code;
  document.getElementById('language').addEventListener('change', () => { canonical.href = home; });
}

// Count one visible visit, never a timer action or an offline launch.
if (location.origin === 'https://peterkuo.github.io' &&
    ['/stopwatch/', '/stopwatch/index.html'].includes(location.pathname) &&
    navigator.onLine !== false) {
  function loadCounter() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', loadCounter);
    if (navigator.onLine === false) return;
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.dataset.goatcounter = 'https://taione.goatcounter.com/count';
    script.dataset.goatcounterSettings = JSON.stringify({
      path:'/stopwatch/', title:'stopwatch', no_events:true, no_onload:true
    });
    script.src = 'https://gc.zgo.at/count.js';
    script.onload = () => {
      try {
        const counter = window.goatcounter;
        if (!navigator.onLine || !counter || counter.filter()) return;
        // The official script includes location.search even for a fixed path.
        const hit = new URL(counter.url());
        hit.searchParams.delete('q');
        hit.searchParams.delete('r');
        fetch(hit, {mode:'no-cors', credentials:'omit', referrerPolicy:'origin', keepalive:true})
          .catch(() => {});
      } catch { /* Storage restrictions and blockers must not interrupt timing. */ }
    };
    document.head.appendChild(script);
  }
  if (document.visibilityState === 'visible') loadCounter();
  else document.addEventListener('visibilitychange', loadCounter);
}
