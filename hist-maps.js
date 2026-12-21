// Maps «Де це було» and schemes «Хто з ким воював» for the history topics (history-notes.html).
// Data: hist-maps-data.js sets window.HMAPS = { "<section id>": { map: {title, pins, routes} | null, wars: [...] } }.
// Geometry: hist-maps-geo.js sets window.HMAP_GEO = { ua: [ring], land: [ring], rivers: [[name, line]] } as flat [lon,lat,…].
// Both blocks go right after «Головне за 30 секунд» of the topic's first .lt; the map is drawn when it scrolls into view.
(function () {
  var D = window.HMAPS, G = window.HMAP_GEO;
  if (!D || !G) return;
  var KIND = {
    battle: ['⚔️', 'битва'], capital: ['★', 'столиця'], city: ['●', 'місто'],
    uprising: ['🔥', 'повстання'], culture: ['⛪', 'культура'], other: ['•', 'інше']
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  Object.keys(D).forEach(function (id) {
    var sec = document.getElementById(id), d = D[id];
    if (!sec || !d) return;
    var lt = sec.querySelector('.lt'), key = lt && lt.querySelector(':scope > .lt-key');
    var at = key || (lt && lt.firstElementChild) || sec.querySelector(':scope > h2');
    var made = [];
    if (d.map && d.map.pins && d.map.pins.length) made.push(mapPart(d.map));
    if (d.wars && d.wars.length) made.push(warPart(d.wars));
    made.forEach(function (el) {
      if (at === key || at.tagName === 'H2') { at.insertAdjacentElement('afterend', el); at = el; }
      else { lt.insertBefore(el, at); }
    });
  });

  // ---------- «Хто з ким воював» ----------
  function side(s, cls) {
    s = s || {};
    var h = '<div class="wr-side ' + cls + '"><p class="wr-n">' + esc(s.n) + '</p>';
    if (s.who && s.who.length) h += '<ul class="wr-who">' + s.who.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    if (s.help && s.help.length) h += '<p class="wr-help">🤝 ' + s.help.map(esc).join('; ') + '</p>';
    return h + '</div>';
  }
  function warPart(wars) {
    var el = document.createElement('div');
    el.className = 'lt-part lt-war';
    var h = '<p class="lt-label">⚔️ Хто з ким воював</p>';
    wars.forEach(function (w) {
      var a = (w.a && w.a.n) || 'А', b = (w.b && w.b.n) || 'Б';
      h += '<div class="wr"><p class="wr-t">' + esc(w.title) + (w.years ? ' <span class="wr-y">' + esc(w.years) + '</span>' : '') + '</p>';
      h += '<div class="wr-sides">' + side(w.a, 'wr-a') + '<div class="wr-vs">проти</div>' + side(w.b, 'wr-b') + '</div>';
      if (w.battles && w.battles.length) {
        h += '<ol class="wr-bt">' + w.battles.map(function (x) {
          var win = x.w === 'a' ? '<span class="wr-win wr-a">перемога: ' + esc(a) + '</span>'
            : x.w === 'b' ? '<span class="wr-win wr-b">перемога: ' + esc(b) + '</span>'
            : '<span class="wr-win">без явного переможця</span>';
          return '<li><span class="wr-by">' + esc(x.y) + '</span> <b>' + esc(x.n) + '</b> ' + win + '</li>';
        }).join('') + '</ol>';
      }
      if (w.result) h += '<p class="wr-res">🏁 ' + esc(w.result) + '</p>';
      if (w.kid) h += '<p class="wr-kid">🙂 ' + esc(w.kid) + '</p>';
      h += '</div>';
    });
    el.innerHTML = h;
    return el;
  }

  // ---------- «Де це було» ----------
  function mapPart(m) {
    var el = document.createElement('div');
    el.className = 'lt-part lt-map';
    var pins = m.pins.slice();
    var h = '<p class="lt-label">🗺️ Карта: ' + esc(m.title || 'де це було') + '</p>';
    h += '<div class="hm-box"><div class="hm-svg" aria-label="Карта"></div><p class="hm-tip" hidden></p></div>';
    var used = {};
    pins.forEach(function (p) { used[p.k || 'other'] = 1; });
    h += '<p class="hm-leg">' + Object.keys(KIND).filter(function (k) { return used[k]; }).map(function (k) {
      return '<span class="hm-k hm-' + k + '"><i></i>' + KIND[k][1] + '</span>';
    }).join('') + (m.routes && m.routes.length ? '<span class="hm-k hm-route"><i></i>похід / шлях</span>' : '') + '</p>';
    h += '<ol class="hm-list">' + pins.map(function (p, i) {
      return '<li data-i="' + i + '"><span class="hm-no hm-' + (p.k || 'other') + '">' + (i + 1) + '</span> <b>' + esc(p.n) + '</b>' +
        (p.y ? ' <span class="hm-y">' + esc(p.y) + '</span>' : '') + (p.t ? ' — ' + esc(p.t) : '') + '</li>';
    }).join('') + '</ol>';
    el.innerHTML = h;
    var drawn = false;
    function draw() { if (!drawn) { drawn = true; drawMap(el, m); } }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); draw(); } }, { rootMargin: '400px' });
      io.observe(el);
    } else draw();
    return el;
  }

  function drawMap(el, m) {
    var pins = m.pins;
    // view: Ukraine plus every pin, not beyond the stored geometry
    var x0 = 22, y0 = 44.2, x1 = 40.3, y1 = 52.5;
    pins.forEach(function (p) {
      if (p.lon < 10 || p.lon > 50 || p.lat < 36 || p.lat > 61) return;
      x0 = Math.min(x0, p.lon - 0.8); x1 = Math.max(x1, p.lon + 0.8);
      y0 = Math.min(y0, p.lat - 0.6); y1 = Math.max(y1, p.lat + 0.6);
    });
    var k = Math.cos((y0 + y1) / 2 * Math.PI / 180), W = 1000;
    var sc = W / ((x1 - x0) * k), H = Math.round((y1 - y0) * sc);
    function X(lon) { return ((lon - x0) * k * sc).toFixed(1); }
    function Y(lat) { return ((y1 - lat) * sc).toFixed(1); }
    function path(f, close) {
      var s = '';
      for (var i = 0; i < f.length; i += 2) s += (i ? 'L' : 'M') + X(f[i]) + ' ' + Y(f[i + 1]);
      return s + (close ? 'Z' : '');
    }
    var R = W / 34;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="hm" role="img"><defs><marker id="hmA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="hm-arrow"/></marker></defs>';
    svg += '<rect width="' + W + '" height="' + H + '" class="hm-sea"/>';
    svg += '<path class="hm-land" d="' + G.land.map(function (r) { return path(r, true); }).join('') + '"/>';
    svg += '<path class="hm-ua" d="' + G.ua.map(function (r) { return path(r, true); }).join('') + '"/>';
    svg += '<path class="hm-riv" d="' + G.rivers.map(function (r) { return path(r[1]); }).join('') + '"/>';
    // spread pins that sit on the same spot
    var pos = pins.map(function (p) { return [+X(p.lon), +Y(p.lat)]; });
    var off = pos.map(function () { return [0, 0]; });
    var groups = [];
    pos.forEach(function (q, i) {
      for (var g = 0; g < groups.length; g++) {
        var o = pos[groups[g][0]];
        if (Math.abs(o[0] - q[0]) < R * 1.6 && Math.abs(o[1] - q[1]) < R * 1.6) { groups[g].push(i); return; }
      }
      groups.push([i]);
    });
    groups.forEach(function (g) {
      if (g.length < 2) return;
      var rr = R * (g.length > 4 ? 1.7 : 1.15);
      g.forEach(function (i, j) { var a = j / g.length * 2 * Math.PI - Math.PI / 2; off[i] = [Math.cos(a) * rr, Math.sin(a) * rr]; });
    });
    function P(i) { return [pos[i][0] + off[i][0], pos[i][1] + off[i][1]]; }
    var byName = {};
    pins.forEach(function (p, i) { byName[p.n] = i; });
    (m.routes || []).forEach(function (r) {
      var pts = (r.pts || []).map(function (n) { return byName[n]; }).filter(function (i) { return i != null; });
      if (pts.length < 2) return;
      var s = '';
      for (var j = 1; j < pts.length; j++) {
        var a = pos[pts[j - 1]], b = pos[pts[j]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        var ax = a[0] + dx / L * R, ay = a[1] + dy / L * R, bx = b[0] - dx / L * R * 1.2, by = b[1] - dy / L * R * 1.2;
        var cx = (ax + bx) / 2 - dy / L * L * 0.12, cy = (ay + by) / 2 + dx / L * L * 0.12;
        s += 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1);
      }
      svg += '<path class="hm-rt" d="' + s + '" marker-end="url(#hmA)"><title>' + esc(r.n) + '</title></path>';
    });
    groups.forEach(function (g) {
      if (g.length < 2) return;
      svg += '<circle class="hm-grp" cx="' + pos[g[0]][0] + '" cy="' + pos[g[0]][1] + '" r="' + (R * 0.35) + '"/>';
    });
    pins.forEach(function (p, i) {
      var q = P(i);
      svg += '<g class="hm-pin hm-' + (p.k || 'other') + '" data-i="' + i + '" tabindex="0" role="button"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + R + '"/>' +
        '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + R * 0.38).toFixed(1) + '" font-size="' + (R * 1.05).toFixed(1) + '">' + (i + 1) + '</text></g>';
    });
    svg += '</svg>';
    var box = el.querySelector('.hm-svg');
    box.innerHTML = svg;
    var tip = el.querySelector('.hm-tip');
    function pick(i) {
      [].forEach.call(el.querySelectorAll('.hm-on'), function (x) { x.classList.remove('hm-on'); });
      var p = pins[i];
      if (!p) { tip.hidden = true; return; }
      el.querySelector('.hm-pin[data-i="' + i + '"]').classList.add('hm-on');
      el.querySelector('.hm-list li[data-i="' + i + '"]').classList.add('hm-on');
      tip.innerHTML = '<b>' + (i + 1) + '. ' + esc(p.n) + '</b>' + (p.y ? ' · ' + esc(p.y) : '') + (p.t ? '<br>' + esc(p.t) : '');
      tip.hidden = false;
    }
    el.addEventListener('click', function (e) {
      var t = e.target.closest('.hm-pin, .hm-list li');
      if (t && !e.target.closest('.gw')) pick(+t.getAttribute('data-i'));
    });
    el.addEventListener('keydown', function (e) {
      var t = e.target.closest && e.target.closest('.hm-pin');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(+t.getAttribute('data-i')); }
    });
  }
})();
