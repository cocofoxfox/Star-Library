// Optional progressive enhancement. No effect file is fetched by name.
(() => {
  'use strict';
  const effects = new Map();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = null;

  function register({ id, zh, en, duration, draw }) {
    if (typeof id !== 'string' || id === 'none' || !/^[a-z][a-z0-9-]*$/.test(id) || effects.has(id) ||
        typeof draw !== 'function' || !Number.isFinite(duration) ||
        duration < 100 || duration > 2000 || !zh || !en) {
      throw new TypeError('Use a unique effect id, zh/en names, 100–2000 ms and a draw function.');
    }
    effects.set(id, { id, zh, en, duration, draw });
  }

  function cleanup() {
    if (!current) return;
    const { frame, timer, layer, done } = current;
    current = null;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    layer.remove();
    done?.();
  }

  function play(effect, anchor, navigate, done) {
    const layer = document.createElement('canvas');
    const ctx = layer.getContext('2d');
    if (!ctx) return false;
    layer.dataset.worldFx = effect.id;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;' +
      'pointer-events:none;animation:none;transition:none;background:transparent';
    const w = innerWidth, h = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h)));
    layer.width = Math.round(w * ratio);
    layer.height = Math.round(h * ratio);
    const mark = anchor.querySelector('[data-origin]') || anchor;
    const r = mark.getBoundingClientRect();
    const x = Math.max(0, Math.min(w, r.left + r.width / 2));
    const y = Math.max(0, Math.min(h, r.top + r.height / 2));
    const state = { layer, done, finished: false, preview: !navigate };
    current = state;
    document.body.append(layer);
    const start = performance.now();

    function finish() {
      if (current !== state || state.finished) return;
      state.finished = true;
      clearTimeout(state.timer);
      cancelAnimationFrame(state.frame);
      if (navigate) {
        // Retain the final painted frame until navigation or until a stalled load times out.
        state.timer = setTimeout(cleanup, 1800);
        navigate();
      } else {
        layer.style.transition = 'opacity 260ms ease-out';
        layer.style.opacity = '0';
        state.timer = setTimeout(cleanup, 270);
      }
    }

    function step(now) {
      if (current !== state || state.finished) return;
      const t = Math.max(0, Math.min(1, (now - start) / effect.duration));
      try {
        ctx.clearRect(0, 0, layer.width, layer.height);
        ctx.save();
        ctx.scale(ratio, ratio);
        ctx.beginPath();
        effect.draw(ctx, { t, w, h, x, y });
        ctx.restore();
      } catch (err) {
        console.warn('Skipping transition', effect.id, err);
        finish();
        return;
      }
      state.frame = requestAnimationFrame(t < 1 ? step : finish);
    }
    state.timer = setTimeout(finish, effect.duration + 180);
    state.frame = requestAnimationFrame(step);
    return true;
  }

  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[data-crossing][href]');
    if (!a || e.defaultPrevented || e.button || e.altKey || e.ctrlKey || e.shiftKey || e.metaKey ||
        a.hasAttribute('download') || (a.target && a.target !== '_self') ||
        !['https:', 'http:', 'file:'].includes(a.protocol)) return;
    if (current?.preview) cleanup();
    if (current) { e.preventDefault(); return; }
    const fx = effects.get(a.dataset.crossing);
    if (!fx || motion.matches) return;
    // Use a clean anchor to preserve native referrer policy without firing the app twice.
    const next = document.createElement('a');
    next.href = a.href;
    next.referrerPolicy = a.referrerPolicy;
    next.rel = a.rel;
    next.target = '_self';
    if (play(fx, a, () => next.click())) e.preventDefault();
  });

  window.addEventListener('pagehide', cleanup);
  window.addEventListener('pageshow', e => { if (e.persisted) cleanup(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current && (current.preview || !current.finished)) {
      e.preventDefault();
      cleanup();
    }
  });
  window.WorldLinks = Object.freeze({
    register,
    list: () => [...effects.values()].map(({ id, zh, en, duration }) => ({ id, zh, en, duration })),
    poster(id, canvas, t = .51) {
      const { width: w, height: h } = canvas;
      const ctx = canvas.getContext('2d');
      if (!ctx || !effects.has(id)) return;
      ctx.save();
      try {
        ctx.clearRect(0, 0, w, h);
        ctx.beginPath();
        effects.get(id).draw(ctx, { t, w, h, x: w / 2, y: h / 2 });
      } finally { ctx.restore(); }
    },
    preview(id, anchor) {
      return new Promise(resolve => {
        if (current?.preview) cleanup();
        const fx = effects.get(id);
        if (!fx || current || motion.matches || !play(fx, anchor, null, resolve)) resolve();
      });
    }
  });
})();
