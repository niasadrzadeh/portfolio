(function () {
  var body = document.body, html = document.documentElement;
  var VIEWS = ['landing', 'void', 'list', 'about', 'contact'];
  var projects = window.PROJECTS;
  var $ = function (s) { return document.querySelector(s); };

  // ---------- views ----------
  var toggle = $('#view-toggle');
  var booted = false;
  function setView(v, fromHash, noIntro) {
    if (VIEWS.indexOf(v) < 0) v = 'landing';
    var prev = body.dataset.view;
    if (v === prev && fromHash && booted) return;
    closeProject(true);
    body.dataset.view = v;
    window.Void.setActive(v === 'void' || v === 'landing', v === 'landing');
    if (v === 'void' && prev === 'landing' && !noIntro) window.Void.intro();
    if (v === 'landing' && prev !== 'landing') window.Void.home();
    toggle.textContent = v === 'void' ? 'LIST VIEW' : 'VOID VIEW';
    toggle.setAttribute('href', v === 'void' ? '#list' : '#void');
    document.title = (v === 'landing' ? '' : v.charAt(0).toUpperCase() + v.slice(1) + ' · ') + 'Nia Sadrzadeh';
    if (!fromHash) { var h = v === 'landing' ? '' : v; if (location.hash.slice(1) !== h) history.pushState(null, '', h ? '#' + h : location.pathname + location.search); }
    $('#list-view').toggleAttribute('inert', v !== 'list');
  }
  function route() { setView(location.hash.slice(1) || 'landing', true); }
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);

  // Use our own handler for in-page links so the URL stays tidy.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href').slice(1);
    if (VIEWS.indexOf(h) >= 0 || h === '') { e.preventDefault(); setView(h || 'landing'); }
  });

  // ---------- clock: always the visitor's own local time ----------
  var timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
  function tzLabel() {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(new Date());
      return p.filter(function (x) { return x.type === 'timeZoneName'; })[0].value.toUpperCase();
    } catch (e) { return ''; }
  }
  function tick() {
    var txt = timeFmt.format(new Date()).replace(/\u202f/g, ' ');
    document.querySelectorAll('[data-time]').forEach(function (n) { n.textContent = txt; });
    var tz = tzLabel();
    document.querySelectorAll('.clock .loc').forEach(function (n) { n.textContent = tz; });
  }
  tick(); setInterval(tick, 10000);

  // ---------- list view ----------
  var list = $('#list');
  projects.forEach(function (p) {
    var li = document.createElement('li');
    li.innerHTML = '<button type="button" data-slug="' + p.slug + '"><span>' + p.title.toUpperCase() + '</span><span>' + p.year + '</span></button>';
    list.appendChild(li);
  });
  list.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) openProject(b.dataset.slug); });

  // ---------- project pop-up ----------
  var modal = $('#modal'), lastFocus = null;
  // ---------- flip-through book (the zine) ----------
  // pages: single pages in order, two per sheet (front, back). Click a page, swipe, use the arrows or arrow keys.
  var book = null;
  function buildBook(host, pages, title) {
    var sheets = Math.floor(pages.length / 2), k = 0, busy = 0, swiped = false, x0 = 0;
    var el = document.createElement('div'); el.className = 'reader';
    el.innerHTML = '<div class="book" data-pos="start"></div><div class="reader-bar"><button type="button" class="r-prev" aria-label="Previous pages">\u2190</button><span class="r-count"></span><button type="button" class="r-next" aria-label="Next pages">\u2192</button></div>';
    var bk = el.querySelector('.book'), count = el.querySelector('.r-count'), leaves = [];
    for (var i = 0; i < sheets; i++) {
      var lf = document.createElement('div'); lf.className = 'leaf';
      lf.innerHTML = '<img class="face front" draggable="false"><img class="face back" draggable="false">';
      var im = lf.querySelectorAll('img'); im[0].src = pages[2 * i]; im[1].src = pages[2 * i + 1];
      im[0].alt = title + ', page ' + (2 * i + 1); im[1].alt = title + ', page ' + (2 * i + 2);
      bk.appendChild(lf); leaves.push(lf);
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function settle() {
      leaves.forEach(function (lf, i) { lf.style.zIndex = i < k ? i + 1 : sheets - i; lf.classList.toggle('flipped', i < k); });
      bk.dataset.pos = k === 0 ? 'start' : k === sheets ? 'end' : 'mid';
      count.textContent = k === 0 ? 'COVER' : k === sheets ? 'BACK COVER' : 'PAGES ' + pad(2 * k) + '\u2013' + pad(2 * k + 1);
    }
    function go(d) {
      var n = k + d; if (n < 0 || n > sheets) return;
      var lf = leaves[d > 0 ? k : n]; k = n;
      lf.style.zIndex = sheets + 2;                        // the sheet being turned stays on top while it moves
      bk.dataset.pos = k === 0 ? 'start' : k === sheets ? 'end' : 'mid';
      lf.classList.toggle('flipped', d > 0);
      count.textContent = k === 0 ? 'COVER' : k === sheets ? 'BACK COVER' : 'PAGES ' + pad(2 * k) + '\u2013' + pad(2 * k + 1);
      clearTimeout(busy); busy = setTimeout(settle, 520);
    }
    leaves.forEach(function (lf) { lf.addEventListener('click', function () { if (swiped) { swiped = false; return; } go(lf.classList.contains('flipped') ? -1 : 1); }); });
    bk.addEventListener('pointerdown', function (e) { x0 = e.clientX; swiped = false; });
    bk.addEventListener('pointerup', function (e) { var dx = e.clientX - x0; if (Math.abs(dx) > 50) { swiped = true; go(dx < 0 ? 1 : -1); } });
    el.querySelector('.r-prev').addEventListener('click', function () { go(-1); });
    el.querySelector('.r-next').addEventListener('click', function () { go(1); });
    function size() { el.style.setProperty('--ph', Math.max(240, Math.min(window.innerHeight * .74, host.clientWidth / 1.41)).toFixed(0) + 'px'); }
    host.appendChild(el); size(); settle();
    book = { go: go, size: size };
  }
  window.addEventListener('resize', function () { if (book) book.size(); });

  // ---------- carousel: one big row of work you slide through (arrows, swipe, scroll or arrow keys) ----------
  function buildCarousel(host, srcs, title, crops) {
    var el = document.createElement('div'); el.className = 'carousel';
    el.innerHTML = '<div class="c-track"></div><div class="reader-bar"><button type="button" class="r-prev" aria-label="Previous">\u2190</button><span class="r-count"></span><button type="button" class="r-next" aria-label="Next">\u2192</button></div>';
    var track = el.querySelector('.c-track'), count = el.querySelector('.r-count'), items = [], ticking = false;
    srcs.forEach(function (src) {
      var item = document.createElement('div'), isVideo = /\.(mp4|webm|mov)$/i.test(src), m = document.createElement(isVideo ? 'video' : 'img');
      item.className = 'c-item';
      if (isVideo) { m.muted = true; m.loop = true; m.autoplay = true; m.playsInline = true; m.controls = true; } else { m.alt = title; m.draggable = false; }
      var cr = crops && Object.keys(crops).filter(function (k) { return src.indexOf(k) >= 0; })[0];
      if (cr && !isVideo) {                                    // trim [top,right,bottom,left] fractions off an image
        (function (c, img, it) {
          var kx = 1 - c[1] - c[3], ky = 1 - c[0] - c[2];
          it.style.overflow = 'hidden';
          img.style.cssText = 'height:' + (100 / ky) + '%;margin:-' + (c[0] / ky * 100) + '% 0 0 -' + (c[3] / kx * 100) + '%';
          img.onload = function () { it.style.aspectRatio = ((img.naturalWidth * kx) / (img.naturalHeight * ky)).toFixed(4); };
        })(crops[cr], m, item);
      }
      m.src = src; item.appendChild(m); track.appendChild(item); items.push(item);
    });
    function index() { var best = 0, d = 1e9; items.forEach(function (it, i) { var x = Math.abs(it.offsetLeft - track.scrollLeft); if (x < d) { d = x; best = i; } }); return best; }
    function label() { var i = index(); count.textContent = (i < 9 ? '0' : '') + (i + 1) + ' / ' + (items.length < 10 ? '0' : '') + items.length; }
    var pending = null, settle = 0;                            // quick repeated clicks keep counting from where the last one was heading
    function go(dir) {
      var t = Math.max(0, Math.min(items.length - 1, (pending === null ? index() : pending) + dir));
      pending = t; track.scrollTo({ left: items[t].offsetLeft, behavior: 'smooth' });
      clearTimeout(settle); settle = setTimeout(function () { pending = null; }, 700);
    }
    track.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; label(); }); } });
    el.querySelector('.r-prev').addEventListener('click', function () { go(-1); });
    el.querySelector('.r-next').addEventListener('click', function () { go(1); });
    host.appendChild(el); label();
    book = { go: go, size: function () {} };
  }

  function openProject(slug) {
    var p = projects.find(function (x) { return x.slug === slug; }); if (!p) return;
    lastFocus = document.activeElement;
    $('#m-title').textContent = p.title; $('#m-year').textContent = p.year;
    var d = $('#m-desc'); d.textContent = '';
    if (p.desc) { var para = document.createElement('p'); para.textContent = p.desc; d.appendChild(para); }
    if (p.points && p.points.length) {
      var ul = document.createElement('ul');
      p.points.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      d.appendChild(ul);
    }
    var g = $('#m-gallery'); g.textContent = ''; book = null;
    modal.classList.toggle('dark', p.theme === 'dark');
    var list = p.images && p.images.length ? p.images : [p.image].filter(Boolean);
    if (p.book) buildBook(g, p.book, p.title); else if (p.carousel) buildCarousel(g, list, p.title, p.crops); else list.forEach(function (src) {
      var item = document.createElement('div'), isVideo = /\.(mp4|webm|mov)$/i.test(src), el = document.createElement(isVideo ? 'video' : 'img');
      item.className = 'item';
      var fit = function (w, h) { if (w && h) item.style.setProperty('--ar', (w / h).toFixed(4)); };   // each item takes its own proportions
      var vc = isVideo && p.videoCrop;                       // crop the black margin off a recording and round its corners
      if (vc) {
        var kx = 1 - vc[0] - vc[2], ky = 1 - vc[1] - vc[3];
        item.style.cssText = 'position:relative;overflow:hidden;border-radius:16px;aspect-ratio:1.4';
        fit = function (w, h) { if (w && h) { var ar = ((w / h) * kx / ky).toFixed(4); item.style.setProperty('--ar', ar); item.style.aspectRatio = ar; } };
      }
      if (isVideo) { el.muted = true; el.loop = true; el.autoplay = true; el.playsInline = true; el.controls = true; el.onloadedmetadata = function () { fit(el.videoWidth, el.videoHeight); }; }
      else { el.alt = p.title; el.draggable = false; el.onload = function () { fit(el.naturalWidth, el.naturalHeight); }; }
      if (vc) { el.controls = false; el.style.cssText = 'position:absolute;max-width:none;width:' + (100 / kx) + '%;height:' + (100 / ky) + '%;left:-' + (vc[0] / kx * 100) + '%;top:-' + (vc[1] / ky * 100) + '%'; }
      el.src = src; item.appendChild(el); g.appendChild(item);
    });
    modal.setAttribute('aria-hidden', 'false'); body.classList.add('modal-open');
    modal.scrollTop = 0; $('#m-close').focus({ preventScroll: true });
  }
  function closeProject(quiet) {
    if (!body.classList.contains('modal-open')) return;
    modal.setAttribute('aria-hidden', 'true'); body.classList.remove('modal-open');
    if (!quiet && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  window.Void.onOpen(openProject);
  window.Void.onEnter(function () { setView('void', false, true); });
  $('#m-close').addEventListener('click', function () { closeProject(); });
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.classList.contains('m-panel')) closeProject(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeProject();
    else if (book && body.classList.contains('modal-open') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); book.go(e.key === 'ArrowRight' ? 1 : -1); }
  });

  if (location.hash) history.replaceState(null, '', location.pathname + location.search);   // always open on the home screen
  route(); booted = true;
})();
