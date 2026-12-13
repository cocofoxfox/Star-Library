// This renderer does not know the address of any other world.
const surface = document.querySelector('canvas');
const ctx = surface.getContext('2d');
const toggle = document.querySelector('#weather');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let frame, last, width, height;
let flakes = [];
let active = !motion.matches;

function size() {
  width = surface.clientWidth;
  height = surface.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  surface.width = width * ratio;
  surface.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(460, Math.round(width * height / 3500));
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    depth: .2 + .8 * Math.random() ** 3,
    phase: Math.random() * Math.PI * 2
  }));
}

function paint(now) {
  const dt = Math.min((now - last) / 1000, .06);
  last = now;
  ctx.clearRect(0, 0, width, height);
  const wind = 17 * Math.sin(now / 4300);
  for (const f of flakes) {
    f.y += dt * (8 + f.depth * 59);
    f.x += dt * (wind + 13 * Math.cos(f.phase + now / 1250)) * f.depth;
    if (f.y > height + 5) { f.y = -4; f.x = Math.random() * width; }
    if (f.x < -5) f.x = width + 4;
    if (f.x > width + 5) f.x = -4;
    ctx.beginPath();
    ctx.fillStyle = 'rgba(229,245,255,' + (.25 + .39 * f.depth) + ')';
    ctx.arc(f.x, f.y, .3 + f.depth ** 2 * 2.45, 0, 2 * Math.PI);
    ctx.fill();
  }
  frame = requestAnimationFrame(paint);
}

function refresh() {
  cancelAnimationFrame(frame);
  toggle.querySelector('[lang="en"]').textContent = active ? 'Stop snow' : 'Start snow';
  toggle.querySelector('[lang="zh"]').textContent = active ? '停雪' : '下雪';
  if (active && !document.hidden) {
    last = performance.now();
    frame = requestAnimationFrame(paint);
  } else ctx.clearRect(0, 0, width, height);
}

if (ctx) {
  toggle.hidden = false;
  toggle.onclick = () => { active = !active; refresh(); };
  motion.addEventListener?.('change', () => { active = !motion.matches; refresh(); });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('resize', size);
  size();
  refresh();
}
