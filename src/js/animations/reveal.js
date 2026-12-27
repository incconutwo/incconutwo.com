/**
 * Background Fade Logic
 * Fades out WebGL background when scrolling past hero
 */
export function initBackgroundFade() {
  const background = document.getElementById('webgl-background');
  const secondPage = document.getElementById('second-page');

  if (!background || !secondPage) return;

  const callback = (entries) => {
    entries.forEach(entry => {
      // Fade out if we are at or below the second page
      if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
        background.classList.add('fade-out');
      } else {
        background.classList.remove('fade-out');
      }
    });
  };

  const observer = new IntersectionObserver(callback, {
    rootMargin: '100px 0px 0px 0px', // Start fade early
    threshold: 0.1
  });

  observer.observe(secondPage);
}

/**
 * Scrubber Initialization
 * Initializes the class-based scrubber component
 */
export function initScrubber() {
  const el = document.getElementById('pageScrubber');
  if (el && typeof ScrubberController !== 'undefined') {
    new ScrubberController(el);
  }
}
