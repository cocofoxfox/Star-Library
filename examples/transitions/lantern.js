// An arched threshold of brass and light. Draw the two leaves in perspective.
window.WorldLinks?.register({
  id: 'lantern', zh: '琥珀之门', en: 'Amber gate', duration: 1550,
  draw(c, { t, w, h, x, y }) {
    function smooth(n) {
      const f = Math.max(0, Math.min(1, n));
      return f * f * (3 - 2 * f);
    }
    const open = smooth((t - .21) / .51);
    const D = Math.hypot(w, h);
    const u = x + (w / 2 - x) * smooth(t * 1.55);
    const v = y + (h / 2 - y) * smooth(t * 1.55);
    const R = Math.min(w, h) * (.024 + .125 * smooth(t * 3) + .065 * t)
      + D * .59 * smooth((t - .58) / .42) ** 2;
    c.globalAlpha = smooth(t * 4);
    const aura = c.createRadialGradient(u, v, 0, u, v, D * .7);
    aura.addColorStop(0, '#ffab37a6');
    aura.addColorStop(.48, '#31111eab');
    aura.addColorStop(1, '#090618eb');
    c.fillStyle = aura;
    c.fillRect(0, 0, w, h);
    c.translate(u, v);
    c.scale(R, R);
    const arch = new Path2D();
    arch.moveTo(-1, 1.68);
    arch.arc(0, -.8, 1, Math.PI, Math.PI * 2);
    arch.lineTo(1, 1.68);
    arch.closePath();
    c.save();
    c.clip(arch);
    const fire = c.createLinearGradient(0, -1.8, 0, 1.68);
    fire.addColorStop(0, '#ff9a29');
    fire.addColorStop(.43, '#fffada');
    fire.addColorStop(.73, '#ffd06a');
    fire.addColorStop(1, '#bc571b');
    c.fillStyle = fire;
    c.fillRect(-1, -2, 2, 4);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      const angle = open * Math.PI * .54;
      const panel = (inset, color, edge) => {
        const at = d => {
          const z = 1 - .32 * d * Math.sin(angle);
          return [(1 - d * Math.cos(angle)) / z, (1.65 - inset) / z];
        };
        const [a, ha] = at(inset), [b, hb] = at(.984 - inset);
        c.beginPath();
        c.moveTo(a, -ha); c.lineTo(b, -hb); c.lineTo(b, hb); c.lineTo(a, ha);
        c.closePath();
        c.fillStyle = color;
        c.fill();
        c.strokeStyle = edge;
        c.lineWidth = .012;
        c.stroke();
      };
      panel(0, '#301626', '#ffe3a0');
      panel(.063, '#673021', '#b47630');
      panel(.104, '#211829', '#eab867');
      panel(.19, '#362033', '#945e33');
      c.restore();
    }
    c.restore();
    c.strokeStyle = '#ffe4a0';
    c.shadowColor = '#ff932e';
    c.shadowBlur = 14;
    c.lineWidth = .028;
    c.stroke(arch);
    c.shadowBlur = 0;
    c.save();
    c.scale(1.095, 1.095);
    c.lineWidth = .009;
    c.stroke(arch);
    c.restore();
    for (let i = 0; i < 33; i++) {
      const a = -i * Math.PI / 32;
      const len = i % 4 ? 1.175 : 1.31;
      c.beginPath();
      c.moveTo(1.12 * Math.cos(a), -.84 + 1.12 * Math.sin(a));
      c.lineTo(len * Math.cos(a), -.84 + len * Math.sin(a));
      c.stroke();
    }
    c.globalCompositeOperation = 'lighter';
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, .4 + 2.2 * open);
    glow.addColorStop(0, '#ffcf73d3');
    glow.addColorStop(1, '#ff8b2300');
    c.fillStyle = glow;
    c.fillRect(-3, -3, 6, 6);
    for (let i = 0; i < 110; i++) {
      const a = (i * 41 % 107) / 107;
      const px = Math.sin(i * 13.1 + t * a) * (.3 + a * 3);
      const py = 2.1 - 4.7 * ((i / 110 + t * (.3 + .32 * a)) % 1);
      c.fillStyle = i % 3 ? '#ffc05fbb' : '#fffde6';
      c.fillRect(px, py, .006 + a * .015, .011 + a * .022);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = smooth((t - .8) * 5);
    c.fillStyle = '#ffe4b4';
    c.fillRect(-D / R, -D / R, 2 * D / R, 2 * D / R);
  }
});
