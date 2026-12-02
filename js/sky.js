// The sky: works out where the sun is for the viewer. The page itself stays a clean black and
// off-white; the sun only shapes the tree shadows (strength, length, direction).
//
// - Location comes from the browser's timezone (no permission prompt). If the visitor has
//   already allowed location for this site it uses that instead.
//
// Preview any moment with ?hour=18.5 (local time) or ?sun=-4&side=pm (sun elevation in degrees).
(function () {
  var root = document.documentElement;

  // Rough city for common timezones: [latitude, longitude]
  var TZ = {
    'America/New_York': [40.7, -74.0], 'America/Detroit': [42.3, -83.0], 'America/Toronto': [43.7, -79.4],
    'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105.0], 'America/Phoenix': [33.4, -112.1],
    'America/Los_Angeles': [34.05, -118.2], 'America/Vancouver': [49.3, -123.1], 'America/Anchorage': [61.2, -149.9],
    'Pacific/Honolulu': [21.3, -157.9], 'America/Halifax': [44.6, -63.6], 'America/Mexico_City': [19.4, -99.1],
    'America/Bogota': [4.7, -74.1], 'America/Lima': [-12.0, -77.0], 'America/Santiago': [-33.4, -70.7],
    'America/Sao_Paulo': [-23.5, -46.6], 'America/Argentina/Buenos_Aires': [-34.6, -58.4], 'America/Caracas': [10.5, -66.9],
    'Europe/London': [51.5, -0.1], 'Europe/Dublin': [53.3, -6.3], 'Europe/Lisbon': [38.7, -9.1], 'Europe/Madrid': [40.4, -3.7],
    'Europe/Paris': [48.9, 2.35], 'Europe/Brussels': [50.85, 4.35], 'Europe/Amsterdam': [52.4, 4.9], 'Europe/Berlin': [52.5, 13.4],
    'Europe/Zurich': [47.4, 8.5], 'Europe/Rome': [41.9, 12.5], 'Europe/Vienna': [48.2, 16.4], 'Europe/Prague': [50.1, 14.4],
    'Europe/Warsaw': [52.2, 21.0], 'Europe/Stockholm': [59.3, 18.1], 'Europe/Oslo': [59.9, 10.75], 'Europe/Copenhagen': [55.7, 12.6],
    'Europe/Helsinki': [60.2, 24.9], 'Europe/Athens': [38.0, 23.7], 'Europe/Istanbul': [41.0, 29.0], 'Europe/Kiev': [50.45, 30.5],
    'Europe/Kyiv': [50.45, 30.5], 'Europe/Moscow': [55.75, 37.6], 'Africa/Cairo': [30.0, 31.2], 'Africa/Lagos': [6.5, 3.4],
    'Africa/Nairobi': [-1.3, 36.8], 'Africa/Johannesburg': [-26.2, 28.0], 'Africa/Casablanca': [33.6, -7.6],
    'Asia/Jerusalem': [31.8, 35.2], 'Asia/Dubai': [25.2, 55.3], 'Asia/Tehran': [35.7, 51.4], 'Asia/Karachi': [24.9, 67.0],
    'Asia/Kolkata': [22.6, 88.4], 'Asia/Calcutta': [22.6, 88.4], 'Asia/Dhaka': [23.8, 90.4], 'Asia/Bangkok': [13.75, 100.5],
    'Asia/Singapore': [1.35, 103.8], 'Asia/Kuala_Lumpur': [3.1, 101.7], 'Asia/Jakarta': [-6.2, 106.8], 'Asia/Manila': [14.6, 121.0],
    'Asia/Hong_Kong': [22.3, 114.2], 'Asia/Shanghai': [31.2, 121.5], 'Asia/Taipei': [25.0, 121.5], 'Asia/Seoul': [37.6, 127.0],
    'Asia/Tokyo': [35.7, 139.7], 'Australia/Perth': [-31.95, 115.9], 'Australia/Brisbane': [-27.5, 153.0],
    'Australia/Sydney': [-33.9, 151.2], 'Australia/Melbourne': [-37.8, 145.0], 'Pacific/Auckland': [-36.85, 174.8],
    'US/Eastern': [40.7, -74.0], 'US/Central': [41.9, -87.6], 'US/Mountain': [39.7, -105.0], 'US/Pacific': [34.05, -118.2]
  };

  // Hold the sky at one moment for every visitor and time of day. Set to null to follow the real sun again.
  var LOCK = { elev: 0, morning: false };   // sun on the horizon, evening

  var loc = guessLoc();
  function guessLoc() {
    var z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    if (TZ[z]) return { lat: TZ[z][0], lon: TZ[z][1] };
    return { lat: 38, lon: -new Date().getTimezoneOffset() / 60 * 15 }; // longitude from the clock's UTC offset
  }
  try { // precise location only if the visitor has already allowed it; never prompts
    if (navigator.permissions && navigator.geolocation) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (r) {
        if (r.state === 'granted') navigator.geolocation.getCurrentPosition(function (p) {
          loc = { lat: p.coords.latitude, lon: p.coords.longitude }; update();
        });
      });
    }
  } catch (e) {}

  // ---- sun position (NOAA solar calculations) ----
  var rad = Math.PI / 180;
  function sunPos(date, lat, lon) {
    var jd = date.getTime() / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
    var L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
    var om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * rad);
    var eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * rad);
    var decl = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad));
    var y = Math.pow(Math.tan(eps * rad / 2), 2);
    var eq = 4 * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) -
      0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad)) / rad;
    var utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
    var tst = ((utcMin + eq + 4 * lon) % 1440 + 1440) % 1440, ha = tst / 4 - 180;
    var elev = Math.asin(Math.sin(lat * rad) * Math.sin(decl) + Math.cos(lat * rad) * Math.cos(decl) * Math.cos(ha * rad)) / rad;
    return { elev: elev, morning: ha < 0 };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }

  function now() {
    var d = new Date(), q = /[?&]hour=([\d.]+)/.exec(location.search);
    if (q) { var h = parseFloat(q[1]); d.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); }
    return d;
  }

  function compute() {
    var sp = sunPos(now(), loc.lat, loc.lon), elev = sp.elev, morning = sp.morning;
    if (LOCK) { elev = LOCK.elev; morning = LOCK.morning; }   // fixed look for now; the ?sun= preview below still overrides it (?hour= does not while locked)
    var q = /[?&]sun=(-?[\d.]+)/.exec(location.search);
    if (q) { elev = parseFloat(q[1]); morning = /side=am/.test(location.search); }
    return {
      elev: elev, morning: morning,
      sun: .3 + .7 * smooth((elev + 3) / 15),               // shadow strength: full by day, soft and faint at dusk and night
      stretch: 1 + clamp((12 - elev) / 12, 0, 1) * .38,     // long shadows when the sun is low
      lean: clamp((morning ? -1 : 1) * (1 - clamp(elev / 60, 0, 1)) * 9, -9, 9) // shadows slide with the sun
    };
  }

  var Sky = window.Sky = { state: compute() };
  function update() {
    Sky.state = compute();
    window.dispatchEvent(new CustomEvent('sky', { detail: Sky.state }));
  }
  setInterval(update, 20000);
})();
