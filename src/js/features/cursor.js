/**
 * Custom Cursor Logic
 * Performance optimized with requestAnimationFrame
 */
export function initCustomCursor() {
  const cursor = document.getElementById('custom-cursor');
  if (!cursor) return;
  cursor.setAttribute('aria-hidden', 'true');

  // Only disable on touch-only mobile devices with no pointer/mouse
  const isTouchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (isTouchOnly) {
    cursor.style.display = 'none';
    return;
  }

  document.body.classList.add('custom-cursor-active');
  cursor.style.display = 'block';

  let prevX = 0;
  let prevY = 0;
  let currentScale = 1;
  let targetScale = 1;
  let animFrameId = null;

  function updateScale() {
    currentScale += (targetScale - currentScale) * 0.2;
    cursor.style.transform = `translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;

    // Gradually decay target scale back to 1 when mouse slows down or stops
    targetScale += (1 - targetScale) * 0.15;

    if (Math.abs(currentScale - 1) > 0.005 || Math.abs(targetScale - 1) > 0.005) {
      animFrameId = requestAnimationFrame(updateScale);
    } else {
      currentScale = 1;
      targetScale = 1;
      cursor.style.transform = 'translate(-50%, -50%) scale(1)';
      animFrameId = null;
    }
  }

  // Instant 1:1 positioning (0ms lag) + velocity scaling on move/shake
  document.addEventListener('mousemove', (e) => {
    if (!document.body.classList.contains('custom-cursor-active')) {
      document.body.classList.add('custom-cursor-active');
    }
    cursor.style.display = 'block';

    cursor.style.translate = `${e.clientX}px ${e.clientY}px`;

    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    const dist = Math.hypot(dx, dy);
    prevX = e.clientX;
    prevY = e.clientY;

    const speedScale = 1 + Math.min(dist / 30, 0.6);
    if (speedScale > targetScale) {
      targetScale = speedScale;
    }

    if (!animFrameId) {
      animFrameId = requestAnimationFrame(updateScale);
    }
  });

  document.addEventListener('mouseleave', () => {
    cursor.style.display = 'none';
  });

  document.addEventListener('mouseenter', () => {
    cursor.style.display = 'block';
  });

  // Hover states stay active
  document.addEventListener('mouseover', (e) => {
    if (e.target && e.target.closest && e.target.closest('a, button, .social-icon, .profile-effect-container, .project-card, .project-btn, input, textarea')) {
      cursor.classList.add('hovering');
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target && e.target.closest && e.target.closest('a, button, .social-icon, .profile-effect-container, .project-card, .project-btn, input, textarea')) {
      cursor.classList.remove('hovering');
    }
  });
}
