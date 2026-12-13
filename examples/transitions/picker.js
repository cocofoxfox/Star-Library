// Demo controls only. An author can omit this file and picker.css.
(() => {
  const fx = window.WorldLinks;
  const anchor = document.querySelector('a[data-crossing]');
  if (!fx || !anchor || !fx.list().length) return;
  const picker = document.createElement('div');
  picker.id = 'fxPicker';
  picker.innerHTML = `
    <button type="button" id="fxToggle" aria-expanded="false" aria-controls="fxChoices">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 1V8M15.5 4.5H22.5"/>
      </svg>
      <span lang="zh">转场</span><span lang="en">Effects</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
    </button>
    <div id="fxChoices" hidden>
      <strong><span lang="zh">穿越动画</span><span lang="en">Transitions</span></strong>
      <p class="fx-tip"><span lang="zh">点选预览，下次穿越就用它。</span><span lang="en">Select a preview to use it on your next trip.</span></p>
      <p class="fx-still"><span lang="zh">已开启减少动态效果，点击入口会直接进入。</span><span lang="en">Reduced motion is on. Links open directly.</span></p>
    </div>`;
  document.querySelector('header nav').before(picker);
  const toggle = picker.querySelector('#fxToggle');
  const menu = picker.querySelector('#fxChoices');
  const items = [...fx.list(), { id: 'none', zh: '直接进入', en: 'No effect', duration: 0 }];

  function show(visible) {
    toggle.setAttribute('aria-expanded', visible);
    menu.hidden = !visible;
  }
  for (const item of items) {
    const option = document.createElement('button');
    option.type = 'button';
    option.dataset.effect = item.id;
    option.innerHTML = `
      <canvas width="240" height="144" aria-hidden="true"></canvas>
      <span lang="zh"></span><span lang="en"></span><small></small>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 5 5 9-10"/></svg>`;
    for (const lang of ['zh', 'en']) option.querySelector('[lang=' + lang + ']').textContent = item[lang];
    option.querySelector('small').textContent = (item.duration / 1000) + ' s';
    option.setAttribute('aria-pressed', item.id === anchor.dataset.crossing);
    if (item.duration) {
      try { fx.poster(item.id, option.querySelector('canvas')); }
      catch (err) { console.warn('No poster for', item.id, err); }
    }
    option.onclick = () => {
      anchor.dataset.crossing = item.id;
      for (const row of menu.querySelectorAll('button')) row.setAttribute('aria-pressed', row === option);
      show(false);
      toggle.focus({ preventScroll: true });
      fx.preview(item.id, anchor);
    };
    menu.append(option);
  }
  toggle.onclick = () => show(menu.hidden);
  document.addEventListener('click', e => { if (!picker.contains(e.target)) show(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) { show(false); toggle.focus(); }
  });
})();
