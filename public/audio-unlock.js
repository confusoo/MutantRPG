// iOS may grant playback only at the end of a tap, or interrupt it on backgrounding.
export function unlockOnGesture(init, getContext) {
  function unlock() {
    try {
      if (navigator.audioSession?.type === 'auto') navigator.audioSession.type = 'playback';
    } catch { /* Audio session selection is optional. */ }
    init();
    const ctx = getContext();
    if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      ctx.resume().catch(() => {}); // Retry on the next gesture.
    }
  }
  for (const event of ['pointerdown', 'keydown', 'touchend', 'click'])
    addEventListener(event, unlock, { capture: true, passive: true });
}
