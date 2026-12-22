/* Движение и мелочи оформления. Логику страниц не трогает: только смотрит, что они нарисовали,
   и доводит это анимацией. Без этого файла всё работает как раньше, просто без движения. */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ui = document.documentElement.dataset.ui, app = document.getElementById('app');
  const spring = 'cubic-bezier(.3,1.35,.5,1)', out = 'cubic-bezier(.2,.8,.2,1)';
  const play = (el, frames, opt) => { if (el && el.animate && !calm.matches) return el.animate(frames, opt); };

  // Искры при натуральной двадцатке
  function burst(el) {
    if (calm.matches) return;
    const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i'), a = i / 18 * 6.283, d = b.width * (.75 + Math.random() * .6), z = .7 + Math.random() * 1.1;
      s.className = 'spark'; s.setAttribute('aria-hidden', 'true'); document.body.append(s);
      s.animate([{ transform: `translate(${cx - 6}px,${cy - 6}px) scale(${z})` },
        { transform: `translate(${cx - 6 + Math.cos(a) * d}px,${cy - 6 + Math.sin(a) * d}px) scale(0) rotate(180deg)` }],
        { duration: 750 + Math.random() * 350, easing: out }).onfinish = () => s.remove();
    }
  }

  // Главная: бросок к20
  const die = document.getElementById('die');
  if (die) {
    const svg = die.querySelector('svg'), t = die.querySelector('text'), said = document.getElementById('dieSaid');
    const roll = () => 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 20;
    let busy = false;
    die.addEventListener('click', () => {
      if (busy) return;
      const n = roll(), done = () => {
        busy = false; t.textContent = n; svg.classList.toggle('crit', n === 20); svg.classList.toggle('fail', n === 1);
        said.textContent = n === 20 ? 'Двадцатка!' : n === 1 ? 'Единица…' : 'Выпало ' + n;
        if (n === 20) burst(die);
      };
      if (calm.matches) return done();
      busy = true; svg.classList.remove('crit', 'fail');
      const iv = setInterval(() => { t.textContent = roll(); }, 70);
      play(svg, [{ transform: 'none' }, { transform: 'translateY(-34%) rotate(300deg) scale(.86)', offset: .4 }, { transform: 'translateY(5%) rotate(690deg) scale(1.04,.96)', offset: .8 }, { transform: 'rotate(720deg)' }], { duration: 900, easing: 'ease-out' });
      setTimeout(() => { clearInterval(iv); done(); }, 900);
    });
  }
  if (!app) return;

  // Снимок экрана перед действием: где стояли строки, сколько было хитов, что было открыто
  let old = null, heroCrit = null;
  const key = () => ({
    sheet: app.querySelector('.sheet') ? 1 : 0,
    step: (app.querySelector('.st.on') || {}).textContent || '',
    home: !!app.querySelector('.home'), hash: location.hash
  });
  function snap() {
    const rows = new Map();
    app.querySelectorAll('.row[data-id]').forEach(r => {
      const i = r.querySelector('.hpv i'), b = r.querySelector('.hpv b');
      rows.set(r.dataset.id, { y: r.getBoundingClientRect().top, w: i ? i.style.width : '', hp: b ? +b.textContent : 0 });
    });
    old = Object.assign(key(), { rows });
  }
  for (const e of ['pointerup', 'click', 'keydown']) document.addEventListener(e, snap, true);
  if (ui === 'prices') addEventListener('hashchange', snap, true);
  let last = key();

  new MutationObserver(() => {
    const now = key(), was = old || Object.assign({ rows: new Map() }, last);
    last = now; old = null;
    if (calm.matches) return;
    if (ui === 'combat') {
      if (now.sheet && !was.sheet) {
        play(app.querySelector('.sheet'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 340, easing: out });
        play(app.querySelector('.ov'), [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      }
      app.querySelectorAll('.row[data-id]').forEach(r => {
        const p = was.rows.get(r.dataset.id);
        if (!p) { if (was.rows.size) play(r, [{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: spring }); return; }
        const dy = p.y - r.getBoundingClientRect().top, far = Math.abs(dy) > innerHeight * 1.2;
        if (far) play(r, [{ opacity: 0 }, { opacity: 1 }], { duration: 380 });
        else if (Math.abs(dy) > 2) play(r, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 420, easing: out });
        const i = r.querySelector('.hpv i'), b = r.querySelector('.hpv b');
        if (i && i.style.width !== p.w) play(i, [{ width: p.w }, { width: i.style.width }], { duration: 380, easing: out });
        if (b && +b.textContent < p.hp) play(r.querySelector('.avw'), [{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-5deg)' }, { transform: 'translateX(5px) rotate(4deg)' }, { transform: 'none' }], { duration: 260 });
        else if (b && +b.textContent > p.hp) play(b, [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 300, easing: spring });
      });
    }
    if (ui === 'builder' && !now.home && (was.home || was.step !== now.step)) {
      const num = s => parseInt(s) || 0, dir = was.home || num(now.step) >= num(was.step) ? 1 : -1;
      play(app.querySelector('.main'), [{ transform: `translateX(${dir * 36}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: out });
    }
    if (ui === 'prices' && was.hash !== now.hash) play(app.querySelector('.tabbody') || app, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: out });
  }).observe(app, { childList: true });

  // Прейскурант: панели выезжают снизу
  if (ui === 'prices') for (const id of ['billsheet', 'infosheet']) {
    const el = document.getElementById(id);
    if (el) new MutationObserver(() => { if (!el.hidden) play(el.firstElementChild, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 320, easing: out }); }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
  }

  // Конструктор: искры, когда к20 показал двадцатку
  if (ui === 'builder') document.addEventListener('click', e => {
    const b = e.target.closest('.d20b[data-a=roll]');
    if (!b) return;
    clearTimeout(heroCrit);
    heroCrit = setTimeout(() => { if (b.isConnected && b.querySelector('.crit')) burst(b); }, 760);
  });
})();
