(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const screens = $('#screens'), figures = $$('figure', screens), items = $$('.steps li');
  let at = 0, timer = 0;
  const show = i => figures.forEach((f, k) => f.classList.toggle('on', k === i));
  function go(i) {
    if (i === at || i < 0 || i >= figures.length) return;
    const back = i < at;
    at = i;
    items.forEach((li, k) => { li.classList.toggle('on', k === i); $('button', li).removeAttribute('aria-current'); });
    $('button', items[i]).setAttribute('aria-current', 'step');
    clearTimeout(timer);
    screens.classList.remove('go', 'back');
    if (calm.matches) return show(i);
    void screens.offsetWidth;
    screens.classList.add('go');
    screens.classList.toggle('back', back);
    timer = setTimeout(show, 310, i);
  }
  items.forEach((li, i) => $('button', li).addEventListener('click', () => go(i)));
  screens.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } });
  let x = null;
  screens.addEventListener('pointerdown', e => { x = e.clientX; });
  screens.addEventListener('pointerup', e => { if (x !== null && Math.abs(e.clientX - x) > 40) go(at + (e.clientX < x ? 1 : -1)); x = null; });
  screens.addEventListener('pointercancel', () => { x = null; });

  // phones: one table of rules at a time, and a league strip the keyboard can reach
  const tabs = $$('.tabs button'), sides = $$('.side');
  tabs.forEach((tab, i) => tab.addEventListener('click', () => {
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', k === i));
    sides.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('go', k === i); });
  }));
  const phone = matchMedia('(max-width: 699px)'), trio = $('.trio');
  const reach = () => phone.matches ? trio.setAttribute('tabindex', '0') : trio.removeAttribute('tabindex');
  phone.addEventListener('change', reach);
  reach();
})();
