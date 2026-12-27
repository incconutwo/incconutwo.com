/**
 * Live pcpicker.ma frame and its handover to the real site.
 *
 * The site is always laid out at the visitor's real window size and only scaled down visually.
 * Growing it to full screen is therefore a pure transform: nothing reflows, and the last frame is
 * the same picture the browser shows after navigating.
 *
 * Phones never load the live site: a tap opens it straight away, so a picture of the homepage does
 * the same job. Only that picture moves, using transforms alone, which keeps weak GPUs smooth.
 */
const OPEN_MS = 650;
const EASE = 'cubic-bezier(0.65, 0, 0.15, 1)';
const REPLY_MS = 6000;
// Longest wait for the live site before shrinking anyway. At the top of the homepage the fallback
// picture already matches what the visitor left, so there is almost nothing to wait for.
const RETURN_WAIT_MS = 2500;
const RETURN_WAIT_HOME_MS = 400;
const RETURN_KEY = 'pcp-return'; // also read by the inline script in PcpickerLive.astro

export function initPcpickerLive() {
  const root = document.getElementById('pcpicker-ma');
  if (!root) return;

  const ORIGIN = root.dataset.origin;
  const $ = (s) => root.querySelector(s);
  const stage = $('.pcp-stage');
  const portal = $('.pcp-portal');
  const picture = portal.querySelector('picture');
  const tryBtn = $('.pcp-try');
  const tryLabel = $('[data-try]');
  const status = $('[data-status]');
  const pathEl = $('[data-path]');
  const enterLink = $('.pcp-enter');
  const note = $('.pcp-note');

  const small = window.matchMedia('(max-width: 767px), (pointer: coarse)');
  const phone = window.matchMedia('(max-width: 767px)'); // same width as the <source> for the picture
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let iframe = null;
  let ready = false; // the live site has answered
  let using = false; // the visitor is interacting inside the frame
  let opening = false;
  let at = { path: '/', y: 0 };
  let scale = 1;
  let crop = 0;
  let replyTimer = 0;

  // ---- Layout -------------------------------------------------------------
  let lastWidth = 0;
  function measure() {
    if (opening || !stage.clientWidth) return;
    // Phones fire resize whenever the URL bar moves; only the width matters there.
    if (small.matches && window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    const w = window.innerWidth;
    portal.style.width = `${w}px`;
    portal.style.height = `${window.innerHeight}px`;
    // Large viewport height, so it still covers the screen when the URL bar slides away
    if (phone.matches) portal.style.height = '100lvh';
    const h = portal.offsetHeight;
    scale = stage.clientWidth / w;
    const visible = phone.matches ? Math.min(h, w * 1.45) : h;
    crop = h - visible;
    portal.style.transform = `scale(${scale})`;
    stage.style.height = `${Math.round(visible * scale)}px`;
  }

  // ---- State --------------------------------------------------------------
  function resolve(path) {
    try {
      const url = new URL(path, ORIGIN);
      return url.origin === ORIGIN ? url : null;
    } catch {
      return null;
    }
  }

  function target(spot = at) {
    const url = resolve(spot.path) || new URL('/', ORIGIN);
    url.hash = `from=incconutwo${spot.y > 0 ? `&y=${spot.y}` : ''}`;
    return url.href;
  }

  function render() {
    root.classList.toggle('is-ready', ready);
    root.classList.toggle('is-using', using);
    if (iframe) iframe.inert = !using;
    note.hidden = !ready;
    pathEl.textContent = at.path.split('?')[0].replace(/^\/$/, '');
    enterLink.href = target();
    status.textContent = using ? 'Press Esc to step out' : ready ? 'Live' : '';
    tryLabel.textContent = ready && !small.matches ? 'Try it right here' : 'Open pcpicker.ma';
  }

  function setUsing(value) {
    if (using === value) return;
    using = value;
    render();
    if (using) iframe.focus({ preventScroll: true });
    else if (document.activeElement === iframe) iframe.blur();
  }

  function onMessage(event) {
    if (!iframe || event.source !== iframe.contentWindow || event.origin !== ORIGIN) return;
    const msg = event.data;
    if (!msg || msg.source !== 'pcpicker') return;

    if (msg.kind === 'release') return setUsing(false);
    if (typeof msg.path !== 'string' || !resolve(msg.path)) return;
    clearTimeout(replyTimer);
    if (opening) return;
    const spot = { path: msg.path, y: Math.max(0, Math.round(Number(msg.y) || 0)) };
    ready = true;
    // "open" may name a page that cannot be framed, so `at` keeps the page the frame is showing.
    if (msg.kind === 'open') return enter(spot);
    at = spot;
    render();
  }

  // ---- Loading the live site ----------------------------------------------
  function load() {
    if (iframe || phone.matches || navigator.connection?.saveData) return;
    iframe = document.createElement('iframe');
    iframe.title = 'pcpicker.ma, live';
    iframe.inert = true;
    iframe.src = at.path === '/' && !at.y ? `${ORIGIN}/` : target();
    // A blocked or failed page still fires "load", so only an answer from the site counts.
    iframe.addEventListener('load', () => {
      clearTimeout(replyTimer);
      replyTimer = setTimeout(() => {
        ready = false;
        using = false;
        at = { path: '/', y: 0 };
        render();
      }, REPLY_MS);
      iframe.contentWindow?.postMessage({ source: 'incconutwo', kind: 'ping' }, ORIGIN);
    });
    portal.append(iframe);
  }

  // ---- Handover -----------------------------------------------------------
  function frames() {
    const r = stage.getBoundingClientRect();
    return [
      {
        transform: `translate(${r.left}px, ${r.top}px) scale(${scale})`,
        clipPath: `inset(0 0 ${crop}px 0 round 0 0 ${16 / scale}px ${16 / scale}px)`,
      },
      { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0 0 0px 0 round 0 0 0px 0px)' },
    ];
  }

  // The end state is written as a real style before animating. Holding it with `fill: forwards` and
  // cancelling later leaves Chrome drawing the frame at the old size.
  function morph(from, to, growing) {
    if (phone.matches) return morphPhone(growing);
    Object.assign(portal.style, to);
    return portal.animate([from, to], { duration: OPEN_MS, easing: EASE }).finished.catch(() => {});
  }

  // clip-path and rounded corners are redrawn on every frame. Here the portal slides up while the
  // picture inside slides down by the same amount, so the portal's own edge does the cropping.
  async function morphPhone(growing) {
    const r = stage.getBoundingClientRect();
    const steps = [
      [
        portal,
        `translate3d(${r.left}px, ${r.top - crop * scale}px, 0) scale(${scale})`,
        'translate3d(0px, 0px, 0) scale(1)',
      ],
      [picture, `translate3d(0, ${crop}px, 0)`, 'translate3d(0, 0px, 0)'],
    ].map(([el, small, full]) => ({ el, from: growing ? small : full, to: growing ? full : small }));

    for (const s of steps) s.el.style.transform = s.from;
    await picture.querySelector('img').decode().catch(() => {});
    // Let the browser draw the starting frame first, so that work is not part of the animation
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const runs = steps.map((s) => {
      s.el.style.transform = s.to;
      return s.el.animate([{ transform: s.from }, { transform: s.to }], { duration: OPEN_MS, easing: EASE });
    });
    await Promise.all(runs.map((a) => a.finished)).catch(() => {});
  }

  // Nothing behind the picture needs to move while it does
  function rest(on) {
    const app = window.gradientApp;
    if (!phone.matches || !app) return;
    if (on) app.renderer?.setAnimationLoop(null);
    else app.start?.();
  }

  function lock(on) {
    rest(on);
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = on && bar ? `${bar}px` : '';
    // On phones this would lay out the whole page again; the portal already takes the touches
    document.documentElement.style.overflow = on && !phone.matches ? 'hidden' : '';
    if (on) window.lenis?.stop();
    else window.lenis?.start();
  }

  async function enter(spot = at) {
    if (opening) return;
    const href = target(spot);
    if (calm.matches || !portal.showPopover) {
      location.href = href;
      return;
    }
    opening = true;
    using = false;
    render();
    stage.style.height = `${stage.offsetHeight}px`;
    const [inStage, full] = frames();
    lock(true);
    portal.classList.add('is-open');
    portal.showPopover(); // top layer: escapes every parent without reloading the frame
    await morph(inStage, full, true);
    try {
      const top = stage.getBoundingClientRect().top;
      sessionStorage.setItem(RETURN_KEY, JSON.stringify({ ...at, top }));
    } catch {}
    location.href = href;
  }

  // Back button, page kept in memory: it is exactly as it was left, so play the handover in reverse.
  function restore(event) {
    if (!event.persisted || !opening) return;
    try {
      sessionStorage.removeItem(RETURN_KEY);
    } catch {}
    shrink();
  }

  // Back button, page reloaded: the inline script in PcpickerLive.astro has already covered the
  // screen. Put the frame back where it was, reload the same page in it, then shrink.
  async function rebuild() {
    const saved = window.__pcpReturn;
    delete window.__pcpReturn;
    if (!saved) return;
    if (typeof saved.path === 'string' && resolve(saved.path)) {
      at = { path: saved.path, y: Math.max(0, Math.round(Number(saved.y) || 0)) };
    }
    lock(true);
    opening = true;
    portal.style.transform = 'none'; // still full screen; measure() has just scaled it
    const place = () => {
      const top = stage.getBoundingClientRect().top + window.scrollY - (Number(saved.top) || 0);
      window.scrollTo({ top, behavior: 'instant' });
    };
    // `opening` ignores messages, so listen for the answer separately
    const answered = new Promise((done) => {
      const listen = (e) => {
        if (!iframe || e.source !== iframe.contentWindow || e.origin !== ORIGIN) return;
        if (e.data?.source !== 'pcpicker') return;
        clearTimeout(replyTimer);
        ready = true;
        render();
        setTimeout(done, 450); // let the live page fade in
      };
      on(window, 'message', listen);
      const home = at.y === 0 && at.path.split('?')[0] === '/';
      setTimeout(done, home ? RETURN_WAIT_HOME_MS : RETURN_WAIT_MS);
    });
    load();
    await answered;
    window.lenis?.stop();
    place();
    await shrink();
    document.documentElement.classList.remove('pcp-returning', 'pcp-elsewhere');
  }

  async function shrink() {
    rest(true);
    const [inStage, full] = frames();
    await morph(full, inStage, false);
    portal.hidePopover();
    portal.classList.remove('is-open');
    portal.style.clipPath = '';
    picture.style.transform = '';
    const y = window.scrollY;
    lock(false);
    window.lenis?.scrollTo(y, { immediate: true, force: true });
    opening = false;
    lastWidth = 0;
    measure();
    render();
  }

  // ---- Events -------------------------------------------------------------
  const life = new AbortController();
  const on = (el, type, fn, opts) => el.addEventListener(type, fn, { signal: life.signal, ...opts });

  on(window, 'message', onMessage);
  on(window, 'resize', measure, { passive: true });
  on(window, 'pageshow', restore);
  on(document, 'keydown', (e) => e.key === 'Escape' && setUsing(false));
  on(document, 'pointerdown', (e) => using && !stage.contains(e.target) && setUsing(false));
  on(enterLink, 'click', (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc.
    e.preventDefault();
    enter();
  });
  on(tryBtn, 'click', () => (ready && !small.matches ? setUsing(true) : enter()));

  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      load();
    },
    { rootMargin: '800px 0px' }
  );
  const seen = new IntersectionObserver(([entry]) => !entry.isIntersecting && setUsing(false));
  const size = new ResizeObserver(measure);
  near.observe(stage);
  seen.observe(stage);
  size.observe(stage);

  document.addEventListener(
    'astro:before-swap',
    () => {
      life.abort();
      near.disconnect();
      seen.disconnect();
      size.disconnect();
      clearTimeout(replyTimer);
    },
    { once: true }
  );

  measure();
  render();
  rebuild();
}
