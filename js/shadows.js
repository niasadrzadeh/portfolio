// Tree shadow: your reference video, turned into a looping set of shadow-only frames
// (assets/shadow/f000.jpg ...). Several different moments of the footage are laid side by side
// and blended where they meet, so the shadow can be shown zoomed out without repeating.
// Tweak: ZOOM (smaller = more zoomed out), SPEED (1 = the video's own pace), the opacity and
// blur in css/style.css.
(function () {
  var box = document.getElementById('shadows'), cv = document.getElementById('sh-a'), g = cv.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 52, FPS = 10, SPEED = .7, X = 8, L = N - X;     // the last X frames blend into the start so the loop is seamless
  var OW = 970, OH = 1080, IN = 14;                        // frame size; border pixels trimmed off
  var SW = OW - 2 * IN, SH = OH - 2 * IN;                  // usable source area
  var ZOOM = .55;                                          // size of each piece on screen, relative to the source
  var TINT = [0, 0, 0];                                      // shadow colour [r, g, b]: plain black. Try [24, 40, 120] for a deep blue
  var COLS = 3, ROWS = 2;
  var TW = Math.round(SW * ZOOM), TH = Math.round(SH * ZOOM), OVX = Math.round(TW * .38), OVY = Math.round(TH * .38);
  var imgs = [], loaded = 0;

  cv.width = COLS * TW - (COLS - 1) * OVX; cv.height = ROWS * TH - (ROWS - 1) * OVY;
  function mk() { var c = document.createElement('canvas'); c.width = TW; c.height = TH; return c.getContext('2d'); }
  var A = mk(), B = mk(), E = mk();

  // Once, at load: crop a frame, then turn dark-on-white into black-with-transparency (dark = opaque),
  // so the shadow darkens dark images too and nothing has to be filtered while animating.
  function toAlpha(im) {
    var c = mk(); c.drawImage(im, IN, IN, SW, SH, 0, 0, TW, TH);
    var d = c.getImageData(0, 0, TW, TH), p = d.data;
    for (var k = 0; k < p.length; k += 4) {
      var a = (1.3 - .43 * (p[k] + p[k + 1] + p[k + 2]) / 255) * 255;      // raise the 1.3 for heavier, softer shadow
      p[k] = TINT[0]; p[k + 1] = TINT[1]; p[k + 2] = TINT[2]; p[k + 3] = a < 0 ? 0 : a > 255 ? 255 : a;
    }
    c.putImageData(d, 0, 0); return c.canvas;
  }

  function lerpFrame(ctx, pos) {                           // two neighbouring frames, blended by the fractional position
    var i = Math.floor(pos), f = pos - i;
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, TW, TH);
    ctx.globalAlpha = 1 - f; ctx.drawImage(imgs[i], 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = f; ctx.drawImage(imgs[Math.min(N - 1, i + 1)], 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function compose(ctx, tmp, pos) {
    lerpFrame(ctx, pos);
    if (pos >= L) {                                        // loop seam
      var a = (pos - L) / X; lerpFrame(tmp, pos - L);
      ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = 'rgba(0,0,0,' + (1 - a) + ')'; ctx.fillRect(0, 0, TW, TH);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(tmp.canvas, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
  // Soften one edge of a piece: it ramps from clear to full across `len` px, and the neighbouring piece
  // ramps the opposite way over the same strip, so the two always add up to exactly one shadow.
  function ramp(ctx, horizontal, atEnd, len, total) {
    var gr = horizontal ? ctx.createLinearGradient(0, 0, total, 0) : ctx.createLinearGradient(0, 0, 0, total), t = len / total, k;
    var W = [0, .16, .5, .84, 1];                           // smoothstep-ish, so no hard line shows
    for (k = 0; k < W.length; k++) {
      var u = k / (W.length - 1) * t;
      gr.addColorStop(atEnd ? 1 - t + u : u, 'rgba(0,0,0,' + (atEnd ? W[W.length - 1 - k] : W[k]) + ')');
    }
    gr.addColorStop(atEnd ? 0 : 1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = gr; ctx.fillRect(0, 0, TW, TH);
    ctx.globalCompositeOperation = 'source-over';
  }
  // Mirror alternate pieces so the repeats don't read as copies; each piece also plays a very different moment.
  var FLIP = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, -1], [-1, 1]];
  function render(pos) {
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'lighter';
    for (var j = 0; j < ROWS; j++) for (var i = 0; i < COLS; i++) {
      var n = j * COLS + i, fl = FLIP[n % FLIP.length];
      var p = X + ((pos - X + (n * 17 + (n % 2) * 5) % L) % L);   // each piece shows a different moment
      compose(A, B, p);
      E.globalCompositeOperation = 'source-over'; E.clearRect(0, 0, TW, TH);
      E.setTransform(fl[0], 0, 0, fl[1], fl[0] < 0 ? TW : 0, fl[1] < 0 ? TH : 0); E.drawImage(A.canvas, 0, 0); E.setTransform(1, 0, 0, 1, 0, 0);
      if (i > 0) ramp(E, true, false, OVX, TW);
      if (i < COLS - 1) ramp(E, true, true, OVX, TW);
      if (j > 0) ramp(E, false, false, OVY, TH);
      if (j < ROWS - 1) ramp(E, false, true, OVY, TH);
      g.drawImage(E.canvas, i * (TW - OVX), j * (TH - OVY));
    }
    g.globalCompositeOperation = 'source-over';
  }

  var S = window.Sky ? window.Sky.state : { sun: 1 };
  function onSky(st) { box.style.setProperty('--k', st.sun.toFixed(3)); }
  window.addEventListener('sky', function (e) { onSky(e.detail); });
  onSky(S);

  var pos = X, last = performance.now(), ready = false, tick = 0;
  function frame(now) {
    if (ready) {
      var dt = Math.min(.1, (now - last) / 1000); last = now;
      pos += dt * FPS * SPEED; if (pos >= N - .001) pos = X + (pos - N);
      if (++tick % 4 === 0) render(pos);                   // ~15 fps is plenty at this softness, and keeps zoom and scroll smooth
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  for (var i = 0; i < N; i++) (function (i) {
    var im = new Image();
    im.onload = function () {
      try { imgs[i] = toAlpha(im); } catch (e) { return; }   // can't read pixels (e.g. opened from disk): leave the overlay off
      if (++loaded === N) { ready = true; render(pos); }
    };
    im.src = 'assets/shadow/f' + String(i).padStart(3, '0') + '.jpg';
    imgs.push(null);
  })(i);
  frame(performance.now());
})();
