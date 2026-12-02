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
  var ZOOM = .85;                                          // size of each piece on screen, relative to the source
  var COLS = 3, ROWS = 2;
  var TW = Math.round(SW * ZOOM), TH = Math.round(SH * ZOOM), OVX = Math.round(TW * .38), OVY = Math.round(TH * .38);
  var imgs = [], loaded = 0;

  cv.width = COLS * TW - (COLS - 1) * OVX; cv.height = ROWS * TH - (ROWS - 1) * OVY;
  function mk() { var c = document.createElement('canvas'); c.width = TW; c.height = TH; return c.getContext('2d'); }
  var A = mk(), B = mk(), E = mk();

  function lerpFrame(ctx, pos) {                           // two neighbouring frames, blended by the fractional position
    var i = Math.floor(pos), f = pos - i;
    ctx.globalAlpha = 1; ctx.drawImage(imgs[i], IN, IN, SW, SH, 0, 0, TW, TH);
    ctx.globalAlpha = f; ctx.drawImage(imgs[Math.min(N - 1, i + 1)], IN, IN, SW, SH, 0, 0, TW, TH);
    ctx.globalAlpha = 1;
  }
  function compose(ctx, tmp, pos) {
    lerpFrame(ctx, pos);
    if (pos >= L) {                                        // loop seam
      lerpFrame(tmp, pos - L); ctx.globalAlpha = (pos - L) / X; ctx.drawImage(tmp.canvas, 0, 0); ctx.globalAlpha = 1;
    }
  }
  function fade(ctx, horizontal, len, total) {             // transparent at the start edge, opaque after `len` px
    var gr = horizontal ? ctx.createLinearGradient(0, 0, total, 0) : ctx.createLinearGradient(0, 0, 0, total);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(len / total, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = gr; ctx.fillRect(0, 0, TW, TH);
    ctx.globalCompositeOperation = 'source-over';
  }
  function render(pos) {
    g.globalCompositeOperation = 'source-over';
    for (var j = 0; j < ROWS; j++) for (var i = 0; i < COLS; i++) {
      var p = X + ((pos - X + (i * 9 + j * 23) % L) % L);   // each piece shows a different moment
      compose(A, B, p);
      E.globalCompositeOperation = 'source-over'; E.clearRect(0, 0, TW, TH); E.drawImage(A.canvas, 0, 0);
      if (i > 0) fade(E, true, OVX, TW);
      if (j > 0) fade(E, false, OVY, TH);
      g.drawImage(E.canvas, i * (TW - OVX), j * (TH - OVY));
    }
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
      if (++tick % 3 === 0) render(pos);                   // ~20 fps is plenty at this softness
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  for (var i = 0; i < N; i++) (function (i) {
    var im = new Image();
    im.onload = function () { if (++loaded === N) { ready = true; render(pos); } };
    im.src = 'assets/shadow/f' + String(i).padStart(3, '0') + '.jpg';
    imgs.push(im);
  })(i);
  frame(performance.now());
})();
