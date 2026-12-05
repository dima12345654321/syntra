(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- phone clock ---------- */
  (function () {
    var d = new Date();
    var days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    var m = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    var el = $('.clock .d');
    if (el) el.textContent = days[d.getDay()] + ', ' + d.getDate() + ' ' + m[d.getMonth()];
    var hh = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
    $$('.clock .t, .status span:first-child').forEach(function (x) { x.textContent = hh; });
  })();

  /* ---------- scroll reveal ---------- */
  function onVisible(els, cb, opts) {
    if (!('IntersectionObserver' in window)) { els.forEach(cb); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { cb(e.target); io.unobserve(e.target); } });
    }, opts || { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }
  onVisible($$('.reveal'), function (el) { el.classList.add('on'); });

  /* ---------- hero network: chaos of particles assembles into an automation scheme ---------- */
  (function () {
    var hero = $('.hero');
    var canvas = $('.net-canvas');
    var stage = $('.net-stage');
    if (!hero || !canvas || !stage || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');

    var SOURCES = [
      { label: 'Сайт', cls: 't-blue', c: '#5eb0ff', y0: .13 },
      { label: 'WhatsApp', cls: 't-green', c: '#5ee07f', y0: .38 },
      { label: 'Instagram', cls: 't-pink', c: '#ff7a95', y0: .62 },
      { label: 'Kaspi', cls: 't-orange', c: '#ffb340', y0: .87 }
    ];
    var OUTPUTS = [
      { label: 'Отчёт в Telegram', short: 'Отчёт', cls: 't-sky', c: '#8fdcff', y0: .13, toast: ['a-orange', 'i-chart', 'Отчёт · 9:00', 'Выручка за вчера: 1 284 000 ₸. Сводка у директора.'] },
      { label: 'Счёт клиенту', short: 'Счёт', cls: 't-green', c: '#5ee07f', y0: .38, toast: ['a-green', 'i-doc', 'Счета', 'Счёт №1042 отправлен клиенту на почту.'] },
      { label: '1С', short: '1С', cls: 't-yellow', c: '#ffe066', y0: .62, toast: ['a-yellow', 'i-calc', '1С', 'Оплата проведена, документы в учёте.'] },
      { label: 'Склад', short: 'Склад', cls: 't-purple', c: '#d38bff', y0: .87, toast: ['a-purple', 'i-box', 'Склад', '3 позиции заканчиваются. Заказ подготовлен.'] }
    ];
    var HUB_COLORS = ['#3fb6ff', '#ff9f0a', '#64d2ff']; // logo colors: blue + orange

    // DOM labels (crisp text, styled with the site's chip colors)
    function nodeEl(n) {
      var w = document.createElement('div');
      w.className = 'net-node';
      var s = document.createElement('span');
      s.className = n.cls;
      w.appendChild(s);
      stage.appendChild(w);
      n.el = w; n.txt = s;
    }
    SOURCES.forEach(nodeEl);
    OUTPUTS.forEach(nodeEl);
    var hubEl = document.createElement('div');
    hubEl.className = 'net-hub';
    var hubImg = document.createElement('img');
    hubImg.src = 'logo-192.png'; hubImg.alt = ''; hubImg.width = 64; hubImg.height = 64;
    hubEl.appendChild(hubImg);
    var hubB = document.createElement('b'); hubB.textContent = 'CRM';
    hubEl.appendChild(hubB);
    stage.appendChild(hubEl);
    var labelEls = $$('.net-node', stage).concat([hubEl]);

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<div class="app"><svg><use href="#i-chart"/></svg></div><div><b></b><p></p></div>';
    stage.appendChild(toast);
    var toastApp = $('.app', toast), toastUse = $('use', toast), toastB = $('b', toast), toastP = $('p', toast);
    var toastTimer = 0;

    var W = 0, H = 0, dpr = 1, S = { x: 0, y: 0, w: 0, h: 0 }, hub = { x: 0, y: 0 };
    var parts = [], paths = { src: [], out: [] }, pulses = [];
    var pointer = { x: -9999, y: -9999, active: false };
    var t0 = performance.now(), lastSpawn = 0, running = true, labelsOn = false, narrow = false;

    // smooth S-curve (cubic bezier) sampled into points
    function curve(ax, ay, bx, by, step) {
      var mx = (ax + bx) / 2, pts = [];
      var n = Math.max(8, Math.round(Math.hypot(bx - ax, by - ay) * 1.15 / step));
      for (var i = 0; i <= n; i++) {
        var t = i / n, u = 1 - t;
        var x = u * u * u * ax + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * bx;
        var y = u * u * u * ay + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * by;
        pts.push([x, y]);
      }
      return pts;
    }

    function addPart(hx, hy, color, alpha, size, kind) {
      parts.push({
        x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0,
        hx: hx, hy: hy,
        cx: Math.random() * W, cy: Math.random() * H,
        ph: Math.random() * Math.PI * 2, sp: .2 + Math.random() * .5,
        delay: Math.random(), c: color, a: alpha, s: size, kind: kind
      });
    }

    function place(el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; }

    function layout() {
      var hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      W = hr.width; H = hr.height;
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = { x: sr.left - hr.left, y: sr.top - hr.top, w: sr.width, h: sr.height };
      narrow = S.w < 520;
      var xL = narrow ? .13 : .1, xR = narrow ? .87 : .9;
      hub = { x: S.x + S.w * .5, y: S.y + S.h * .5 };

      var old = parts;
      parts = []; paths = { src: [], out: [] };
      var step = narrow ? 5 : 3.2;
      var strands = narrow ? [0, 2.2] : [-3, 0, 3];

      // an edge is a few parallel strands of dots, densest in the middle
      function edge(p, color, skipA, skipB) {
        for (var i = skipA; i < p.length - skipB; i++) {
          var a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, p.length - 1)];
          var nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
          nx /= nl; ny /= nl;
          strands.forEach(function (o, si) {
            var j = (Math.random() - .5) * 1.4;
            addPart(p[i][0] + nx * (o + j), p[i][1] + ny * (o + j), color, si === 1 || strands.length < 3 ? .75 : .38, si === 1 ? 1.8 : 1.4, 'edge');
          });
        }
      }

      SOURCES.forEach(function (n) {
        n.x = S.x + S.w * xL; n.y = S.y + S.h * n.y0;
        var p = curve(n.x, n.y, hub.x, hub.y, step);
        paths.src.push(p);
        edge(p, n.c, 4, 6);
      });
      OUTPUTS.forEach(function (n) {
        n.x = S.x + S.w * xR; n.y = S.y + S.h * n.y0;
        var p = curve(hub.x, hub.y, n.x, n.y, step);
        paths.out.push(p);
        edge(p, n.c, 6, 4);
      });
      // hub: two crisp rings + a dense glowing cloud around the logo
      var r1 = narrow ? 40 : 54, r2 = narrow ? 54 : 74;
      [r1, r2].forEach(function (r, ri) {
        var n = Math.round(Math.PI * 2 * r / (narrow ? 5 : 3.6));
        for (var i = 0; i < n; i++) {
          var ang = i / n * Math.PI * 2;
          addPart(hub.x + Math.cos(ang) * r, hub.y + Math.sin(ang) * r, HUB_COLORS[Math.floor(i / n * 3) % 3], ri ? .5 : .9, ri ? 1.5 : 2, 'ring');
        }
      });
      var cloud = narrow ? 160 : 420;
      for (var c = 0; c < cloud; c++) {
        var ang = Math.random() * Math.PI * 2;
        var rr = r1 * .62 + Math.pow(Math.random(), 1.6) * (r2 * 1.5 - r1 * .62);
        addPart(hub.x + Math.cos(ang) * rr, hub.y + Math.sin(ang) * rr, HUB_COLORS[c % 3], .18 + Math.random() * .4, 1.3, 'ring');
      }
      var dust = narrow ? 90 : 260;
      for (var d = 0; d < dust; d++) addPart(Math.random() * W, Math.random() * H, '#ffffff', .22, 1.2, 'dust');

      // keep previous positions so a resize morphs instead of jumping
      for (var k = 0; k < parts.length && k < old.length; k++) { parts[k].x = old[k].x; parts[k].y = old[k].y; }

      SOURCES.forEach(function (n) { n.txt.textContent = n.label; place(n.el, n.x - S.x, n.y - S.y); });
      OUTPUTS.forEach(function (n) { n.txt.textContent = narrow ? n.short : n.label; place(n.el, n.x - S.x, n.y - S.y); });
      place(hubEl, hub.x - S.x, hub.y - S.y);
      if (reduce) draw(1, 0);
    }

    function flash(el) {
      el.classList.add('hit');
      setTimeout(function () { el.classList.remove('hit'); }, 320);
    }

    function showToast(o) {
      var d = o.toast;
      toastApp.className = 'app ' + d[0];
      toastUse.setAttribute('href', '#' + d[1]);
      toastB.textContent = d[2]; toastP.textContent = d[3];
      var tw = toast.offsetWidth || 220, th = toast.offsetHeight || 62;
      var x = clamp(o.x - S.x - o.el.offsetWidth / 2 - 14 - tw, 0, S.w - tw);
      var y = clamp(o.y - S.y - th / 2, 0, S.h - th);
      place(toast, x, y);
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2300);
    }

    function spawnPulse() {
      var si = Math.floor(Math.random() * SOURCES.length);
      var oi = Math.floor(Math.random() * OUTPUTS.length);
      var src = SOURCES[si], out = OUTPUTS[oi];
      flash(src.el);
      pulses.push({
        path: paths.src[si], t: 0, dur: 900, c: src.c, done: function () {
          flash(hubEl);
          pulses.push({
            path: paths.out[oi], t: 0, dur: 900, c: out.c, done: function () {
              flash(out.el);
              if (!toast.classList.contains('show')) showToast(out);
            }
          });
        }
      });
    }

    function pointAt(path, t) {
      t = clamp(t, 0, 1);
      var f = t * (path.length - 1), i = Math.floor(f), r = f - i;
      var a = path[i], b = path[Math.min(i + 1, path.length - 1)];
      return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
    }

    function draw(A, now) {
      ctx.clearRect(0, 0, W, H);
      var time = now / 1000, R = narrow ? 90 : 140;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], a, chx, chy;
        if (p.kind === 'dust') {
          a = 0;
          chx = p.hx + Math.sin(time * p.sp + p.ph) * 40;
          chy = p.hy + Math.cos(time * p.sp + p.ph) * 40;
        } else {
          a = easeInOut(clamp(A * 1.5 - p.delay * .5, 0, 1));
          chx = p.cx + Math.sin(time * p.sp + p.ph) * 30;
          chy = p.cy + Math.cos(time * p.sp * .8 + p.ph) * 30;
        }
        var tx = chx + (p.hx - chx) * a, ty = chy + (p.hy - chy) * a;
        if (reduce) { p.x = tx; p.y = ty; }
        else {
          p.vx += (tx - p.x) * .045; p.vy += (ty - p.y) * .045;
          if (pointer.active) {
            var dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
            if (d2 < R * R && d2 > .01) {
              var d = Math.sqrt(d2), f = 1 - d / R; f = f * f * 7;
              p.vx += dx / d * f; p.vy += dy / d * f;
            }
          }
          p.vx *= .84; p.vy *= .84;
          p.x += p.vx; p.y += p.vy;
        }
        ctx.globalAlpha = p.kind === 'dust' ? p.a : p.a * (.6 + .4 * a);
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      for (var j = pulses.length - 1; j >= 0; j--) {
        var pl = pulses[j];
        if (pl.t > 1) continue;
        for (var k = 0; k < 10; k++) {
          var tt = pl.t - k * .022;
          if (tt < 0) break;
          var pt = pointAt(pl.path, tt);
          ctx.globalAlpha = (1 - k / 10) * .9;
          ctx.fillStyle = pl.c;
          ctx.beginPath(); ctx.arc(pt[0], pt[1], Math.max(k === 0 ? 3.4 : 2.4 - k * .15, .6), 0, 6.283); ctx.fill();
        }
        var head = pointAt(pl.path, pl.t);
        var g = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], 18);
        g.addColorStop(0, pl.c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = .45; ctx.fillStyle = g;
        ctx.fillRect(head[0] - 18, head[1] - 18, 36, 36);
      }
      ctx.globalAlpha = 1;
    }

    var last = performance.now();
    function frame(now) {
      if (!running) return;
      var dt = Math.min(now - last, 50); last = now;
      var build = clamp(((now - t0) / 1000 - .5) / 2.4, 0, 1);
      var top = hero.getBoundingClientRect().top;
      var A = build * (1 - clamp(-top / (H * .7), 0, 1)); // scrolling away dissolves the scheme back into chaos

      var on = A > .8;
      if (on !== labelsOn) {
        labelsOn = on;
        labelEls.forEach(function (e) { e.classList.toggle('on', on); });
        if (!on) toast.classList.remove('show');
      }
      if (on && now - lastSpawn > 1100) { lastSpawn = now; spawnPulse(); }
      for (var j = pulses.length - 1; j >= 0; j--) {
        var pl = pulses[j];
        pl.t += dt / pl.dur;
        if (pl.t >= 1 && !pl.fired) { pl.fired = true; pl.done(); }
        if (pl.t >= 1.05) pulses.splice(j, 1);
      }
      draw(A, now);
      requestAnimationFrame(frame);
    }

    function setRunning(v) {
      if (reduce || v === running) return;
      running = v;
      if (v) { last = performance.now(); requestAnimationFrame(frame); }
    }

    // pointer: particles run away from the cursor, click/tap blows them apart
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.active = true;
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { pointer.active = false; });
    hero.addEventListener('pointercancel', function () { pointer.active = false; });
    hero.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') pointer.active = false; });
    hero.addEventListener('pointerdown', function (e) {
      if (reduce || e.target.closest('a,button')) return;
      var r = hero.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      parts.forEach(function (p) {
        var dx = p.x - px, dy = p.y - py, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 260) { var f = (1 - d / 260) * 22; p.vx += dx / d * f; p.vy += dy / d * f; }
      });
    });

    var rt = 0, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        // mobile browsers fire resize when the address bar hides; ignore height-only changes there
        if (!finePointer && window.innerWidth === lastW) return;
        lastW = window.innerWidth; layout();
      }, 120);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { setRunning(es[0].isIntersecting && !document.hidden); }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () {
      setRunning(!document.hidden && hero.getBoundingClientRect().bottom > 0);
    });

    layout();
    if (reduce) labelEls.forEach(function (e) { e.classList.add('on'); });
    else requestAnimationFrame(frame);
  })();

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduce) {
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * .22, y = (e.clientY - r.top - r.height / 2) * .35;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- spotlight cards ---------- */
  if (finePointer) {
    $$('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- manual / auto switch ---------- */
  (function () {
    var sw = $('.switch'), grid = $('.pain-grid');
    if (!sw || !grid) return;
    var touched = false;
    function set(auto) {
      sw.setAttribute('aria-checked', auto ? 'true' : 'false');
      grid.setAttribute('data-mode', auto ? 'auto' : 'manual');
      if (!auto && !reduce) $$('.notes-m .note', grid).forEach(function (n, i) {
        n.classList.remove('shake');
        setTimeout(function () { n.classList.add('shake'); }, 600 + i * 120);
      });
    }
    sw.addEventListener('click', function () { touched = true; set(sw.getAttribute('aria-checked') !== 'true'); });
    onVisible([grid], function () {
      set(false);
      setTimeout(function () { if (!touched) set(true); }, 3200);
    }, { threshold: .45 });
  })();

  /* ---------- counters ---------- */
  onVisible($$('.count'), function (el) {
    var to = +el.getAttribute('data-to');
    if (reduce || !to) return;
    var start = performance.now(), dur = 1300;
    el.textContent = '0';
    (function tick(now) {
      var t = clamp((now - start) / dur, 0, 1);
      el.textContent = Math.round(easeOutCubic(t) * to);
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  }, { threshold: .6 });

  /* ---------- works: pinned horizontal gallery ---------- */
  (function () {
    var sec = $('.works-sec'), pin = $('.works-pin'), vp = $('.works-viewport'), track = $('.works');
    if (!sec || !track) return;
    var cards = $$('.case', track), bar = $('.wbar span'), cnt = $('.wcount b');
    var total = cards.length, dist = 0, pinned = false;

    function setProgress(p) {
      if (bar) bar.style.transform = 'scaleX(' + (1 / total + (1 - 1 / total) * p).toFixed(4) + ')';
      if (cnt) cnt.textContent = ('0' + (Math.round(p * (total - 1)) + 1)).slice(-2);
    }

    function measure() {
      pinned = !reduce && window.innerWidth >= 900;
      sec.classList.toggle('pinned', pinned);
      track.style.transform = '';
      if (pinned) {
        dist = Math.max(0, track.scrollWidth - vp.clientWidth);
        pin.style.height = (window.innerHeight - 52 + dist) + 'px';
      } else {
        pin.style.height = '';
      }
      update();
    }

    function update() {
      if (pinned) {
        var p = dist ? clamp((52 - pin.getBoundingClientRect().top) / dist, 0, 1) : 0;
        track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
        setProgress(p);
      } else {
        var max = vp.scrollWidth - vp.clientWidth;
        setProgress(max > 0 ? vp.scrollLeft / max : 0);
      }
    }

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!pinned || ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    vp.addEventListener('scroll', function () { if (!pinned) update(); }, { passive: true });
    var rt = 0, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (!finePointer && window.innerWidth === lastW) return;
        lastW = window.innerWidth; measure();
      }, 150);
    });
    measure();

    // play each card's mini-demo when it becomes visible
    if (reduce) cards.forEach(function (c) { c.classList.add('play'); });
    else onVisible(cards, function (c) { c.classList.add('play', 'live'); }, { threshold: .55 });

    // stock sync demo: the same number changes on all marketplaces at once
    var stock = $('.tbl.stock');
    if (stock && !reduce) {
      var rows = $$('tr', stock).slice(1);
      setInterval(function () {
        if (document.hidden || !stock.closest('.case').classList.contains('play')) return;
        var nums = $$('.num', rows[Math.floor(Math.random() * rows.length)]);
        var v = +nums[0].textContent;
        v = v > 0 ? v - 1 : 12;
        nums.forEach(function (n, i) {
          setTimeout(function () {
            n.textContent = v;
            n.classList.toggle('z', v === 0);
            n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash');
          }, i * 90);
        });
      }, 2200);
    }
  })();

  /* ---------- steps progress ---------- */
  (function () {
    var steps = $('.steps');
    if (!steps) return;
    var line = $('.steps-line', steps), items = $$('.step', steps);
    if (reduce) { items.forEach(function (s) { s.classList.add('lit'); }); return; }
    function upd() {
      var r = steps.getBoundingClientRect(), vh = window.innerHeight;
      var p = clamp((vh * .85 - r.top) / (vh * .45), 0, 1);
      if (line) line.style.setProperty('--p', p.toFixed(3));
      items.forEach(function (s, i) { s.classList.toggle('lit', p >= i / items.length + .04); });
    }
    var tk = false;
    window.addEventListener('scroll', function () {
      if (tk) return; tk = true;
      requestAnimationFrame(function () { tk = false; upd(); });
    }, { passive: true });
    upd();
  })();

  /* ---------- lead form ---------- */
  (function () {
    var form = $('.lead-form');
    if (!form) return;
    var err = $('.f-err', form), done = $('.f-done', form);

    function bad(input, text) {
      var f = input.closest('.field');
      f.classList.remove('bad'); void f.offsetWidth; f.classList.add('bad');
      input.setAttribute('aria-invalid', 'true');
      err.textContent = text;
      input.focus();
    }
    $$('input, textarea', form).forEach(function (i) {
      i.addEventListener('input', function () {
        var f = i.closest('.field');
        if (f) f.classList.remove('bad');
        i.removeAttribute('aria-invalid');
      });
    });

    function showError(text) {
      err.textContent = text + ' ';
      var a = document.createElement('a');
      a.href = 'https://t.me/diimakubli'; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = 'Написать в Telegram';
      err.appendChild(a);
    }

    function validContact(v) {
      var digits = v.replace(/\D/g, '');
      if (/^[\d\s()+\-]+$/.test(v)) return digits.length >= 10 && digits.length <= 15;
      return /^(@|https?:\/\/t\.me\/|t\.me\/)?[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(v);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.classList.contains('sending')) return;
      err.textContent = '';
      var name = form.elements.name, contact = form.elements.contact;
      var nv = name.value.trim(), cv = contact.value.trim();
      if (nv.length < 2) return bad(name, 'Укажите имя.');
      if (!validContact(cv)) return bad(contact, 'Укажите телефон с кодом страны или ник в Telegram.');

      var success = function () {
        form.classList.remove('sending');
        form.classList.add('done');
        setTimeout(function () { done.focus(); }, 400);
      };
      if (form.elements.website.value) { success(); return; } // bot trap

      var tasks = $$('input[name="tasks"]:checked', form).map(function (c) { return c.value; });
      var payload = { name: nv, contact: cv, tasks: tasks, message: form.elements.message.value.trim(), website: '' };

      form.classList.add('sending');
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(to);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        success();
      }).catch(function () {
        clearTimeout(to);
        form.classList.remove('sending');
        showError('Не получилось отправить заявку.');
      });
    });
  })();
})();
