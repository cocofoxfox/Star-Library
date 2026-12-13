// Copy this file, choose a new id and change draw(). Load it before picker.js.
// 可复制这份模板，修改 id 和 draw()。把它放在 picker.js 之前加载。
window.WorldLinks?.register({
  id: 'ripple', zh: '月光涟漪', en: 'Moon ripple', duration: 1100,
  draw(ctx, { t, w, h, x, y }) {
    const radius = Math.hypot(w, h) * t * t;
    ctx.fillStyle = '#193854';
    ctx.strokeStyle = '#bdf6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
});
