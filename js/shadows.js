// Tree shadows cast across the page, built from your reference photos (assets/ref/tree-*.png).
// Two canopies at different depths sway on their own rhythms, so the dapples swell, shrink
// and ripple past each other like leaves moving in a light breeze. Strength, length and
// direction follow the sun (see sky.js): crisp by day, longer and fainter near sunrise and sunset.
(function () {
  var box = document.getElementById('shadows');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  var S = window.Sky ? window.Sky.state : { sun: 1, stretch: 1.1, lean: 0 };
  function onSky(st) { S = st; box.style.setProperty('--k', st.sun.toFixed(3)); }
  window.addEventListener('sky', function (e) { onSky(e.detail); });

  // Each layer: sine components [amplitude, period in seconds, phase]. x / y are % of the layer, rot is degrees.
  var LAYERS = [
    { el: document.getElementById('sh-a'), s: 1.06,
      x: [[1.1, 9.3, 0], [1.6, 31, 1.7]], y: [[.5, 11.7, 2.1]], rot: [[.7, 13, .4], [.3, 5.9, 1.3]], br: [.1, 8.1, 0], sc: [.008, 7.7, .6] },
    { el: document.getElementById('sh-b'), s: 1.08,
      x: [[1.5, 6.9, 1.1], [1.2, 23, 3.1]], y: [[.7, 9.1, .2]], rot: [[.9, 10.5, 2.2], [.35, 4.7, .2]], br: [.14, 6.3, 2], sc: [.01, 8.9, 1.4] }
  ];

  function sum(parts, t, g) {
    var v = 0;
    for (var i = 0; i < parts.length; i++) v += parts[i][0] * Math.sin(TAU * t / parts[i][1] + parts[i][2]) * (parts[i][1] < 20 ? g : 1);
    return v;
  }

  var t0 = performance.now();
  function frame(now) {
    var t = (now - t0) / 1000;
    var g = .65 + .35 * Math.sin(TAU * t / 29) * Math.sin(TAU * t / 29);   // light gusts: the quick sway swells and eases
    for (var i = 0; i < LAYERS.length; i++) {
      var L = LAYERS[i], x = sum(L.x, t, g) + S.lean * (1 - i * .12), y = sum(L.y, t, g);
      var r = sum(L.rot, t, g) + S.lean * .3, sc = L.s + L.sc[0] * Math.sin(TAU * t / L.sc[1] + L.sc[2]);
      L.el.style.transform = 'translate(' + x.toFixed(3) + '%,' + y.toFixed(3) + '%) rotate(' + r.toFixed(3) + 'deg) scale(' + sc.toFixed(4) + ',' + (sc * S.stretch).toFixed(4) + ')';
      L.el.style.setProperty('--b', (1 + L.br[0] * Math.sin(TAU * t / L.br[1] + L.br[2])).toFixed(3));   // dapples gently brighten and deepen
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  onSky(S); frame(performance.now());
})();
