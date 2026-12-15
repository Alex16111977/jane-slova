// Trainers of the Ukrainian cheat sheet: stress (official NMT list), set phrases and paronyms.
// Data comes from ukr-trainers-data.js (window.UKR_TRAIN = {stress, phr, par}).
// Words answered wrong are kept in localStorage and come back more often until answered right.
(function () {
  var D = window.UKR_TRAIN;
  if (!D) return;
  var VOW = 'АЕЄИІЇОУЮЯ';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // overlay
  var ov = document.createElement('div');
  ov.className = 'quiz tr-ov';
  ov.innerHTML = '<div class="zq-box tr-box"><div class="zq-head"><span class="tr-title"></span><span class="tr-score"></span>' +
    '<button class="zq-x tr-x" aria-label="Закрити">✕</button></div><div class="tr-modes"></div><div class="tr-body"></div></div>';
  document.body.appendChild(ov);
  var elT = ov.querySelector('.tr-title'), elS = ov.querySelector('.tr-score'), elM = ov.querySelector('.tr-modes'), body = ov.querySelector('.tr-body');
  ov.querySelector('.tr-x').addEventListener('click', function () { ov.classList.remove('on'); document.body.style.overflow = ''; });

  var T = null; // current trainer
  function open(tr) {
    T = tr; T.right = 0; T.total = 0; T.mode = 'all'; T.last = null;
    elT.textContent = tr.title;
    ov.classList.add('on'); document.body.style.overflow = 'hidden';
    drawModes(); next();
  }
  function drawModes() {
    var miss = load(T.key).filter(function (k) { return T.byKey[k]; });
    elM.innerHTML = '<button class="tr-mode' + (T.mode === 'all' ? ' on' : '') + '" data-m="all">Усі (' + T.items.length + ')</button>' +
      '<button class="tr-mode' + (T.mode === 'miss' ? ' on' : '') + '" data-m="miss">❗ Мої помилки (' + miss.length + ')</button>' +
      (T.list ? '<button class="tr-mode' + (T.mode === 'list' ? ' on' : '') + '" data-m="list">📚 Переглянути</button>' : '');
    elS.textContent = T.total ? T.right + ' / ' + T.total : '';
  }
  elM.addEventListener('click', function (e) {
    var b = e.target.closest('.tr-mode'); if (!b) return;
    T.mode = b.getAttribute('data-m'); drawModes();
    if (T.mode === 'list') { body.innerHTML = T.list(); body.scrollTop = 0; } else next();
  });
  // wrong answers come back: a missed item is 6× as likely as the others
  function pick() {
    var miss = load(T.key).filter(function (k) { return T.byKey[k]; });
    var pool = T.mode === 'miss' ? miss.map(function (k) { return T.byKey[k]; }) : T.items;
    if (!pool.length) return null;
    var w = pool.map(function (it) { return T.mode === 'all' && miss.indexOf(it.key) > -1 ? 6 : 1; });
    var it, tries = 0;
    do {
      var sum = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum, i = 0;
      while (r >= w[i]) { r -= w[i]; i++; }
      it = pool[i];
    } while (pool.length > 1 && it === T.last && ++tries < 10);
    T.last = it; return it;
  }
  function next() {
    var it = pick();
    if (!it) { body.innerHTML = '<p class="tr-empty">🎉 Помилок немає! Повертайся до всіх.</p>'; return; }
    T.answered = false; T.cur = it;
    body.innerHTML = T.draw(it); body.scrollTop = 0;
    if (window.Gloss && T.gloss) Gloss.applyPage(body, 1);
  }
  function mark(ok) {
    T.answered = true; T.total++; if (ok) T.right++;
    var miss = load(T.key), k = T.cur.key, i = miss.indexOf(k);
    if (ok && i > -1) miss.splice(i, 1);
    if (!ok && i < 0) miss.push(k);
    save(T.key, miss); drawModes();
    body.insertAdjacentHTML('beforeend', '<button class="cs-btn tr-next">Далі →</button>');
  }
  body.addEventListener('click', function (e) {
    if (e.target.closest('.tr-next')) return next();
    if (T && !T.answered && T.answer) T.answer(e);
  });

  // 1. stress
  var stress = D.stress.map(function (d) { return { key: d[0], w: d[0], note: d[1] }; });
  var ST = {
    title: '🎯 Наголоси', key: 'ukr-stress-misses', items: stress, byKey: {},
    draw: function (it) {
      var h = '';
      for (var i = 0; i < it.w.length; i++) {
        var ch = it.w[i];
        h += VOW.indexOf(ch.toUpperCase()) > -1 ? '<button class="st-v tr-v" data-i="' + i + '">' + esc(ch.toLowerCase()) + '</button>' : esc(ch.toLowerCase());
      }
      return '<p class="tr-ask">Натисни на наголошений голосний</p><div class="st-word tr-word">' + h + '</div>' +
        (it.note ? '<p class="tr-hint">(' + esc(it.note) + ')</p>' : '');
    },
    answer: function (e) {
      var b = e.target.closest('.tr-v'); if (!b) return;
      var w = T.cur.w, ok = VOW.indexOf(w[+b.getAttribute('data-i')]) > -1;
      [].forEach.call(body.querySelectorAll('.tr-v'), function (v) { if (VOW.indexOf(w[+v.getAttribute('data-i')]) > -1) v.classList.add('ok'); });
      if (!ok) b.classList.add('bad');
      body.insertAdjacentHTML('beforeend', '<p class="tr-fb ' + (ok ? 'good' : 'bad') + '">' + (ok ? '✓ Правильно!' : '✗ Ні — правильний наголос позначено зеленим.') + '</p>');
      mark(ok);
    },
    list: function () {
      return '<p class="tr-ask">Усі ' + stress.length + ' слів з офіційного переліку НМТ. Наголошений голосний — великою літерою.</p><div class="tr-list st-list">' +
        stress.map(function (it) {
          return '<span>' + esc(it.w).replace(/[АЕЄИІЇОУЮЯ]/g, function (c) { return '<b>' + c.toLowerCase() + '́</b>'; }) + (it.note ? ' <i>(' + esc(it.note) + ')</i>' : '') + '</span>';
        }).join('') + '</div>';
    }
  };

  // 2. set phrases: pick the meaning
  var phr = (D.phr || []).map(function (d, i) { d.key = d.p; return d; });
  var PH = {
    title: '🧩 Фразеологізми', key: 'ukr-phr-misses', items: phr, byKey: {}, gloss: 1,
    draw: function (it) {
      var others = shuffle(phr.filter(function (x) { return x !== it && x.m !== it.m; })).slice(0, 3);
      var opts = shuffle([it].concat(others));
      return '<div class="tr-pic">' + esc(it.pic) + '</div><p class="tr-phrase">«' + esc(it.p) + '»</p><p class="tr-ask">Що це означає?</p>' +
        opts.map(function (o) { return '<button class="zq-opt tr-opt" data-ok="' + (o === it ? 1 : 0) + '">' + esc(o.m) + '</button>'; }).join('');
    },
    answer: function (e) {
      var b = e.target.closest('.tr-opt'); if (!b) return;
      var ok = b.getAttribute('data-ok') === '1', it = T.cur;
      [].forEach.call(body.querySelectorAll('.tr-opt'), function (o) { o.disabled = true; if (o.getAttribute('data-ok') === '1') o.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      body.insertAdjacentHTML('beforeend', '<p class="tr-fb ' + (ok ? 'good' : 'bad') + '">' + (ok ? '✓ Правильно!' : '✗ Ні.') + '</p>' + phrCard(it, 1));
      mark(ok);
    },
    list: function () {
      return '<p class="tr-ask">' + phr.length + ' фразеологізмів з конспекту.</p><div class="tr-list">' + phr.map(function (it) { return phrCard(it); }).join('') + '</div>';
    }
  };
  function phrCard(it, open) {
    return '<div class="tr-card">' + (open ? '' : '<p class="tr-cpic">' + esc(it.pic) + ' <b>' + esc(it.p) + '</b></p>') +
      '<p><b>Значення:</b> ' + esc(it.m) + '</p>' + (it.kid ? '<p class="tr-kid">🙂 ' + esc(it.kid) + '</p>' : '') +
      (it.ex ? '<p class="tr-ex"><b>Приклад:</b> ' + esc(it.ex) + '</p>' : '') +
      (it.syn ? '<p class="tr-ex">= ' + esc(it.syn) + '</p>' : '') + (it.ant ? '<p class="tr-ex">≠ ' + esc(it.ant) + '</p>' : '') + '</div>';
  }

  // 3. paronyms: fill the gap
  var par = [];
  (D.par || []).forEach(function (g, gi) {
    (g.q || []).forEach(function (q, qi) { par.push({ key: g.w.map(function (x) { return x.w; }).join('/') + '#' + qi, g: g, q: q }); });
  });
  var PA = {
    title: '🔀 Пароніми', key: 'ukr-par-misses', items: par, byKey: {},
    draw: function (it) {
      var words = it.g.w.map(function (x) { return x.w; });
      // the answer may be an inflected form; offer the same form for every word only when it is the base form
      return '<p class="tr-ask">Яке слово пасує?</p><p class="tr-sent">' + esc(it.q.s).replace('___', '<span class="tr-gap">___</span>') + '</p>' +
        shuffle(it.g.w.slice()).map(function (x) {
          return '<button class="zq-opt tr-opt" data-w="' + esc(x.w) + '">' + esc(x.pic || '') + ' ' + esc(x.w) + '</button>';
        }).join('');
    },
    answer: function (e) {
      var b = e.target.closest('.tr-opt'); if (!b) return;
      var it = T.cur, a = it.q.a.toLowerCase(), right = rightWord(it);
      var ok = b.getAttribute('data-w') === right;
      [].forEach.call(body.querySelectorAll('.tr-opt'), function (o) { o.disabled = true; if (o.getAttribute('data-w') === right) o.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      var gap = body.querySelector('.tr-gap'); if (gap) { gap.textContent = it.q.a; gap.classList.add('filled'); }
      body.insertAdjacentHTML('beforeend', '<p class="tr-fb ' + (ok ? 'good' : 'bad') + '">' + (ok ? '✓ Правильно!' : '✗ Ні — тут «' + esc(it.q.a) + '».') + '</p>' + parCard(it.g));
      mark(ok);
    },
    list: function () {
      return '<p class="tr-ask">' + (D.par || []).length + ' груп паронімів.</p><div class="tr-list">' + (D.par || []).map(parCard).join('') + '</div>';
    }
  };
  // which word of the group the gap answer comes from: the one sharing the longest beginning with it
  function rightWord(it) {
    if (it.q.w) return it.q.w;
    var a = it.q.a.toLowerCase(), best = null, bl = -1;
    it.g.w.forEach(function (x) {
      var w = x.w.toLowerCase(), n = 0;
      while (n < w.length && n < a.length && w[n] === a[n]) n++;
      if (n > bl) { bl = n; best = x.w; }
    });
    return best;
  }
  function parCard(g) {
    return '<div class="tr-card">' + g.w.map(function (x) {
      return '<p class="tr-cpic">' + esc(x.pic || '') + ' <b>' + esc(x.w) + '</b> — ' + esc(x.m) + '</p>' + (x.ex ? '<p class="tr-ex">' + esc(x.ex) + '</p>' : '');
    }).join('') + (g.tip ? '<p class="tr-kid">💡 ' + esc(g.tip) + '</p>' : '') + '</div>';
  }

  [ST, PH, PA].forEach(function (t) { t.items.forEach(function (it) { t.byKey[it.key] = it; }); });
  var bar = document.getElementById('trainBar');
  if (!bar) return;
  var btns = [[ST, 'trStress'], [PH, 'trPhr'], [PA, 'trPar']];
  btns.forEach(function (b) {
    var el = document.getElementById(b[1]);
    if (!el) return;
    if (!b[0].items.length) { el.style.display = 'none'; return; }
    el.addEventListener('click', function () { open(b[0]); });
  });
})();
