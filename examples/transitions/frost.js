// Ice grows out of the book. Every branch keeps its shape as the crystal opens.
window.WorldLinks?.register({
  id: 'frost', zh: '雪晶绽放', en: 'Frost bloom', duration: 1300,
  draw(c, { t, w, h, x, y }) {
    const clamp = n => Math.max(0, Math.min(1, n));
    const D = Math.hypot(w, h);
    const s = Math.min(w, h);
    const r = 8 + s * (.34 * (1 - (1 - t) ** 3) + .23 * t) + D * 1.32 * t ** 7;
    c.translate(x, y);
    c.globalAlpha = clamp(t * 6);
    const fog = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.55);
    fog.addColorStop(0, '#f1fcff');
    fog.addColorStop(.13, '#95efffdc');
    fog.addColorStop(.44, '#2974a689');
    fog.addColorStop(.75, '#89d6ff52');
    fog.addColorStop(1, '#224d8500');
    c.fillStyle = fog;
    c.fillRect(-x, -y, w, h);

    c.rotate(.29 * t - .45);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) {
      c.rotate(Math.PI / 3);
      const L = r * (.65 + .35 * clamp(t * 3));
      c.beginPath();
      c.moveTo(0, -L);
      c.lineTo(.056 * L, -.68 * L);
      c.lineTo(0, 0);
      c.lineTo(-.056 * L, -.68 * L);
      c.closePath();
      c.fillStyle = '#8ce5ff40';
      c.fill();
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -L);
      for (const side of [-1, 1]) {
        for (let i = 1; i <= 9; i++) {
          const height = .09 * i;
          const width = (i % 3 === 1 ? .28 : .16) * (1 - height) * clamp(t * 5 - i / 6);
          c.moveTo(0, -height * L);
          c.lineTo(side * width * L, -(height + width) * L);
          c.moveTo(side * width * L * .6, -(height + .6 * width) * L);
          c.lineTo(side * width * L * .6, -(height + .98 * width) * L);
        }
        c.moveTo(0, -.49 * L);
        c.lineTo(side * .14 * L, -.25 * L);
        c.lineTo(0, -.12 * L);
      }
      c.strokeStyle = '#5bcfff3a';
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = '#eafffff2';
      c.lineWidth = 1.25;
      c.stroke();
    }
    for (let i = 1; i < 185; i++) {
      const d = r * (i * 37 % 179) / 109;
      const a = i * 2.39996 + t * (i % 4) * .17;
      const u = Math.cos(a) * d, v = Math.sin(a) * d;
      const size = 1 + (i % 13 === 0 ? 7 : i % 3) * (r / s);
      c.fillStyle = i % 4 ? '#e4fcffb8' : '#99f3ff';
      c.beginPath();
      c.moveTo(u, v - size * 2);
      c.lineTo(u + size, v);
      c.lineTo(u, v + size * 2);
      c.lineTo(u - size, v);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#e1f4ff';
    c.globalAlpha = clamp((t - .61) / .39) ** 1.5;
    c.fillRect(-D, -D, 2 * D, 2 * D);
  }
});
