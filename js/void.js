// The void: an infinite field built from a repeating tile of projects.
// Drag / swipe to pan, pinch or Ctrl+wheel to zoom, click / tap a project to open it.
(function () {
  var stage = document.getElementById('void');
  var world = document.getElementById('world');
  var projects = window.PROJECTS.filter(function (p) { return p.image; }).sort(function (a, b) { return a.slot - b.slot; });
  var mobileMQ = window.matchMedia('(max-width: 720px)');

  // Where each project sits in a tile: pixel offsets from the tile's centre, in the same order as the slide deck.
  // The first project is nearest the centre and each one after it sits further out. The centre itself (the
  // landing text) stays clear, and every project appears once per tile before anything repeats.
  var OFF = [[-780, -40], [830, -300], [-80, 660], [880, 380], [-300, -690], [560, -840], [-1330, 430], [1640, -60], [-1130, -760], [1300, 960]];
  // Phones: one narrow zig-zag column that runs up and down from the centre.
  var OFF_M = [[-60, -520], [55, 520], [-55, -870], [55, 880], [-55, -1220], [55, 1230], [-55, -1560], [55, 1620], [-55, -1890], [55, 2000]];
  var CAP = 28, isM, SL, IS, TW, TH, MIN, MAX, baseScale;
  var cam = { x: 0, y: 0, s: 1 };
  var tiles = new Map();
  var active = false, atLanding = false, suppressClick = false, onOpen = function () {}, onEnter = function () {};
  function leaveLanding() { if (atLanding) { atLanding = false; onEnter(); } }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hash(x, y) { var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function params() {
    var m = mobileMQ.matches;
    isM = m; SL = (m ? OFF_M : OFF).slice(0, projects.length); IS = m ? .5 : 1; TW = m ? 700 : 3800; TH = m ? 4500 : 2700;
    MIN = m ? .35 : .3; MAX = m ? 1.5 : 1.8;
    baseScale = m ? 1 : clamp(Math.min(stage.clientWidth / 1440, stage.clientHeight / 1029), .6, 1.6);
  }

  // Every project in a tile, as rectangles in world space (used for drawing and for the overlap check)
  function tileItems(tx, ty) {
    var identity = tx === 0 && ty === 0, hs = hash(tx, ty), r = rng(hs), n = projects.length, out = [];
    SL.forEach(function (f, i) {
      var p = projects[identity ? i : (i + hs % n) % n];
      var jx = identity ? 0 : (r() - .5) * .015 * TW, jy = identity ? 0 : (r() - .5) * .012 * TH;
      var w = p.w * IS, h = p.h * IS;
      out.push({ p: p, x: tx * TW + TW / 2 + f[0] + jx - w / 2, y: ty * TH + TH / 2 + f[1] + jy - h / 2, w: w, h: h + CAP });
    });
    return out;
  }
  function buildTile(tx, ty) {
    var el = document.createElement('div');
    el.className = 'tile';
    tileItems(tx, ty).forEach(function (it) {
      var p = it.p, b = document.createElement('button');
      b.type = 'button'; b.className = 'proj'; b.dataset.slug = p.slug;
      b.setAttribute('aria-label', p.title + ', ' + p.year);
      b.style.left = it.x + 'px'; b.style.top = it.y + 'px'; b.style.width = it.w + 'px';
      b.innerHTML = '<img src="' + p.image + '" alt="" width="' + it.w + '" height="' + (it.h - CAP) + '" draggable="false" decoding="async"' +
        (p.pos ? ' style="height:' + (it.h - CAP) + 'px;object-fit:cover;object-position:' + p.pos + '"' : '') + '>' +
        (p.caption === '' ? '' : '<span class="cap"><span>' + (p.caption || p.title).toUpperCase() + '</span><span>' + p.year + '</span></span>');
      el.appendChild(b);
    });
    return el;
  }

  function ensureTiles(vw, vh) {
    var hw = vw / 2 / cam.s + 320, hh = vh / 2 / cam.s + 320;
    var x0 = Math.floor((cam.x - hw) / TW), x1 = Math.floor((cam.x + hw) / TW);
    var y0 = Math.floor((cam.y - hh) / TH), y1 = Math.floor((cam.y + hh) / TH);
    tiles.forEach(function (el, key) {
      var p = key.split(','), x = +p[0], y = +p[1];
      if (x < x0 || x > x1 || y < y0 || y > y1) { el.remove(); tiles.delete(key); }
    });
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var k = x + ',' + y;
      if (!tiles.has(k)) { var el = buildTile(x, y); world.appendChild(el); tiles.set(k, el); }
    }
  }

  // ---- camera: input moves a TARGET; the view eases toward it so everything has weight ----
  var tgt = { x: 0, y: 0, s: 1 };
  var FEEL = {
    lagXY: .45,       // seconds for the view to catch up when panning (bigger = heavier)
    lagS: 1.0,       // same for zoom
    drag: .6,        // how much of your hand's movement the world follows (1 = 1:1)
    wheelPan: .55,   // scroll / trackpad pan sensitivity
    wheelZoom: .003, // zoom sensitivity
    glide: .968,     // momentum kept per 16.7ms after a flick (lower = stops sooner)
    flick: .95,      // how much of the release speed carries into the glide
    maxSpeed: 2.4,   // fastest the world can be flung (pixels per ms)
    stretch: .28,    // how far zoom can be pulled past its limits (it gets harder the further you go), then springs back
    spring: 4.6,     // zoom spring stiffness (bigger = snappier)
    bounce: .62      // zoom spring damping: 1 = no overshoot, lower = a softer, bouncier settle
  };


  var sv = 0, vel = { x: 0, y: 0 }, loop = 0, lastNow = 0, anchor = { x: 0, y: 0 }, settleT = 0;

  function apply() {
    var vw = stage.clientWidth, vh = stage.clientHeight;
    world.style.transform = 'translate3d(' + vw / 2 + 'px,' + vh / 2 + 'px,0) scale(' + cam.s + ') translate3d(' + (-cam.x) + 'px,' + (-cam.y) + 'px,0)';
    ensureTiles(vw, vh);
  }
  function kick() { if (!loop) { lastNow = performance.now(); loop = requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = Math.min(.05, (now - lastNow) / 1000), ms = dt * 1000; lastNow = now;
    if (Math.abs(vel.x) > .01 || Math.abs(vel.y) > .01) {
      tgt.x -= vel.x * ms / tgt.s; tgt.y -= vel.y * ms / tgt.s;
      var f = Math.pow(FEEL.glide, ms / 16.7); vel.x *= f; vel.y *= f;
    } else { vel.x = vel.y = 0; }
    var kx = 1 - Math.exp(-dt / FEEL.lagXY);
    cam.x += (tgt.x - cam.x) * kx; cam.y += (tgt.y - cam.y) * kx;
    var w = FEEL.spring, ls = Math.log(cam.s), lt = Math.log(tgt.s), steps = 3, h = dt / steps;   // zoom is a spring on log-scale, so it can overshoot a touch
    for (var q = 0; q < steps; q++) { sv += ((lt - ls) * w * w - 2 * FEEL.bounce * w * sv) * h; ls += sv * h; }
    cam.s = Math.exp(ls);
    apply();
    var busy = vel.x || vel.y || Math.abs(tgt.x - cam.x) * cam.s > .05 || Math.abs(tgt.y - cam.y) * cam.s > .05 || Math.abs(tgt.s - cam.s) > .0004 || Math.abs(sv) > .0004;
    if (busy) loop = requestAnimationFrame(tick);
    else { loop = 0; sv = 0; cam.x = tgt.x; cam.y = tgt.y; cam.s = tgt.s; apply(); }
  }
  function snap() { sv = 0; cam.x = tgt.x; cam.y = tgt.y; cam.s = tgt.s; apply(); }
  function grab() { sv = 0; vel.x = vel.y = 0; tgt.x = cam.x; tgt.y = cam.y; tgt.s = cam.s; clearTimeout(settleT); }

  function reset() {
    tiles.forEach(function (el) { el.remove(); }); tiles.clear();
    params();
    tgt.x = TW / 2; tgt.y = TH / 2; tgt.s = baseScale; vel.x = vel.y = 0;
    snap();
  }

  // zoom the target about a screen point; may stretch past the limits, then springs back
  function zoomTo(cx, cy, ns, loose) {
    var vw = stage.clientWidth, vh = stage.clientHeight, st = loose ? FEEL.stretch : 0;
    ns = clamp(ns, MIN * (1 - st), MAX * (1 + st));
    var wx = tgt.x + (cx - vw / 2) / tgt.s, wy = tgt.y + (cy - vh / 2) / tgt.s;
    tgt.s = ns; tgt.x = wx - (cx - vw / 2) / ns; tgt.y = wy - (cy - vh / 2) / ns;
    anchor.x = cx; anchor.y = cy; kick();
  }
  // rubber band: past MIN / MAX each extra bit of zoom counts for less, so the limit feels like it pushes back
  function rubber(z, inverse) {
    var L = Math.log(1 + FEEL.stretch), lim = z > MAX ? MAX : z < MIN ? MIN : 0;
    if (!lim) return z;
    var o = Math.abs(Math.log(z / lim)), sgn = z > MAX ? 1 : -1;
    o = inverse ? -L * Math.log(Math.max(1e-6, 1 - Math.min(o, L * .999) / L)) : L * (1 - Math.exp(-o / L));
    return lim * Math.exp(sgn * o);
  }
  function zoomAt(cx, cy, factor) { zoomTo(cx, cy, rubber(rubber(tgt.s, true) * factor, false), true); scheduleSettle(); }
  function scheduleSettle() {
    clearTimeout(settleT);
    settleT = setTimeout(function () {
      if (ptrs.size > 1) return scheduleSettle();
      if (tgt.s < MIN || tgt.s > MAX) zoomTo(anchor.x, anchor.y, clamp(tgt.s, MIN, MAX), false);
    }, 140);
  }

  // ---- pointers (mouse, pen and touch; one finger pans, two fingers pinch) ----
  var ptrs = new Map(), moved = false, sx = 0, sy = 0, lastT = 0, pinch = null;
  stage.addEventListener('pointerdown', function (e) {
    if (!active) return;
    grab(); suppressClick = false;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { moved = false; sx = e.clientX; sy = e.clientY; lastT = e.timeStamp; }
    if (ptrs.size === 2) { var a = Array.from(ptrs.values()); pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2 }; moved = true; }
  });
  stage.addEventListener('pointermove', function (e) {
    if (!ptrs.has(e.pointerId)) return;
    var prev = ptrs.get(e.pointerId), dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && pinch) {
      var a = Array.from(ptrs.values());
      var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), cx = (a[0].x + a[1].x) / 2, cy = (a[0].y + a[1].y) / 2;
      tgt.x -= (cx - pinch.cx) / tgt.s * FEEL.drag; tgt.y -= (cy - pinch.cy) / tgt.s * FEEL.drag;
      zoomAt(cx, cy, d / pinch.d);
      pinch.d = d; pinch.cx = cx; pinch.cy = cy;
      return;
    }
    if (ptrs.size !== 1) return;
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 5) {
      moved = true; try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      stage.classList.add('dragging'); leaveLanding();
    }
    if (moved) {
      tgt.x -= dx / tgt.s * FEEL.drag; tgt.y -= dy / tgt.s * FEEL.drag;
      var dt = Math.max(1, e.timeStamp - lastT); lastT = e.timeStamp;
      vel.x = clamp(vel.x * .6 + (dx * FEEL.drag / dt) * .4, -FEEL.maxSpeed, FEEL.maxSpeed); vel.y = clamp(vel.y * .6 + (dy * FEEL.drag / dt) * .4, -FEEL.maxSpeed, FEEL.maxSpeed);
      kick();
    }
  });
  function end(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0) {
      stage.classList.remove('dragging');
      suppressClick = moved;
      if (moved && e.type === 'pointerup' && e.timeStamp - lastT < 90) { vel.x *= FEEL.flick; vel.y *= FEEL.flick; } else { vel.x = vel.y = 0; }
      scheduleSettle(); kick();
    }
  }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  stage.addEventListener('click', function (e) {
    if (!active || suppressClick) { suppressClick = false; return; }
    var b = e.target.closest('.proj');
    if (b) onOpen(b.dataset.slug);
  });

  // ---- wheel / trackpad: scroll pans, pinch (ctrl+wheel) zooms ----
  stage.addEventListener('wheel', function (e) {
    if (!active) return;
    e.preventDefault(); leaveLanding(); vel.x = vel.y = 0;
    if (e.ctrlKey || e.metaKey) {
      var dy = clamp(e.deltaY * (e.deltaMode === 1 ? 6 : 1), -40, 40);
      zoomAt(e.clientX, e.clientY, Math.exp(-dy * FEEL.wheelZoom));
    } else {
      var m = e.deltaMode === 1 ? 16 : 1;
      tgt.x += e.deltaX * m / tgt.s * FEEL.wheelPan; tgt.y += e.deltaY * m / tgt.s * FEEL.wheelPan; kick();
    }
  }, { passive: false });

  // ---- keyboard ----
  window.addEventListener('keydown', function (e) {
    if (!active || document.body.classList.contains('modal-open')) return;
    leaveLanding();
    var step = 240 / tgt.s, vw = stage.clientWidth / 2, vh = stage.clientHeight / 2;
    if (e.key === 'ArrowLeft') tgt.x -= step; else if (e.key === 'ArrowRight') tgt.x += step;
    else if (e.key === 'ArrowUp') tgt.y -= step; else if (e.key === 'ArrowDown') tgt.y += step;
    else if (e.key === '+' || e.key === '=') { zoomTo(vw, vh, tgt.s * 1.25, false); return; }
    else if (e.key === '-' || e.key === '_') { zoomTo(vw, vh, tgt.s / 1.25, false); return; }
    else return;
    e.preventDefault(); kick();
  });

  // landing -> void: ease in from slightly closer
  function intro() {
    grab(); cam.s = clamp(baseScale * 1.12, MIN, MAX); tgt.s = baseScale; apply(); kick();
  }

  window.addEventListener('resize', function () {
    if (mobileMQ.matches !== isM) reset(); else apply();
  });

  params(); reset();

  window.Void = {
    setActive: function (a, landing) { active = a; atLanding = !!landing; stage.classList.toggle('active', a); if (!a) grab(); },
    onOpen: function (fn) { onOpen = fn; },
    onEnter: function (fn) { onEnter = fn; },
    intro: intro,
    _layout: function (mobile, x0, y0, x1, y1) { var was = isM; isM = mobile; SL = (mobile ? OFF_M : OFF).slice(0, projects.length); IS = mobile ? .5 : 1; TW = mobile ? 700 : 3800; TH = mobile ? 4500 : 2700; var all = []; for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) all = all.concat(tileItems(x, y)); params(); return all.map(function (i) { return [i.x, i.y, i.w, i.h]; }); },
    home: function () { grab(); tgt.x = TW / 2; tgt.y = TH / 2; tgt.s = baseScale; kick(); }
  };
})();
