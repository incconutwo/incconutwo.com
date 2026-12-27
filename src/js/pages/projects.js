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

  const select = (item) => {
    if (wide.matches) items.forEach((el) => setOpen(el, el === item));
    else setOpen(item, !item.hasAttribute('data-open'));
  };

  const syncLayout = () => {
    if (wide.matches) {
      const visible = items.filter((el) => !el.hidden);
      const current = visible.find((el) => el.hasAttribute('data-open')) || visible[0];
      items.forEach((el) => setOpen(el, el === current));
    } else {
      items.forEach((el) => setOpen(el, false));
    }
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
      items.forEach((el) => {
        el.hidden = key !== 'all' && !el.dataset.kinds.split(' ').includes(key);
      });
      syncLayout();
    });
  });

  wide.addEventListener('change', syncLayout);
  syncLayout();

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
  section.addEventListener('click', (e) => {
    const shot = e.target.closest('.work-shot');
    if (!shot) return;
    img.src = shot.dataset.full;
    img.alt = shot.querySelector('img').alt;
    window.lenis?.stop();
    dialog.showModal();
  });
  dialog.addEventListener('click', () => dialog.close());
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
