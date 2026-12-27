/**
 * Scroll reveals. Each element comes in once, the first time it is seen, and then stays put:
 * nothing replays or fades away while scrolling back. The movement itself is CSS (motion.css).
 */
const TARGETS = [
  '.cinematic-title',
  '.projects-subtitle',
  '#second-page .story-card',
  '.tech-arsenal',
  '.activity-chip',
  '.hobby-block',
  '.ledger-item',
  '.private-vault-container',
  '.contact-support-section .glass-card',
].join(',');

const STEP = 0.06; // seconds between neighbours that arrive together

export function initReveals() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelector('.inspiration-section')?.classList.add('is-in');
    return;
  }

  const seen = new IntersectionObserver(
    (entries) => {
      let order = 0;
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        const passed = boundingClientRect.bottom < 0; // page was opened further down
        if (!isIntersecting && !passed) continue;
        seen.unobserve(target);
        if (!target.hasAttribute('data-reveal')) {
          target.classList.add('is-in');
          continue;
        }
        const delay = passed ? 0 : Math.min(order++, 6) * STEP;
        target.style.setProperty('--delay', `${delay}s`);
        target.classList.add('is-in');
        // Hand the element back to its own hover styles once it has arrived
        setTimeout(() => {
          target.removeAttribute('data-reveal');
          target.classList.remove('is-in');
          target.style.removeProperty('--delay');
        }, delay * 1000 + 700);
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );

  document.querySelectorAll(TARGETS).forEach((el) => {
    el.setAttribute('data-reveal', '');
    seen.observe(el);
  });

  const quotes = document.querySelector('.inspiration-section');
  if (quotes) seen.observe(quotes);
}
