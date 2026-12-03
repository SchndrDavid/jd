/* ==========================================================================
   Elektroinstalace JD – animované pozadí hero sekce
   Jiskry „proudu“ běhají po čtvercové mřížce, za sebou nechávají svítící stopu
   a krátce rozsvěcují čtverečky, kolem kterých projdou. Vrstva je lehce rozmazaná (CSS blur).

   Výkon:
   - kde to prohlížeč umí (OffscreenCanvas), kreslí se ve Web Workeru, takže animace
     vůbec nezatěžuje hlavní vlákno; jinak se kreslí normálně na stránce,
   - kreslí se jen když je hero vidět a záložka je aktivní, start až po načtení stránky,
   - při prefers-reduced-motion se animace nespustí (zůstane statická CSS mřížka).

   Tentýž soubor slouží jako skript stránky i jako kód workeru.
   ========================================================================== */

/* ---------- Nastavení vzhledu ---------- */
var FX = {
  CELL: 40,                 // velikost čtverečku (stejná jako CSS mřížka v .hero)
  ACCENT: '242, 178, 0',    // barva jisker (RGB akcentu --c-accent #F2B200)
  TRAIL_CELLS: 6,           // délka stopy v počtu políček
  SPEED_MIN: 70,            // rychlost v px/s
  SPEED_MAX: 170,
  DENSITY: 55000,           // 1 jiskra na tolik px² plochy
  MAX_SPARKS: 22,
  GLOW_R: 26                // poloměr záře jiskry
};

/* ---------- Kreslicí jádro (běží ve workeru, nebo na stránce) ---------- */
function createFxEngine(canvas, makeCanvas) {
  'use strict';
  var C = FX.CELL, ACC = FX.ACCENT;
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, cols = 0, rows = 0, dpr = 1;
  var gridLayer = null, sparks = [], cells = {};
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // Záře jiskry se předkreslí jednou (rychlejší než gradient v každém snímku)
  var R0 = FX.GLOW_R;
  var glow = makeCanvas(R0 * 2, R0 * 2);
  (function () {
    var g = glow.getContext('2d');
    var grad = g.createRadialGradient(R0, R0, 0, R0, R0, R0);
    grad.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    grad.addColorStop(0.25, 'rgba(' + ACC + ', 0.45)');
    grad.addColorStop(1, 'rgba(' + ACC + ', 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, R0 * 2, R0 * 2);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(R0, R0, 1.8, 0, Math.PI * 2);
    g.fill();
  })();

  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(n) { return Math.floor(Math.random() * n); }

  function spawn() {
    var d = DIRS[randInt(4)];
    var nx = randInt(cols + 1), ny = randInt(rows + 1);
    return {
      nx: nx, ny: ny, dx: d[0], dy: d[1], progress: 0,
      speed: rand(FX.SPEED_MIN, FX.SPEED_MAX),
      path: [{ x: nx * C, y: ny * C }],
      age: 0, life: rand(3, 8), size: rand(0.8, 1.25)
    };
  }

  function resize(w, h, ratio) {
    W = w; H = h; dpr = ratio;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / C);
    rows = Math.ceil(H / C);

    // Mřížka se předkreslí jednou do vlastní vrstvy
    gridLayer = makeCanvas(canvas.width, canvas.height);
    var g = gridLayer.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.strokeStyle = 'rgba(255, 255, 255, 0.075)';
    g.lineWidth = 1;
    g.beginPath();
    for (var x = 0; x <= W; x += C) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
    for (var y = 0; y <= H; y += C) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
    g.stroke();

    var target = Math.round(Math.min(FX.MAX_SPARKS, Math.max(6, (W * H) / FX.DENSITY)));
    while (sparks.length < target) sparks.push(spawn());
    sparks.length = target;
    draw();
  }

  function lightCell(s) {
    // rozsvítí jeden ze dvou čtverečků po stranách právě projetého úseku
    var side = Math.random() < 0.5 ? -1 : 0;
    var cx = s.dx !== 0 ? s.nx - (s.dx > 0 ? 1 : 0) : s.nx + side;
    var cy = s.dy !== 0 ? s.ny - (s.dy > 0 ? 1 : 0) : s.ny + side;
    cells[cx + ',' + cy] = 1;
  }

  function update(dt) {
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      s.age += dt;
      s.progress += s.speed * dt;
      while (s.progress >= C) {
        s.progress -= C;
        s.nx += s.dx;
        s.ny += s.dy;
        s.path.push({ x: s.nx * C, y: s.ny * C });
        if (s.path.length > FX.TRAIL_CELLS + 1) s.path.shift();
        if (Math.random() < 0.55) lightCell(s);
        // na křižovatce rovně, nebo odbočit (nikdy necouvat)
        if (Math.random() < 0.32) {
          var sign = Math.random() < 0.5 ? 1 : -1;
          if (s.dy === 0) { s.dx = 0; s.dy = sign; } else { s.dy = 0; s.dx = sign; }
        }
      }
      var out = s.nx < -1 || s.ny < -1 || s.nx > cols + 1 || s.ny > rows + 1;
      if (s.age > s.life + 0.8 || out) sparks[i] = spawn();
    }
    for (var key in cells) {
      cells[key] -= dt * 0.7;
      if (cells[key] <= 0) delete cells[key];
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (gridLayer) ctx.drawImage(gridLayer, 0, 0, W, H);

    // rozsvícené čtverečky
    for (var key in cells) {
      var p = key.split(',');
      ctx.fillStyle = 'rgba(' + ACC + ',' + (cells[key] * 0.09).toFixed(3) + ')';
      ctx.fillRect(p[0] * C + 1, p[1] * C + 1, C - 1, C - 1);
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      // plynulý náběh a dohasnutí
      var a = Math.max(0, Math.min(1, s.age / 0.5, (s.life + 0.8 - s.age) / 0.8));
      if (a <= 0) continue;
      var hx = s.nx * C + s.dx * s.progress;
      var hy = s.ny * C + s.dy * s.progress;
      var pts = s.path.concat([{ x: hx, y: hy }]);

      // stopa: úseky s ubývající intenzitou
      var n = pts.length - 1;
      for (var k = 1; k <= n; k++) {
        var f = k / n;
        ctx.strokeStyle = 'rgba(' + ACC + ',' + (f * f * 0.75 * a).toFixed(3) + ')';
        ctx.lineWidth = 1.2 + f * 1.3;
        ctx.beginPath();
        ctx.moveTo(pts[k - 1].x + 0.5, pts[k - 1].y + 0.5);
        ctx.lineTo(pts[k].x + 0.5, pts[k].y + 0.5);
        ctx.stroke();
      }

      // záře hlavy jiskry
      var R = R0 * s.size;
      ctx.globalAlpha = a;
      ctx.drawImage(glow, hx - R, hy - R, R * 2, R * 2);
      ctx.globalAlpha = 1;
    }
  }

  /* Smyčka animace */
  var raf = self.requestAnimationFrame
    ? function (cb) { return self.requestAnimationFrame(cb); }
    : function (cb) { return setTimeout(function () { cb(performance.now()); }, 16); };
  var caf = self.cancelAnimationFrame ? function (id) { self.cancelAnimationFrame(id); } : clearTimeout;
  var frameId = 0, last = 0;

  function frame(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    update(dt);
    draw();
    frameId = raf(frame);
  }

  return {
    resize: resize,
    start: function () { if (!frameId) { last = 0; frameId = raf(frame); } },
    stop: function () { if (frameId) caf(frameId); frameId = 0; }
  };
}

/* ---------- Worker ---------- */
if (typeof document === 'undefined') {
  var workerEngine = null;
  self.onmessage = function (e) {
    var m = e.data;
    if (m.type === 'init') {
      workerEngine = createFxEngine(m.canvas, function (w, h) { return new OffscreenCanvas(w, h); });
      workerEngine.resize(m.w, m.h, m.dpr);
    } else if (workerEngine && m.type === 'resize') {
      workerEngine.resize(m.w, m.h, m.dpr);
    } else if (workerEngine && m.type === 'run') {
      if (m.on) workerEngine.start(); else workerEngine.stop();
    }
  };
} else {
  /* ---------- Stránka ---------- */
  (function () {
    'use strict';
    var hero = document.querySelector('.hero');
    var canvas = hero && hero.querySelector('.hero__fx');
    if (!canvas || !canvas.getContext) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var script = document.currentScript;
    var visible = true;
    var api; // { resize(w,h,dpr), run(bool) }

    function size() {
      var r = hero.getBoundingClientRect();
      return { w: Math.ceil(r.width), h: Math.ceil(r.height), dpr: Math.min(window.devicePixelRatio || 1, 1.5) };
    }

    function setupWorker() {
      var off = canvas.transferControlToOffscreen();
      var worker = new Worker(script.src);
      var s = size();
      worker.postMessage({ type: 'init', canvas: off, w: s.w, h: s.h, dpr: s.dpr }, [off]);
      return {
        resize: function (z) { worker.postMessage({ type: 'resize', w: z.w, h: z.h, dpr: z.dpr }); },
        run: function (on) { worker.postMessage({ type: 'run', on: on }); }
      };
    }

    function setupInline() {
      var engine = createFxEngine(canvas, function (w, h) {
        var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
      });
      var s = size();
      engine.resize(s.w, s.h, s.dpr);
      return {
        resize: function (z) { engine.resize(z.w, z.h, z.dpr); },
        run: function (on) { if (on) engine.start(); else engine.stop(); }
      };
    }

    function update() { api.run(visible && !document.hidden); }

    function init() {
      try {
        api = ('transferControlToOffscreen' in canvas && 'OffscreenCanvas' in window && script)
          ? setupWorker() : setupInline();
      } catch (err) {
        return; // když cokoli selže, zůstane statická CSS mřížka
      }
      hero.classList.add('hero--fx'); // schová CSS mřížku, kreslí ji canvas

      var lastW = 0, lastH = 0;
      if ('ResizeObserver' in window) {
        new ResizeObserver(function () {
          var z = size();
          if (z.w === lastW && z.h === lastH) return;
          lastW = z.w; lastH = z.h;
          api.resize(z);
        }).observe(hero);
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          update();
        }).observe(hero);
      }
      document.addEventListener('visibilitychange', update);
      update();
    }

    // Start chvíli po načtení stránky, až je vše interaktivní. Pozadí pak plynule naběhne
    // (opacity v CSS), takže zpoždění není vidět a nezdržuje první vykreslení ani klikání.
    var START_DELAY_MS = 1500;
    function later() {
      setTimeout(function () {
        if ('requestIdleCallback' in window) requestIdleCallback(init, { timeout: 1000 });
        else init();
      }, START_DELAY_MS);
    }
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later);
  })();
}
