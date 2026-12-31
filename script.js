/* ==========================================================
   CLUB BASKETBALL FELINOS · «ARENA FELINA»
   Motor de scroll propio (un solo rAF) + módulos con try/catch:
   si uno falla, el resto sigue y el contenido queda visible.
   ========================================================== */
(() => {
  'use strict';

  /* Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos) */
  const WHATSAPP_NUMBER = "529997372021";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  let vw = innerWidth, vh = innerHeight;

  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[Felinos] módulo ' + name + ' falló:', e); } };
  const handlers = [];            // se ejecutan en cada frame de scroll
  const onScrollFrame = fn => handlers.push(fn);

  const waUrl = text => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  /* ---------- WhatsApp ---------- */
  safe('whatsapp', () => {
    const els = $$('[data-wa]');
    if (!WHATSAPP_NUMBER) {
      els.forEach(e => { e.hidden = true; });
      const f = $('#form-contacto'); if (f) f.hidden = true;
      const w = $('#waFloat'); if (w) w.hidden = true;
      return;
    }
    els.forEach(a => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    const bubble = $('#waBubble');
    if (bubble) {
      setTimeout(() => {
        bubble.classList.add('show');
        setTimeout(() => bubble.classList.remove('show'), 5000);
      }, 6000);
    }
  });

  /* ---------- Cargador (≤ 1.9 s, mínimo 1.4 s) ---------- */
  safe('loader', () => {
    const ld = $('#loader'); if (!ld) { root.classList.remove('is-loading'); root.classList.add('ready'); return; }
    const num = $('#ldNum'), bar = $('#ldBar');
    const t0 = performance.now();
    let loaded = document.readyState === 'complete';
    addEventListener('load', () => { loaded = true; });
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      if (num) num.textContent = '100';
      if (bar) bar.style.transform = 'scaleX(1)';
      ld.classList.add('out');
      root.classList.remove('is-loading');
      root.classList.add('ready');
      setTimeout(() => { ld.hidden = true; }, 900);
    };
    (function tick(now) {
      if (done) return;
      const t = now - t0;
      const p = clamp(t / 1700);
      if (num) num.textContent = String(Math.floor(easeOut(p) * 100)).padStart(3, '0');
      if (bar) bar.style.transform = `scaleX(${easeOut(p)})`;
      if ((t >= 1400 && loaded) || t >= 1900) finish();
      else requestAnimationFrame(tick);
    })(t0);
    setTimeout(finish, 2200); // red de seguridad
  });

  /* ---------- Revelado al scroll con respaldo por geometría ---------- */
  let revealSweep = () => {};
  safe('reveal', () => {
    const els = $$('[data-rv]');
    const show = el => el.classList.add('in');
    if (reduce) { els.forEach(show); return; }
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
      els.forEach(el => io.observe(el));
    } else els.forEach(show);
    revealSweep = () => {
      els.forEach(el => {
        if (el.classList.contains('in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * .98 && r.bottom > 0) show(el);
      });
    };
    onScrollFrame(revealSweep);
    addEventListener('load', () => setTimeout(revealSweep, 2000));
    setTimeout(revealSweep, 2600);
  });

  /* ---------- Barra superior + menú móvil ---------- */
  safe('nav', () => {
    const nav = $('#nav'), btn = $('#menuBtn'), menu = $('#menu');
    if (!nav) return;
    let lastY = scrollY, open = false;
    onScrollFrame(y => {
      if (Math.abs(y - lastY) > 6) {
        nav.classList.toggle('hide', y > lastY && y > 240 && !open);
        lastY = y;
      }
      if (y < 120) nav.classList.remove('hide');
      const max = Math.max(1, root.scrollHeight - vh);
      nav.style.setProperty('--sp', clamp(y / max).toFixed(4));
    });
    if (!btn || !menu) return;
    const setMenu = state => {
      open = state;
      const r = btn.getBoundingClientRect();
      menu.style.setProperty('--ox', (r.left + r.width / 2) + 'px');
      menu.style.setProperty('--oy', (r.top + r.height / 2) + 'px');
      menu.classList.toggle('open', open);
      menu.setAttribute('aria-hidden', String(!open));
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      root.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => setMenu(!open));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && open) setMenu(false); });
    addEventListener('resize', () => { if (open && innerWidth >= 1024) setMenu(false); });
  });

  /* ---------- Marcador de juego ---------- */
  safe('marcador', () => {
    const q = $('#sbQ'), t = $('#sbT'), score = $('#score');
    if (!q || !t) return;
    const dots = $$('.score__dots i');
    const fin = $('#contacto');
    const hero = $('#inicio');
    let last = '';
    const set = (qt, tt, qi) => {
      const key = qt + tt + qi;
      if (key === last) return; last = key;
      q.textContent = qt;
      if (t.textContent !== tt) {
        t.textContent = tt;
        t.classList.remove('flip'); void t.offsetWidth; t.classList.add('flip');
      }
      dots.forEach((d, i) => d.classList.toggle('on', i === qi));
    };
    onScrollFrame(y => {
      const max = Math.max(1, root.scrollHeight - vh);
      const p = clamp(y / max);
      const heroH = hero ? hero.offsetHeight : vh;
      const finTop = fin ? fin.getBoundingClientRect().top : 9999;
      if (y < heroH * .6) { set('TIP-OFF', '', -1); score.classList.remove('blink'); return; }
      if (finTop < vh * .55 || p > .985) { set('T. EXTRA', '00:00', 3); score.classList.add('blink'); return; }
      score.classList.remove('blink');
      const qn = Math.min(3, Math.floor(p * 4));
      const inner = p * 4 - qn;
      const secs = Math.round(720 * (1 - clamp(inner)));
      const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0');
      set('Q' + (qn + 1), `${mm}:${ss}`, qn);
    });
  });

  /* ---------- Riel de puntos ---------- */
  safe('riel', () => {
    const rail = $('#rail'); if (!rail) return;
    const items = [['inicio', 'Inicio'], ['club', 'El club'], ['mision', 'Misión y visión'], ['categorias', 'Categorías'], ['ramas', 'Ramas'], ['numeros', 'Números'], ['metodo', 'Método'], ['cancha', 'La cancha'], ['ruta', 'Primer paso'], ['vida', 'Vida de felino'], ['ubicacion', 'Ubicación'], ['faq', 'Preguntas'], ['contacto', '¡A la cancha!']];
    const secs = [];
    items.forEach(([id, label]) => {
      const el = document.getElementById(id); if (!el) return;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#' + id; a.dataset.t = label; a.setAttribute('aria-label', label);
      li.appendChild(a); rail.appendChild(li); secs.push([el, a]);
    });
    let cur = -1;
    onScrollFrame(() => {
      let idx = 0;
      secs.forEach(([el], i) => { if (el.getBoundingClientRect().top <= vh * .4) idx = i; });
      if (idx !== cur) { cur = idx; secs.forEach(([, a], i) => a.classList.toggle('on', i === idx)); }
    });
  });

  /* ---------- Botones magnéticos ---------- */
  safe('magnetico', () => {
    if (!finePointer || reduce) return;
    $$('.btn--magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - .5) * 16;
        const dy = ((e.clientY - r.top) / r.height - .5) * 16;
        b.style.transform = `translate(${clamp(dx, -8, 8).toFixed(1)}px,${clamp(dy, -8, 8).toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  });

  /* ---------- HERO: brasas, tilt del emblema, parallax ---------- */
  safe('hero', () => {
    const hero = $('#inicio'); if (!hero) return;
    const cv = $('#embers'), ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    const tilt = $('#tilt'), emblemWrap = $('#heroEmblem'), court = $('#court'), text = $('#heroText');
    let W = 0, H = 0, dpr = 1, parts = [], visible = true, running = false;
    let mx = 0, my = 0, tx = 0, ty = 0, cx = 0, cy = 0;

    const mk = init => ({
      x: Math.random() * W, y: init ? Math.random() * H : H + 10,
      r: Math.random() * 2.2 + .7, vy: Math.random() * .55 + .2, ph: Math.random() * 6.28,
      amp: Math.random() * 22 + 6, fr: Math.random() * .02 + .006,
      gold: Math.random() < .42, star: Math.random() < .12, tw: Math.random() * 6.28
    });
    const size = () => {
      if (!cv) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 700 ? 30 : 70;
      parts = Array.from({ length: n }, () => mk(true));
    };
    const star = (x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, rr = i % 2 ? r * .35 : r * 2.6;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    };
    let tick = 0;
    const loop = () => {
      if (!running) return;
      tick += 1;
      if (ctx) {
        ctx.clearRect(0, 0, W, H);
        for (const p of parts) {
          p.y -= p.vy; p.ph += p.fr; p.tw += .05;
          if (p.y < -12) Object.assign(p, mk(false));
          const x = p.x + Math.sin(p.ph) * p.amp + mx * p.r * 7;
          const y = p.y + my * p.r * 4;
          const a = clamp(p.y / H * 1.7) * (.45 + .55 * Math.abs(Math.sin(p.tw)));
          ctx.globalAlpha = a;
          ctx.fillStyle = ctx.shadowColor = p.gold ? '#FFB81C' : '#FF7A3D';
          ctx.shadowBlur = 10;
          if (p.star) star(x, y, p.r); else { ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
      // tilt suave del emblema (solo puntero fino)
      cx = lerp(cx, tx, .08); cy = lerp(cy, ty, .08);
      if (tilt && finePointer) {
        tilt.style.setProperty('--rx', (-cy * 12).toFixed(2) + 'deg');
        tilt.style.setProperty('--ry', (cx * 12).toFixed(2) + 'deg');
      }
      requestAnimationFrame(loop);
    };
    const start = () => { if (running || reduce || !visible || document.hidden) return; running = true; requestAnimationFrame(loop); };
    const stop = () => { running = false; };

    if (!reduce) {
      size();
      addEventListener('resize', () => { size(); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(hero);
      }
      document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
      if (finePointer) {
        hero.addEventListener('pointermove', e => {
          const r = hero.getBoundingClientRect();
          mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
          tx = mx * 2; ty = my * 2;
        });
        hero.addEventListener('pointerleave', () => { tx = ty = mx = my = 0; });
      }
      start();
    }

    onScrollFrame(y => {
      if (y > hero.offsetHeight * 1.1) return;
      if (reduce) return;
      if (emblemWrap) emblemWrap.style.transform = `translate3d(0,${(-y * .2).toFixed(1)}px,0)`;
      if (court) court.style.transform = `translate3d(0,${(y * .1).toFixed(1)}px,0)`;
      if (text) {
        const k = clamp((y - hero.offsetHeight * .05) / (hero.offsetHeight * .6));
        text.style.opacity = (1 - k).toFixed(3);
        text.style.transform = `translate3d(0,${(-y * .08).toFixed(1)}px,0)`;
      }
    });
  });

  /* ---------- S2 Manifiesto: palabras que se iluminan ---------- */
  safe('manifiesto', () => {
    const box = $('.manifest'), p = $('#manifest'), ring = $('#ring');
    if (!box || !p) return;
    // envolver cada palabra conservando <em>
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tk => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) frag.appendChild(document.createTextNode(tk));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tk; frag.appendChild(s); }
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(p);
    const words = $$('.w', p);
    if (reduce) return;
    root.classList.add('fx');
    onScrollFrame(() => {
      const r = box.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const prog = clamp(-r.top / Math.max(1, r.height - vh));
      const n = words.length;
      words.forEach((w, i) => {
        const start = .06 + .74 * i / n;
        w.style.opacity = (.14 + .86 * clamp((prog - start) / .07)).toFixed(3);
      });
      if (ring) ring.style.transform = `translate3d(0,${((prog - .5) * -120).toFixed(1)}px,0)`;
    });
  });

  /* ---------- S3 Categorías: horizontal anclado / carrusel ---------- */
  safe('categorias', () => {
    const ladder = $('#categorias'), track = $('#track'), steps = $('#steps'), dots = $('#dots');
    if (!ladder || !track) return;
    const cards = $$('.card', track);
    cards.forEach(c => {
      if (!finePointer || reduce) return;
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (px * 100).toFixed(0) + '%');
        c.style.setProperty('--my', (py * 100).toFixed(0) + '%');
        c.style.setProperty('--ry', ((px - .5) * 12).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((.5 - py) * 10).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
    if (dots) cards.forEach(() => dots.appendChild(document.createElement('i')));
    let pinned = false, travel = 0;
    const layout = () => {
      pinned = !reduce && innerWidth >= 900;
      ladder.classList.toggle('pin-on', pinned);
      if (pinned) {
        track.style.transform = '';
        travel = Math.max(0, track.scrollWidth - innerWidth);
        ladder.style.height = (travel + innerHeight + 40) + 'px';
      } else {
        ladder.style.height = ''; track.style.transform = '';
      }
    };
    layout();
    addEventListener('resize', layout);
    addEventListener('load', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    root.classList.add('fx');

    const markCards = () => {
      cards.forEach(c => {
        const r = c.getBoundingClientRect();
        const mid = r.left + r.width / 2;
        c.classList.toggle('on', mid > 0 && mid < vw * .95 && r.right > 0);
      });
    };
    let nudged = false;
    onScrollFrame(() => {
      const r = ladder.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      if (pinned) {
        const prog = clamp(-r.top / Math.max(1, r.height - vh));
        track.style.transform = `translate3d(${(-prog * travel).toFixed(1)}px,0,0)`;
        if (steps) steps.style.setProperty('--lp', (prog * 100).toFixed(1) + '%');
      } else if (dots) {
        const idx = Math.round(track.scrollLeft / Math.max(1, (cards[0].offsetWidth + 16)));
        $$('i', dots).forEach((d, i) => d.classList.toggle('on', i === idx));
        if (!nudged && r.top < vh * .6 && track.scrollLeft < 4) {
          nudged = true;
          track.scrollTo({ left: 44, behavior: 'smooth' });
          setTimeout(() => track.scrollTo({ left: 0, behavior: 'smooth' }), 700);
        }
      }
      markCards();
    });
    track.addEventListener('scroll', () => { markCards(); if (dots) {
      const idx = Math.round(track.scrollLeft / Math.max(1, (cards[0].offsetWidth + 16)));
      $$('i', dots).forEach((d, i) => d.classList.toggle('on', i === idx)); } }, { passive: true });
  });

  /* ---------- S5 Números: conteo animado + reloj de tiro ---------- */
  safe('numeros', () => {
    const sec = $('#numeros'); if (!sec) return;
    const nums = $$('.led__n', sec), leds = $$('.led', sec);
    const fmt = (el, v) => {
      const dec = +(el.dataset.dec || 0), pad = +(el.dataset.pad || 0), suf = el.dataset.suf || '';
      let s = v.toFixed(dec); if (pad) s = s.padStart(pad, '0');
      return s + suf;
    };
    const countTo = el => {
      const to = parseFloat(el.dataset.count);
      if (reduce || isNaN(to)) { el.textContent = fmt(el, to); return; }
      const o = { v: 0 };
      if (window.anime) {
        window.anime({ targets: o, v: to, duration: 1800, easing: 'easeOutExpo', update: () => { el.textContent = fmt(el, o.v); }, complete: () => { el.textContent = fmt(el, to); } });
      } else {
        const t0 = performance.now();
        (function f(now) {
          const k = clamp((now - t0) / 1800);
          el.textContent = fmt(el, to * easeOut(k));
          if (k < 1) requestAnimationFrame(f); else el.textContent = fmt(el, to);
        })(t0);
      }
    };
    let seen = false, inView = false, timer = null;
    const run = () => { nums.forEach(countTo); leds.forEach(l => { l.classList.remove('pulse'); void l.offsetWidth; l.classList.add('pulse'); }); };
    // reloj de tiro 24 s
    const arc = $('#scArc'), dig = $('#scD'), clock = $('#shotclock');
    const C = 565.5;
    const sc = () => {
      if (!inView) return;
      const t = (performance.now() % 24000) / 1000;
      const left = 24 - t;
      if (arc) arc.style.strokeDashoffset = (C * (t / 24)).toFixed(1);
      if (dig) dig.textContent = String(Math.max(0, Math.ceil(left))).padStart(2, '0');
      if (clock) clock.classList.toggle('warn', left <= 5);
    };
    let scTimer = null;
    const onView = vis => {
      inView = vis;
      if (vis) {
        if (!seen) { seen = true; run(); }
        if (!timer) timer = setInterval(run, 10000);
        if (!scTimer && !reduce) scTimer = setInterval(sc, 100);
      } else {
        clearInterval(timer); timer = null; clearInterval(scTimer); scTimer = null;
      }
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => onView(es[0].isIntersecting), { threshold: .2 }).observe(sec);
    } else onView(true);
  });

  /* ---------- S6 Método: pila de tarjetas ---------- */
  safe('metodo', () => {
    const cards = $$('.scard'); if (cards.length < 2 || reduce) return;
    onScrollFrame(() => {
      const r0 = cards[0].parentElement.getBoundingClientRect();
      if (r0.bottom < -vh || r0.top > vh * 1.5) return;
      cards.forEach((c, i) => {
        if (i === cards.length - 1) return;
        const nr = cards[i + 1].getBoundingClientRect();
        const stickyTop = (innerWidth >= 1024 ? 100 : 88) + (i + 1) * 22;
        const p = clamp((vh - nr.top) / Math.max(1, vh - stickyTop));
        c.style.transform = `scale(${(1 - .06 * p).toFixed(4)})`;
        c.style.setProperty('--dim', (.4 * p).toFixed(3));
      });
    });
  });

  /* ---------- Videos del club: sin sonido y solo corren cuando se ven ---------- */
  safe('videos', () => {
    const vids = $$('video[data-lazyplay]');
    if (!vids.length || reduce) return;
    const go = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    if (!('IntersectionObserver' in window)) { vids.forEach(go); return; }
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) go(e.target); else e.target.pause(); });
    }, { threshold: .15 });
    vids.forEach(v => { v.muted = true; io.observe(v); });
  });

  /* ---------- S7 La cancha: imagen que se abre ---------- */
  safe('cancha', () => {
    const box = $('#cancha'), media = $('#expMedia'), img = $('#expImg');
    if (!box || !media || reduce) return;
    const words = $$('.xw', box);
    box.classList.add('is-fx');
    onScrollFrame(() => {
      const r = box.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const e = easeOut(clamp(p / .72));
      const mobile = innerWidth < 700;
      const t0 = mobile ? 24 : 22, s0 = mobile ? 14 : 30, r0 = 32;
      media.style.setProperty('--t', (t0 * (1 - e)).toFixed(2) + '%');
      media.style.setProperty('--s', (s0 * (1 - e)).toFixed(2) + '%');
      media.style.setProperty('--r', (r0 * (1 - e)).toFixed(1) + 'px');
      if (img) {
        box.style.setProperty('--z', (1.3 - .3 * e).toFixed(4));
        img.style.setProperty('--z', (1.3 - .3 * e).toFixed(4));
        img.style.setProperty('--py', ((.5 - p) * 40).toFixed(1) + 'px');
      }
      words.forEach((w, i) => {
        const dir = i === 1 ? 1 : -1;
        w.style.transform = `translate3d(${(dir * p * vw * .35).toFixed(1)}px,${((p - .5) * (i === 2 ? 60 : -60)).toFixed(1)}px,0)`;
        w.style.opacity = (1 - clamp((p - .5) / .4)).toFixed(3);
      });
      box.classList.toggle('show', p > .55);
    });
  });

  /* ---------- S8 Ruta: línea que se dibuja y balón que viaja ---------- */
  safe('ruta', () => {
    const route = $('#route'); if (!route || reduce) return;
    const steps = $$('.step', route);
    root.classList.add('fx');
    onScrollFrame(() => {
      const r = route.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      const focus = vh * .55;
      const p = clamp((focus - r.top) / Math.max(1, r.height));
      route.style.setProperty('--p', p.toFixed(4));
      const ballY = r.top + r.height * p;
      steps.forEach(s => {
        const n = s.querySelector('.step__n').getBoundingClientRect();
        s.classList.toggle('lit', n.top + n.height / 2 <= ballY + 4);
      });
    });
  });

  /* ---------- S9 Galería: parallax por columna ---------- */
  safe('galeria', () => {
    const mosaic = $('#mosaic'); if (!mosaic || reduce) return;
    const cols = $$('.mcol', mosaic), f = [40, -60, 20];
    onScrollFrame(() => {
      if (innerWidth < 700) { cols.forEach(c => { c.style.transform = ''; }); return; }
      const r = mosaic.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      const p = clamp((vh - r.top) / (vh + r.height));
      cols.forEach((c, i) => { c.style.transform = `translate3d(0,${((p - .5) * 2 * f[i]).toFixed(1)}px,0)`; });
    });
  });

  /* ---------- S10 Ubicación: tilt del pin ---------- */
  safe('pin', () => {
    const map = $('#map'), pin = $('#pin');
    if (!map || !pin || !finePointer || reduce) return;
    map.addEventListener('pointermove', e => {
      const r = map.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
      pin.style.transform = `translate(${(dx * 22).toFixed(1)}px,${(dy * 16).toFixed(1)}px) rotate(${(dx * 10).toFixed(1)}deg)`;
    });
    map.addEventListener('pointerleave', () => { pin.style.transform = ''; });
  });

  /* ---------- S12 Formulario → WhatsApp + chicharra ---------- */
  safe('formulario', () => {
    const form = $('#form-contacto'); if (!form) return;
    const nombre = $('#f-nombre'), peque = $('#f-peque'), anio = $('#f-anio'), msg = $('#f-msg');
    const check = (input, errId, text) => {
      const err = $('#' + errId);
      const bad = !input.value.trim();
      input.closest('.f').classList.toggle('bad', bad);
      input.setAttribute('aria-invalid', String(bad));
      if (err) err.textContent = bad ? text : '';
      return !bad;
    };
    nombre.addEventListener('input', () => { if (nombre.closest('.f').classList.contains('bad')) check(nombre, 'e-nombre', 'Escribe tu nombre.'); });
    peque.addEventListener('input', () => { if (peque.closest('.f').classList.contains('bad')) check(peque, 'e-peque', 'Escribe el nombre de tu peque.'); });
    nombre.addEventListener('blur', () => { if (nombre.value) check(nombre, 'e-nombre', 'Escribe tu nombre.'); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ok1 = check(nombre, 'e-nombre', 'Escribe tu nombre.');
      const ok2 = check(peque, 'e-peque', 'Escribe el nombre de tu peque.');
      if (!ok1 || !ok2) { (ok1 ? peque : nombre).focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      const rama = (form.querySelector('input[name="rama"]:checked') || {}).value;
      let t = `¡Hola Felinos! Soy ${nombre.value.trim()}. Quiero inscribir a ${peque.value.trim()}`;
      if (anio.value === 'No estoy seguro') t += ', y no estoy seguro del año de nacimiento';
      else if (anio.value) t += `, nacido en ${anio.value}`;
      if (rama) t += `, rama ${rama}`;
      t += '.';
      if (msg.value.trim()) t += ' ' + msg.value.trim().replace(/[.!?]*$/, '') + '.';
      t += ' ¿Me comparten categoría, horarios e inscripción?';
      const url = waUrl(t);
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (_) { /* nada */ } } else location.href = url;
      buzzer();
    });
  });

  function buzzer() {
    const b = $('#buzzer'), sc = $('#score');
    if (!b || reduce) return;
    b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    if (sc) { sc.classList.add('blink'); setTimeout(() => sc.classList.remove('blink'), 1500); }
    setTimeout(() => b.classList.remove('go'), 1300);
  }

  /* ---------- Volver arriba ---------- */
  safe('arriba', () => {
    const b = $('#toTop'); if (!b) return;
    b.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  });

  /* ---------- Motor de scroll: un solo rAF ---------- */
  safe('motor', () => {
    let ticking = false;
    const frame = () => {
      ticking = false;
      const y = scrollY;
      for (const h of handlers) { try { h(y); } catch (e) { /* un módulo no rompe a los demás */ } }
    };
    const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; request(); });
    addEventListener('load', () => { request(); setTimeout(request, 600); });
    request();
  });
})();
