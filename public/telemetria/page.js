(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 599px)');

  /* ---------- live dashboards: the app's own web code in an iframe, mounted only while on screen ---------- */
  const lives = [...document.querySelectorAll('[data-live]')].map(box => {
    const img = box.querySelector('img');
    const big = box.dataset.live === 'big';
    const btn = document.querySelector('[data-live-toggle]');
    const state = { box, frame: null, game: 'f1', seen: false, on: !reduce.matches, flag: false };
    new ResizeObserver(() => box.style.setProperty('--s', box.clientWidth / 915)).observe(box);

    state.paintFlag = () => {
      const el = state.frame?.contentDocument?.getElementById('flag');
      if (!el || !big || state.game !== 'f1') return;
      // the embedded demo runs with flag=none, so app.js never touches this node
      el.hidden = !state.flag;
      el.className = state.flag ? 'yellow in' : '';
      el.firstElementChild.textContent = state.flag ? box.dataset.flag : '';
    };
    state.sync = () => {
      const want = state.seen && state.on && !document.hidden;
      if (want && !state.frame) {
        const f = document.createElement('iframe');
        f.title = box.dataset.title;
        f.tabIndex = -1;
        f.setAttribute('inert', '');
        f.src = state.game === 'forza' ? box.dataset.srcForza : box.dataset.src;
        f.addEventListener('load', () => setTimeout(() => {
          if (state.frame !== f) return;
          box.classList.add('is-live');
          state.paintFlag();
        }, 220));
        state.frame = f;
        img.after(f);
      } else if (!want && state.frame) {
        state.frame.remove();
        state.frame = null;
        box.classList.remove('is-live');
      }
      if (btn) btn.textContent = state.on ? btn.dataset.pause : (state.started ? btn.dataset.resume : btn.dataset.start);
      if (state.on) state.started = true;
    };
    btn?.addEventListener('click', () => { state.on = !state.on; state.sync(); });
    new IntersectionObserver(([e]) => { state.seen = e.isIntersecting; state.sync(); }, { rootMargin: '80px 0px' }).observe(box);
    return state;
  });
  document.addEventListener('visibilitychange', () => lives.forEach(l => l.sync()));

  /* phones: trim the empty approach so the corner is drawn larger */
  const map = document.querySelector('.map');
  if (map) {
    const crop = () => map.setAttribute('viewBox', phone.matches ? '96 -24 1104 590' : '0 -24 1200 590');
    phone.addEventListener('change', crop);
    crop();
  }

  /* ---------- zones: rectangles in the dashboard's own 915 x 412 coordinates, measured on the demo ---------- */
  const Z = {
    f1: {
      speed: [[20, 50, 252, 98], [398, 48, 190, 275]],
      delta: [[638, 48, 260, 117]],
      tyres: [[17, 146, 259, 134]],
      ers: [[14, 332, 631, 77], [722, 332, 179, 77]],
      flags: [[2, 1, 911, 43], [312, 154, 86, 64]],
      leds: [[70, 4, 845, 35]],
    },
    forza: {
      speed: [[20, 50, 252, 154], [370, 70, 175, 300]],
      delta: [[638, 48, 260, 130]],
      tyres: [[17, 219, 259, 118]],
      ers: [], flags: [],
      leds: [[70, 4, 845, 35]],
    },
  };
  /* phones: the dashboard is too small to read, so a chosen part is enlarged. Two targets = show one, then slide to the other */
  const FOCUS = {
    f1: {
      speed: [[12, 42, 584, 288]],
      delta: [[634, 44, 268, 126]],
      tyres: [[13, 142, 267, 142]],
      ers: [[8, 318, 643, 94], [505, 318, 410, 94]],
      flags: [[247, 0, 420, 224]],
      leds: [],
    },
    forza: { speed: [[20, 46, 530, 310]], delta: [[634, 44, 268, 138]], tyres: [[13, 215, 267, 126]], ers: [], flags: [], leds: [] },
  };

  const big = lives.find(l => l.box.id === 'bigdash');
  if (big) {
    const svg = big.box.querySelector('.zones-svg');
    const dim = svg.querySelector('.dim'), frames = svg.querySelector('.frames');
    const buttons = [...document.querySelectorAll('[data-zone]')];
    const notes = [...document.querySelectorAll('[data-note]')];
    let picked = 'speed', hover = null, touched = false;

    const lens = svg.parentElement;
    let pan = 0;
    const show = f => {
      const W = big.box.clientWidth, H = big.box.clientHeight, k = W / 915;
      let z = 1, x = 0, y = 0;
      if (f) {
        const [fx, fy, fw, fh] = f;
        z = Math.min(W / (fw * k), H / (fh * k));
        const top = lens.offsetTop, lh = lens.offsetHeight * z;
        const within = (v, size, room) => Math.min(0, Math.max(room - size, v));
        x = within(W / 2 - (fx + fw / 2) * k * z, W * z, W);
        y = (lh >= H ? within(H / 2 - (fy + fh / 2) * k * z, lh, H) : (H - lh) / 2) - top;
      }
      lens.style.transform = f ? `translate(${x}px,${y}px) scale(${z})` : '';
      lens.style.setProperty('--z', z);
    };
    const zoom = id => {
      clearTimeout(pan);
      let f = phone.matches && touched ? FOCUS[big.game][id] : [];
      if (f.length > 1 && reduce.matches) f = [];
      show(f[0]);
      if (f[1]) pan = setTimeout(() => show(f[1]), 1700);
    };

    const draw = () => {
      const id = hover || picked;
      const rects = touched || hover ? Z[big.game][id] : [];
      frames.innerHTML = rects.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>`).join('');
      dim.setAttribute('d', 'M0 0H915V412H0Z' + rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join(''));
      svg.classList.toggle('on', rects.length > 0);
      notes.forEach(n => { n.textContent = n.dataset[big.game]; n.classList.toggle('on', n.dataset.note === id); });
      buttons.forEach(b => {
        b.setAttribute('aria-pressed', String(touched && b.dataset.zone === picked));
        b.classList.toggle('na', Z[big.game][b.dataset.zone].length === 0);
      });
      const flag = (touched || !!hover) && id === 'flags';
      if (flag !== big.flag) { big.flag = flag; big.paintFlag(); }
      zoom(picked);
    };
    big.box.addEventListener('click', () => { if (phone.matches && touched) { touched = false; draw(); } });
    let width = 0;
    new ResizeObserver(() => { if (width !== big.box.clientWidth) { width = big.box.clientWidth; zoom(picked); } }).observe(big.box);
    buttons.forEach(b => {
      const id = b.dataset.zone;
      b.addEventListener('click', () => { touched = !(touched && picked === id); picked = id; hover = null; draw(); });
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hover = id; draw(); } });
      b.addEventListener('pointerleave', () => { if (hover === id) { hover = null; draw(); } });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { hover = id; draw(); } });
      b.addEventListener('blur', () => { if (hover === id) { hover = null; draw(); } });
    });
    const img = big.box.querySelector('img');
    document.querySelectorAll('[data-game]').forEach(b => b.addEventListener('click', () => {
      if (big.game === b.dataset.game) return;
      big.game = b.dataset.game;
      document.querySelectorAll('[data-game]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      img.src = img.dataset[big.game];
      img.alt = big.game === 'f1' ? img.dataset.altF1 : img.dataset.altForza;
      if (big.frame) { big.frame.remove(); big.frame = null; big.box.classList.remove('is-live'); }
      big.sync();
      draw();
    }));
    draw();
  }

  /* ---------- phones: swipe strips are reachable by keyboard, the six priorities open one at a time ---------- */
  const strips = [...document.querySelectorAll('[data-strip]')];
  const prio = document.querySelector('.prio ol');
  const rows = prio ? [...prio.children] : [];
  const open = li => rows.forEach(r => {
    r.classList.toggle('open', r === li);
    r.querySelector('button')?.setAttribute('aria-expanded', String(r === li));
  });
  const adapt = () => {
    strips.forEach(s => {
      if (phone.matches) { s.tabIndex = 0; if (s.tagName === 'DIV') s.setAttribute('role', 'group'); }
      else { s.removeAttribute('tabindex'); s.removeAttribute('role'); }
    });
    if (!prio) return;
    prio.classList.toggle('acc', phone.matches);
    rows.forEach(li => {
      const name = li.querySelector('strong'), btn = name.querySelector('button');
      if (phone.matches && !btn) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = name.textContent;
        b.addEventListener('click', () => open(li));
        name.replaceChildren(b);
      } else if (!phone.matches && btn) name.textContent = btn.textContent;
    });
    if (phone.matches) open(rows.find(r => r.classList.contains('open')) || rows[0]);
  };
  phone.addEventListener('change', adapt);
  adapt();

  /* ---------- the voice sample ---------- */
  const player = document.querySelector('[data-player]');
  if (player) {
    const audio = player.querySelector('audio');
    const btn = player.querySelector('[data-play]'), label = btn.querySelector('span');
    const range = player.querySelector('input'), done = player.querySelector('.w-done');
    const segs = [...player.querySelectorAll('[data-seg]')];
    const hear = document.querySelector('[data-hear]');
    const dur = +player.dataset.dur;
    let stopAt = null, raf = 0;

    const strip = player.querySelector('.segs');
    let shown = null;
    const follow = () => {
      const now = segs.find(s => s.getAttribute('aria-current') === 'true');
      if (now === shown) return;
      shown = now;
      if (now && phone.matches) strip.scrollTo({ left: now.parentElement.offsetLeft - strip.firstElementChild.offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth' });
    };
    const paint = () => {
      const t = audio.currentTime;
      done.style.clipPath = `inset(0 ${Math.max(0, 100 - t / dur * 100)}% 0 0)`;
      range.value = t;
      segs.forEach(s => s.setAttribute('aria-current', String(!audio.paused && t >= +s.dataset.from - .15 && t < +s.dataset.to + .15)));
      follow();
    };
    const loop = () => {
      if (stopAt !== null && audio.currentTime >= stopAt) { audio.pause(); stopAt = null; }
      paint();
      if (!audio.paused) raf = requestAnimationFrame(loop);
    };
    const state = () => {
      const on = !audio.paused;
      btn.classList.toggle('on', on);
      label.textContent = on ? btn.dataset.on : btn.dataset.off;
      if (hear) hear.textContent = on && stopAt !== null && hear.dataset.active ? hear.dataset.stop : hear.dataset.say;
      cancelAnimationFrame(raf);
      loop();
    };
    const seek = t => {
      // currentTime set before metadata is ignored by some browsers
      if (audio.readyState) audio.currentTime = t;
      else { audio.addEventListener('loadedmetadata', () => { audio.currentTime = t; paint(); }, { once: true }); audio.load(); }
    };
    const playRange = (from, to) => { stopAt = to; seek(from); audio.play().catch(() => {}); };
    audio.addEventListener('play', state);
    audio.addEventListener('pause', state);
    audio.addEventListener('seeked', paint);
    audio.addEventListener('ended', () => { stopAt = null; });
    btn.addEventListener('click', () => {
      if (hear) delete hear.dataset.active;
      if (audio.paused) { stopAt = null; audio.play().catch(() => {}); } else audio.pause();
    });
    range.addEventListener('input', () => { stopAt = null; seek(+range.value); });
    segs.forEach(s => s.addEventListener('click', () => {
      if (hear) delete hear.dataset.active;
      playRange(+s.dataset.from, +s.dataset.to + .1);
    }));
    hear?.addEventListener('click', () => {
      if (!audio.paused && hear.dataset.active) { audio.pause(); return; }
      hear.dataset.active = '1';
      playRange(+segs[0].dataset.from, +segs[0].dataset.to + .1);
    });
  }
})();
