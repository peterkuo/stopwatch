import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const directoryLink = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/;
  assert.match(html, directoryLink);
  assert.doesNotMatch(html.replace(directoryLink, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('R042 version credit and directory link exist in online and offline pages', () => {
  const moreAppsLink = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/;
  for (const file of ['index.html', 'offline.html']) {
    const html = read(file);
    assert.match(html, /<span class="release" dir="ltr"><small id="version"><\/small> <small class="credit">by TaiOne<\/small><\/span>/, file);
    assert.match(html, moreAppsLink, file);
  }
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne') && t.moreApps.includes('↗'), lang + ' moreApps');
    assert.ok(t.moreAppsAria?.includes('TaiOne') && t.moreAppsAria !== t.moreApps, lang + ' moreAppsAria');
  }
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes installed and browser updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const watch of [initialWatch(), {...initialWatch(), running:true}, {...initialWatch(), elapsed:100}]) {
    const busy = watch.running || watch.elapsed > 0;
    let checks = 0, reloads = 0;
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      info:{open:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:() => null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', watch,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

const {initialWatch, reading, toggle, record, format, restore, lapSplits, lapExtremes, formatLapsText} = createRequire(import.meta.url)('../app.js');

test('stopwatch uses elapsed time across sleep, pause, reload and resume', () => {
  const w = initialWatch();
  assert.equal(format(reading(w, 123)), '00:00.00');
  toggle(w, 150);
  assert.equal(reading(w, 125), 0);
  assert.equal(format(reading(w, 60149)), '00:59.99');
  assert.equal(format(reading(w, 60150)), '01:00.00');
  const reopened = restore(JSON.stringify(w));
  toggle(reopened, 3600150);
  assert.equal(format(reading(reopened, 9000000)), '01:00:00.00');
  toggle(reopened, 9000000);
  assert.equal(format(reading(reopened, 9003210)), '01:00:03.21');
  assert.equal(format(360000000), '100:00:00.00');
});

test('laps keep cumulative timestamps, ignore pauses and never reset the watch', () => {
  const w = initialWatch();
  record(w, 0);
  toggle(w, 100);
  record(w, 235);
  toggle(w, 300);
  record(w, 400);
  toggle(w, 600);
  record(w, 660);
  assert.deepEqual(w.laps, [135,260]);
  assert.equal(reading(w, 700), 300);
  assert.deepEqual(restore(JSON.stringify(w)), w);
});

test('corrupt or unavailable storage starts clean and legacy schema migrates safely', () => {
  for (const raw of [null, '', '{', '[]', '{"running":true}', '{"elapsed":0,"started":0,"running":false,"laps":[-1]}',
    '{"schemaVersion":2,"elapsed":10,"started":0,"running":false,"laps":[]}',
    '{"schemaVersion":"bad","elapsed":10,"started":0,"running":false,"laps":[]}'])
    assert.deepEqual(restore(raw), initialWatch());
  const legacy = restore('{"elapsed":1234,"started":0,"running":false,"laps":[500]}');
  assert.deepEqual(legacy, {schemaVersion:1, elapsed:1234, started:0, running:false, laps:[500]});
});

test('the public homepage and every language have matching alternates and sitemap URLs', () => {
  const home = 'https://peterkuo.github.io/stopwatch/';
  const html = read('index.html');
  assert.ok(html.includes('<link rel="canonical" href="' + home + '">'));
  const expected = [['x-default',home], ...Object.keys(messages).map(code => [code,home+'?lang='+code])];
  const links = [...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => m.slice(1));
  assert.deepEqual(links, expected);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]), expected.map(pair=>pair[1]));
});

function simulateVisit(url, online = true) {
  const scripts = [], hits = [];
  const document = {
    visibilityState:'visible', querySelector:()=>null, removeEventListener(){},
    createElement:tag => ({tag, dataset:{}}),
    head:{appendChild:script => scripts.push(script)}
  };
  const goatcounter = {
    filter:()=>false,
    url:()=>'https://taione.goatcounter.com/count?p=%2Fstopwatch%2F&t=stopwatch&q=private&r=private&b=153'
  };
  runInNewContext(read('site.js'), {
    document, window:{goatcounter}, navigator:{onLine:online}, location:new URL(url), URL,
    fetch:async hit => { hits.push(hit); }
  });
  return {scripts,hits,goatcounter};
}

test('one fixed GoatCounter page view without query, referrer or events', () => {
  for (const path of ['', 'index.html']) {
    const {scripts,hits} = simulateVisit('https://peterkuo.github.io/stopwatch/'+path+'?lang=ja&test=private');
    assert.equal(scripts.length,1);
    const [script] = scripts;
    assert.equal(script.src,'https://gc.zgo.at/count.js');
    assert.equal(script.dataset.goatcounter,'https://taione.goatcounter.com/count');
    assert.deepEqual(JSON.parse(script.dataset.goatcounterSettings),
      {path:'/stopwatch/', title:'stopwatch', no_events:true, no_onload:true});
    assert.equal(hits.length,0);
    script.onload();
    assert.equal(hits.length,1);
    assert.deepEqual(Object.fromEntries(hits[0].searchParams),{p:'/stopwatch/',t:'stopwatch',b:'153'});
  }
});

test('no analytics outside production, in offline files, or when disabled', () => {
  const home = 'https://peterkuo.github.io/stopwatch/';
  for (const url of ['http://localhost:4173/stopwatch/', 'file:///webStopwatch.html',
    'https://example.org/stopwatch/', 'https://peterkuo.github.io/webTimer/',
    home+'offline.html', home+'preview/']) assert.equal(simulateVisit(url).scripts.length,0);
  assert.equal(simulateVisit(home,false).scripts.length,0);
  const {scripts,goatcounter,hits} = simulateVisit(home);
  goatcounter.filter = () => 'disabled';
  scripts[0].onload();
  goatcounter.filter = () => { throw Error('storage blocked'); };
  scripts[0].onload();
  assert.equal(hits.length,0);
  assert.doesNotMatch(read('sw.js')+read('offline.html'),/goatcounter|gc\.zgo\.at/i);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
  // R037: from=webApps routes to browser cache without advancing installed cache and cleans URL.
  online=4;
  const fromDir = await open('?from=webApps&lang=zh-TW');
  assert.match(fromDir, /__assets=browser.*4$/);
  assert.match(fromDir, /__fromWebApps=true/);
  assert.match(fromDir, /delete\("from"\)/);
  assert.deepEqual(state,{manual:1,browser:4});
});

test('R037 from=webApps overrides standalone display mode and cleans internal params', () => {
  const replaced = [], primed = [];
  const elements = {update:{hidden:false}, updateStatus:{dataset:{}}, language:{addEventListener(){}}, info:{open:false}};
  const hint = {dataset:{text:'browserUpdates'}, textContent:''};
  const document = {documentElement:{lang:'zh-TW'}, visibilityState:'visible',
    getElementById:id => elements[id], querySelector:s => s === '[data-text="browserUpdates"]' ? hint : null};
  const active = {postMessage(msg){ primed.push(msg); }};
  const navigator = {standalone:true, serviceWorker:{controller:null, register:async () => ({}), ready:Promise.resolve({active})}};
  const history = {state:null, replaceState(_s,_t,url){ replaced.push(url); }};
  runInNewContext(read('site.js'), {
    document, navigator, messages, RELEASE:'v012', watch:initialWatch(), history, window:{},
    matchLanguage:() => null, URLSearchParams, URL, MessageChannel, setTimeout, clearTimeout,
    location:{protocol:'https:', href:'https://peterkuo.github.io/stopwatch/?lang=zh-TW&from=webApps&__launch=browser', search:'?lang=zh-TW&from=webApps&__launch=browser'}
  });
  assert.equal(elements.update.hidden, true);
  assert.equal(hint.dataset.text, 'browserUpdates');
  assert.deepEqual(replaced, ['https://peterkuo.github.io/stopwatch/?lang=zh-TW']);
  return new Promise(resolve => setImmediate(() => {
    assert.deepEqual(primed, ['prime-browser']);
    resolve();
  }));
});

test('R053 share button at top of Help and R034 bold key points in all 18 languages', () => {
  for (const file of ['index.html', 'offline.html']) {
    const html = read(file);
    assert.match(html, /<dialog id="info"[\s\S]*?<\/form>\s*<div class="share-box">[\s\S]*?id="share"[\s\S]*?data-text="how"/, file);
  }
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['share', 'shareCopied', 'shareFallback']) assert.ok(t[key]?.trim(), lang + ' ' + key);
    for (const key of ['how', 'limits']) {
      const count = (t[key].match(/\*\*/g) || []).length;
      assert.ok(count >= 2 && count % 2 === 0, lang + ' ' + key + ' bold markers');
    }
  }
});

test('R2 tokens, reduced motion, Open Graph, toast, recovery UI and 18-language recovery strings', () => {
  const index = read('index.html');
  const offline = read('offline.html');
  const css = read('style.css');
  for (const prop of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
    assert.match(index, new RegExp(`<meta property="${prop}" content="[^"]+">`), prop);
  }
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:']) {
    assert.ok(css.includes(token), 'missing token ' + token);
  }
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.toast\.show/);
  for (const file of [index, offline]) {
    for (const id of ['id="shareToast"', 'id="fatalNotice"', 'id="fatalReset"', 'id="fatalReload"']) {
      assert.ok(file.includes(id), 'missing ' + id);
    }
    assert.doesNotMatch(file, /localStorage\.clear\(/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['fatalTitle', 'fatalReset', 'fatalReload']) assert.ok(t[key]?.trim(), lang + ' ' + key);
  }
});

test('v014 lap extremes, lap copy text, Wake Lock, Space/L shortcuts, reset lap count and install guide', () => {
  assert.deepEqual(lapSplits([1000, 2500, 3200]), [1000, 1500, 700]);
  assert.deepEqual(lapExtremes([]), { best: -1, worst: -1 });
  assert.deepEqual(lapExtremes([1000]), { best: -1, worst: -1 });
  assert.deepEqual(lapExtremes([1000, 2000]), { best: -1, worst: -1 });
  assert.deepEqual(lapExtremes([1000, 2500, 3200]), { best: 700, worst: 1500 });
  const text = formatLapsText([1000, 2500, 3200], messages.en);
  assert.equal(text, [
    'Lap 1\t00:01.00\t00:01.00',
    'Lap 2\t00:01.50\t00:02.50 (Slowest)',
    'Lap 3\t00:00.70\t00:03.20 (Fastest)'
  ].join('\n'));

  const index = read('index.html');
  const offline = read('offline.html');
  const css = read('style.css');
  const app = read('app.js');
  assert.match(index, /<details id="installGuide">/);
  assert.match(css, /#result\s*\{[^}]*font-variant-numeric:\s*tabular-nums/);
  assert.match(app, /navigator\.wakeLock/);
  assert.match(app, /event\.code === 'Space'/);
  assert.match(app, /event\.key === 'l' \|\| event\.key === 'L'/);
  for (const file of [index, offline]) {
    for (const id of ['id="copyLaps"', 'id="lapsToast"', 'id="resetLaps"']) {
      assert.ok(file.includes(id), 'missing ' + id);
    }
  }
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['copyLaps', 'lapsCopied', 'lapsCopyFailed', 'fastestLap', 'slowestLap', 'installGuide']) {
      assert.ok(t[key]?.trim(), lang + ' ' + key);
    }
    assert.ok(t.resetLapsCount?.includes('{n}'), lang + ' resetLapsCount');
  }
});
