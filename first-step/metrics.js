/* The only choices read here are analytics consent and the LP language. */
(() => {
  'use strict';
  const routes = {'/first-step/': 'ja', '/en/first-step/': 'en'};
  const here = location.pathname.replace(/index\.html$/, '');
  const lang = routes[here];
  if (!lang || location.origin !== 'https://fenworkssupport-rgb.github.io') return;
  const notice = document.getElementById('lp-notice');
  const settings = document.getElementById('lp-settings');
  const storageKey = 'fen.website.consent.v1';
  const lifetime = 90 * 86400000;
  const storeLinks = [...document.querySelectorAll('a[href^="https://apps.apple.com/"]')];
  let frame, ready = false, pendingClicks = 0, timer;
  const original = storeLinks.map(a => a.href);
  const qr = document.querySelector('.qr img');
  const originalQr = qr.getAttribute('src');

  // Only fixed categories leave the top-level page. No free-form URL or input values.
  function channel() {
    const source = new URLSearchParams(location.search).get('utm_source');
    if (['x','twitter','instagram','facebook','youtube','line','social'].includes(source)) return 'social';
    if (['share','qr','email'].includes(source)) return 'shared';
    if (!document.referrer) return 'unknown';
    try {
      const from = new URL(document.referrer);
      if (from.origin === location.origin) {
        if (from.pathname.includes('/guides/')) return 'guide';
        if (from.pathname.includes('/first-step/')) return 'language';
        return 'home';
      }
      if (/(^|\.)(google\.(com|co\.jp|[a-z]{2})|bing\.com|yahoo\.(com|co\.jp)|duckduckgo\.com|search\.yahoo\.co\.jp)$/.test(from.hostname)) return 'search';
      if (/(^|\.)(x\.com|t\.co|twitter\.com|facebook\.com|instagram\.com|line\.me|youtube\.com|youtu\.be|threads\.net)$/.test(from.hostname)) return 'social';
      return 'referral';
    } catch { return 'unknown'; }
  }

  function readChoice() {
    try {
      const item = JSON.parse(localStorage.getItem(storageKey));
      if (item && ['yes','no'].includes(item.value) && item.until > Date.now() && item.until <= Date.now() + lifetime) return item;
    } catch {}
    return null;
  }
  function setCampaign(enabled) {
    storeLinks.forEach((a, i) => {
      a.href = enabled && a.dataset.campaign ? a.dataset.campaign : original[i];
    });
    qr.setAttribute('src', enabled && qr.dataset.campaign ? qr.dataset.campaign : originalQr);
  }
  function stop() {
    setCampaign(false);
    if (frame) frame.remove();
    frame = null;
    ready = false;
    pendingClicks = 0;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (/^fenlp_+ga(?:_|$)/.test(name)) {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Secure';
      }
    }
  }
  function send(kind) {
    frame.contentWindow.postMessage({kind, lang, source:channel()}, location.origin);
  }
  function start() {
    if (frame) return;
    setCampaign(true);
    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Site analytics';
    frame.referrerPolicy = 'no-referrer';
    frame.src = '/first-step/measure.html';
    document.body.append(frame);
  }
  window.addEventListener('message', e => {
    if (!frame || ready || e.source !== frame.contentWindow || e.origin !== location.origin || e.data !== 'fenlp-ready') return;
    ready = true;
    send('view');
    while (pendingClicks > 0) { pendingClicks--; send('store'); }
  });
  function apply(choice) {
    clearTimeout(timer);
    notice.hidden = !!choice;
    if (choice?.value === 'yes') {
      start();
      timer = setTimeout(() => apply(readChoice()), Math.min(86400000, Math.max(1,choice.until - Date.now())));
    } else stop();
  }
  function choose(value) {
    const choice = {value, until:Date.now()+lifetime};
    try { localStorage.setItem(storageKey, JSON.stringify(choice)); } catch {}
    apply(choice);
  }
  for (const link of storeLinks) {
    link.addEventListener('click', () => {
      if (!frame) return;
      if (ready) send('store');
      else pendingClicks++;
    });
  }
  for (const button of notice.querySelectorAll('button[data-choice]')) {
    button.addEventListener('click', () => choose(button.dataset.choice));
  }
  document.querySelector('#story').after(notice);
  settings.hidden = false;
  settings.addEventListener('click', () => {
    notice.hidden = false;
    if (getComputedStyle(notice).position !== 'fixed') notice.scrollIntoView({block:'center'});
    notice.querySelector('button').focus({preventScroll:true});
  });
  window.addEventListener('storage', e => { if (!e.key || e.key === storageKey) apply(readChoice()); });
  window.addEventListener('pageshow', e => { if (e.persisted) apply(readChoice()); });
  apply(readChoice());
})();
