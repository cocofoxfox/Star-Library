// Stars move towards the viewer with inverse-depth projection.
window.WorldLinks?.register({
  id: 'orbit', zh: '星海穿梭', en: 'Star tunnel', duration: 1450,
  draw(c, { t, w, h, x, y }) {
    const D = Math.hypot(w, h);
    const z = (1 - t) ** 3;
    const phase = .16 * t + 2.15 * t ** 2;
    const fade = Math.min(1, t * 4.5);
    c.translate(x * z + w * .5 * (1 - z), y * z + h * .46 * (1 - z));
    c.globalAlpha = fade;
    const sky = c.createRadialGradient(0, 0, 0, 0, 0, D * .66);
    sky.addColorStop(0, '#cdfdff');
    sky.addColorStop(.045, '#276ede');
    sky.addColorStop(.17, '#201453');
    sky.addColorStop(.56, '#050927');
    sky.addColorStop(1, '#020519');
    c.fillStyle = sky;
    c.fillRect(-D, -D, 2 * D, 2 * D);
    c.globalCompositeOperation = 'lighter';
    c.rotate(t * .55);
    for (let i = 0; i < 35; i++) {
      const f = (i / 35 + phase * .54) % 1;
      const a = 8 * f + i * .07;
      c.lineWidth = .45 + f * 1.5;
      c.strokeStyle = i % 2 ? '#42cae648' : '#ad7bff39';
      c.beginPath();
      c.arc(0, 0, D * .038 / (1.07 - f), a, a + Math.PI * 1.42);
      c.stroke();
    }
    const colors = ['#68bbff', '#5aecff', '#fbc882', '#ad87ff', '#fff4ef'];
    for (let i = 1; i <= 620; i++) {
      const a = Math.PI * 2 * (i * .618034 % 1);
      const depth = .045 + (i / 620 + 3 - phase) % 1;
      const f = .025 + .054 * Math.sin(i * 2.231) ** 2;
      const r = D * f / depth;
      const tail = D * f / (depth + .004 + .135 * t ** 2);
      const dx = Math.cos(a), dy = Math.sin(a);
      c.strokeStyle = colors[i % 5];
      c.globalAlpha = fade * (1 - depth * .89);
      c.lineWidth = .3 + .3 / depth;
      c.beginPath();
      c.moveTo(tail * dx, tail * dy);
      c.lineTo(r * dx, r * dy);
      c.stroke();
    }
    c.globalAlpha = fade;
    const flare = c.createRadialGradient(0, 0, 0, 0, 0, D * (.06 + t ** 9));
    flare.addColorStop(0, '#ffeafe');
    flare.addColorStop(.5, '#a7d5ff93');
    flare.addColorStop(1, '#407cee00');
    c.fillStyle = flare;
    c.fillRect(-D, -D, 2 * D, 2 * D);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = Math.max(0, (t - .86) / .14);
    c.fillStyle = '#e1f4ff';
    c.fillRect(-D, -D, 2 * D, 2 * D);
  }
});
