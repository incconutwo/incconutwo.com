/**
 * Main JavaScript Entry Point (Bootstrapper)
 * Orchestrates staggered progressive boots of modular feature sets
 */

// 1. Import dynamic features
import { initSmoothScroll } from './features/smooth-scroll.js';
import { initCustomCursor } from './features/cursor.js';
import { initSpotifyWidget, initHeartRateWidget, initLichessStats, initSteamWidget } from './features/widgets.js';

import { initSocialLedger, initNotificationForm } from './features/social.js';
import { initClipboardCopy } from './features/clipboard.js';

// 2. Import layouts & scroll animations
import { initBackgroundFade, initScrubber } from './animations/reveal.js';
import { initReveals } from './animations/motion.js';

// Consolidated Application Bootstrap orchestrator
class ApplicationBootstrap {
  static init() {
    // A. Interactive UI & cursor setup (Immediate, layout-independent)
    initCustomCursor();
    if (typeof initClickExplosions === 'function') { initClickExplosions(); } else if (typeof window.initClickExplosions === 'function') { window.initClickExplosions(); }
    initNotificationForm();
    initClipboardCopy();

    // B. Staggered Progressive Boot to eliminate Long Tasks (TBT)
    const runBootTasks = () => {
      // Task 1: Start WebGL Background & Smooth Scrolling
      setTimeout(() => {
        if (typeof initBackgroundApp === 'function') {
          initBackgroundApp();
        }
        initSmoothScroll();
      }, 0);

      // Task 2: background fade and reveals
      setTimeout(() => {
        initBackgroundFade();
        initReveals();
      }, 30);

      // Task 3: remaining interactive parts
      setTimeout(() => {
        initSocialLedger();
        initScrubber();
      }, 150);
    };

    // C. Finalize Initial Load State & Start Animations Immediately
    window.appInitializedBefore = true;
    document.body.classList.add('loaded');
    runBootTasks();

    // D. Defer Network/API Heavy Lifting until initial paint finishes
    const runDeferredTasks = () => {
      setTimeout(() => {
        initSpotifyWidget();
        initLichessStats();
        initSteamWidget();
      }, 250);
    };


    if (document.readyState === 'complete') {
      setTimeout(runDeferredTasks, 100);
    } else {
      window.addEventListener('load', runDeferredTasks);
    }
  }
}

// Single Entry Point
const startApp = () => {
  if (document.body.dataset.appInitialized) return;
  document.body.dataset.appInitialized = 'true';
  ApplicationBootstrap.init();
};

document.addEventListener('DOMContentLoaded', startApp);
document.addEventListener('astro:page-load', startApp);

if (document.readyState !== 'loading') {
  startApp();
}