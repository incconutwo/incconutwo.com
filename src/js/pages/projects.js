/**
 * Projects section: the list below the pcpicker.ma showcase.
 * Markup is rendered by Projects.astro. Wide screens show one project at a time beside the list;
 * small screens expand rows in place.
 */
import { initPcpickerLive } from './pcpicker-live.js';

const n = (v) => Number(v).toLocaleString('en-US');

function initList(section) {
  const wide = window.matchMedia('(min-width: 1024px)');
  const items = [...section.querySelectorAll('.work-item')];
  const filters = [...section.querySelectorAll('.work-filter')];

  const setOpen = (item, open) => {
    item.toggleAttribute('data-open', open);
    item.querySelector('.work-row').setAttribute('aria-expanded', String(open));
  };
  const refresh = () => window.ScrollTrigger?.refresh();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const list = section.querySelector('.work-list');
  const bar = section.querySelector('.work-filters');
  const root = document.documentElement;

  // One marker slides between choices instead of each choice switching its own border
  const marker = (parent, tag) => {
    const el = document.createElement(tag);
    el.className = 'work-slider';
    el.setAttribute('aria-hidden', 'true');
    parent.append(el);
    return el;
  };
  const rowMark = marker(list, 'li');
  const tabMark = marker(bar, 'span');
  list.classList.add('has-slider');
  bar.classList.add('has-slider');

  const place = () => {
    const tab = filters.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (tab) tabMark.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth})`;
    const row = items.find((el) => !el.hidden && el.hasAttribute('data-open'))?.querySelector('.work-row');
    if (row && wide.matches) {
      rowMark.style.transform = `translateY(${row.offsetTop + row.offsetHeight - 2}px)`;
      rowMark.style.width = `${row.offsetWidth}px`;
    }
  };

  let index = 0;
  const select = (item) => {
    if (wide.matches) {
      const next = items.indexOf(item);
      // The new details come from the side of the list the pointer moved towards
      section.style.setProperty('--from', next < index ? '-18px' : '18px');
      index = next;
      items.forEach((el) => setOpen(el, el === item));
      place();
    } else setOpen(item, !item.hasAttribute('data-open'));
  };

  const syncLayout = () => {
    if (wide.matches) {
      const visible = items.filter((el) => !el.hidden);
      const current = visible.find((el) => el.hasAttribute('data-open')) || visible[0];
      items.forEach((el) => setOpen(el, el === current));
    } else {
      items.forEach((el) => setOpen(el, false));
    }
    place();
    refresh();
  };

  items.forEach((item) => {
    item.querySelector('.work-row').addEventListener('click', () => select(item));
    item.querySelector('.work-detail').addEventListener('transitionend', (e) => {
      if (e.propertyName === 'grid-template-rows') refresh();
    });
  });

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      filters.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const key = btn.dataset.filter;
      const apply = () => {
        items.forEach((el) => {
          el.hidden = key !== 'all' && !el.dataset.kinds.split(' ').includes(key);
        });
        syncLayout();
      };
      if (!document.startViewTransition || calm.matches) return apply();
      // Named only for the duration, so rows glide to their new places
      const rows = items.map((el) => el.querySelector('.work-row'));
      rows.forEach((row, i) => (row.style.viewTransitionName = `work-row-${i}`));
      root.classList.add('vt-list');
      document.startViewTransition(apply).finished.finally(() => {
        rows.forEach((row) => (row.style.viewTransitionName = ''));
        root.classList.remove('vt-list');
      });
    });
  });

  wide.addEventListener('change', syncLayout);
  syncLayout();
  // Fonts, live numbers and window size all move the rows
  const size = new ResizeObserver(place);
  [list, bar, ...filters, ...items.map((el) => el.querySelector('.work-row'))].forEach((el) => size.observe(el));
  // Only animate the markers once they are where they belong
  requestAnimationFrame(() => requestAnimationFrame(() => section.classList.add('is-settled')));

  // Deep links such as /#twitter-flags
  const linked = items.find((el) => el.dataset.id === location.hash.slice(1));
  if (linked) {
    if (wide.matches) select(linked);
    else setOpen(linked, true);
  }
}

function initScreenshots(section) {
  const dialog = section.querySelector('#shotDialog');
  const img = dialog.querySelector('img');
  const root = document.documentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let thumb = null;
  let busy = false;

  // The thumbnail and the large picture share one name, so the browser morphs between them
  const morph = async (from, to, update) => {
    if (!document.startViewTransition || calm.matches || !from) return update();
    busy = true;
    from.style.viewTransitionName = 'shot';
    dialog.style.viewTransitionName = 'shot-backdrop';
    root.classList.add('vt-shot');
    const transition = document.startViewTransition(() => {
      from.style.viewTransitionName = '';
      update();
      to.style.viewTransitionName = 'shot';
    });
    await transition.finished.catch(() => {});
    to.style.viewTransitionName = '';
    dialog.style.viewTransitionName = '';
    root.classList.remove('vt-shot');
    busy = false;
  };

  section.addEventListener('click', async (e) => {
    const shot = e.target.closest('.work-shot');
    if (!shot || busy) return;
    thumb = shot.querySelector('img');
    img.src = shot.dataset.full;
    img.alt = thumb.alt;
    await img.decode().catch(() => {});
    window.lenis?.stop();
    morph(thumb, img, () => dialog.showModal());
  });

  const close = () => {
    if (busy || !dialog.open) return;
    // The list may have changed behind the dialog; only shrink into a thumbnail that is still shown
    morph(thumb?.offsetParent ? img : null, thumb, () => dialog.close());
  };
  dialog.addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => window.lenis?.start());
}

// ---- Live numbers ---------------------------------------------------------

/** GET JSON, cached for the browser session. Returns null on any failure. */
async function getCached(url) {
  const key = `projects:${url}`;
  try {
    const hit = sessionStorage.getItem(key);
    if (hit) return JSON.parse(hit);
  } catch {}
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    try {
      sessionStorage.setItem(key, JSON.stringify(data));
    } catch {}
    return data;
  } catch {
    return null;
  }
}

function initStats(section) {
  const find = (id) => section.querySelector(`.work-item[data-id="${CSS.escape(id)}"]`);

  const setFact = (item, name, text) => {
    const facts = item.querySelector('.work-facts');
    let el = facts.querySelector(`[data-fact="${name}"]`);
    if (!el) {
      el = document.createElement('span');
      el.dataset.fact = name;
      facts.append(el);
    }
    el.textContent = text;
  };
  const setHeadline = (item, text) => {
    item.querySelector('[data-headline]').textContent = text;
    setFact(item, 'headline', text);
  };

  getCached('/api/portfolio-stats').then((data) => {
    if (!data?.success || !Array.isArray(data.extensions)) return;
    data.extensions.forEach((ext) => {
      const item = find(ext.id);
      if (!item) return;
      const weekly = ext.metrics?.totalWeeklyUsers;
      const daily = ext.metrics?.totalDailyActiveUsers;
      if (weekly > 0) setHeadline(item, `${n(weekly)} weekly users`);
      if (daily > 0) setFact(item, 'daily', `${n(daily)} daily users`);
    });
  });

  const mod = find('taskbar-dock-animation-plus');
  if (mod) {
    getCached('/api/windhawk/users/taskbar-dock-animation-plus').then((data) => {
      if (!data) return;
      if (data.users > 0) setHeadline(mod, `${n(data.users)} users`);
      if (data.rating > 0) {
        const by = data.ratingUsers ? ` by ${n(data.ratingUsers)}` : '';
        setFact(mod, 'rating', `Rated ${(data.rating / 2).toFixed(1)}/5${by}`);
      }
    });
  }

  section.querySelectorAll('.work-item[data-repo]').forEach((item) => {
    getCached(`/api/github/stars/${item.dataset.repo}`).then((data) => {
      if (data?.stars > 0) setFact(item, 'stars', `${n(data.stars)} ${data.stars === 1 ? 'star' : 'stars'}`);
    });
  });
}

// ---- Boot -----------------------------------------------------------------

function start() {
  const section = document.getElementById('projects-section');
  if (!section || section.dataset.ready) return;
  section.dataset.ready = 'true';
  initPcpickerLive();
  initList(section);
  initScreenshots(section);
  initStats(section);
}

document.addEventListener('astro:page-load', start);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
