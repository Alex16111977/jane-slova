// Glossary: hard words are underlined with dots; a tap opens a card with a simple meaning, an example
// and a hint how to remember. Words you open go to «Мої слова» (localStorage) for the word trainer.
// Pages opt in with <body data-gloss="history|lang"> (terms) and data-words="ukr" (rare words of tasks);
// data-words-skip lists blocks where a rare-word hint would give a task's answer away.
// Data: gloss-history.js / gloss-lang.js set window.GLOSS_DATA[scope] = [[regex, word, meaning, example, memo], ...].
(function () {
  var V = '13', FILES = { history: 'gloss-history.js?v=' + V, lang: 'gloss-lang.js?v=' + V, ukr: 'gloss-lang.js?v=' + V };
  var MY = 'glossMyWords';
  var B = '(?<![\\p{L}\\p{N}’\'ʼ])', E = '(?![\\p{L}\\p{N}’\'ʼ])';
  var SKIP = /^(H1|H2|H3|H4|SCRIPT|STYLE|BUTTON|A|NAV|TITLE|TEXTAREA|INPUT|SELECT|SUMMARY|IMG)$/;
  var UNIT = '.zno-task, .lt-part, .lt-card, .cs-key, .cs-mnemo, .cs-sub, tr, .zq-box, .quiz-card';
  var compiled = {};

  function data() { return window.GLOSS_DATA || {}; }
  function my() { try { return JSON.parse(localStorage.getItem(MY) || '{}'); } catch (e) { return {}; } }
  function saveMy(m) { try { localStorage.setItem(MY, JSON.stringify(m)); } catch (e) {} }

  function compile(scope) {
    if (compiled[scope]) return compiled[scope];
    var terms = data()[scope];
    if (!terms) return null;
    // longer patterns first so a phrase wins over its single word
    var order = terms.map(function (t, i) { return i; }).sort(function (a, b) { return terms[b][0].length - terms[a][0].length; });
    var c = {
      res: order.map(function (i) { return new RegExp('^(?:' + terms[i][0] + ')$', 'iu'); }),
      order: order,
      all: new RegExp(B + '(?:' + order.map(function (i) { return terms[i][0]; }).join('|') + ')' + E, 'giu')
    };
    compiled[scope] = c;
    return c;
  }

  // underline the first occurrence of every term inside each unit (task card, learning block, table row)
  function apply(root, scope, skipSel) {
    var c = compile(scope);
    if (!c || !root) return;
    var usedBy = new WeakMap();
    function usedFor(node) {
      var u = (node.parentNode.closest && node.parentNode.closest(UNIT)) || root;
      if (!usedBy.has(u)) usedBy.set(u, {});
      return usedBy.get(u);
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        for (var p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) {
          if ((SKIP.test(p.nodeName) && !(p.classList && p.classList.contains('zq-opt'))) || (p.classList && (p.classList.contains('gw') || p.classList.contains('gloss-sheet') ||
              p.classList.contains('zno-ans') || p.classList.contains('lt-label')))) return NodeFilter.FILTER_REJECT;
          if (skipSel && p.matches && p.matches(skipSel)) return NodeFilter.FILTER_REJECT;
        }
        return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue, m, cuts = [], used = usedFor(node);
      c.all.lastIndex = 0;
      while ((m = c.all.exec(text))) {
        var k;
        for (k = 0; k < c.res.length; k++) if (c.res[k].test(m[0])) break;
        if (k === c.res.length) continue;
        var idx = c.order[k];
        if (used[idx]) continue;
        var flag = data()[scope][idx][5];
        if (flag === 1 && m[0].slice(0, 2) !== m[0].slice(0, 2).toUpperCase()) continue;   // abbreviations only in capitals
        if (flag === 2 && m[0].charAt(0) === m[0].charAt(0).toLowerCase()) continue;       // names only with a capital letter
        used[idx] = 1;
        cuts.push([m.index, m[0].length, idx]);
      }
      for (var j = cuts.length - 1; j >= 0; j--) {
        var word = node.splitText(cuts[j][0]);
        word.splitText(cuts[j][1]);
        var span = document.createElement('span');
        span.className = 'gw';
        span.setAttribute('data-gs', scope);
        span.setAttribute('data-gi', cuts[j][2]);
        span.setAttribute('role', 'button');
        span.setAttribute('tabindex', '0');
        word.parentNode.insertBefore(span, word);
        span.appendChild(word);
      }
    });
  }

  // bottom sheet with the meaning
  var sheet, shown, lastEl, peopleLoaded = {};
  function esc(s) { return String(s || '').replace(/[&<>]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]; }); }
  // text right before and after a tapped word, to tell apart people with the same surname
  function around(el) {
    var out = ['', '', '', ''];
    if (!el || !el.parentNode) return out;
    var blk = el.closest('p, li, td, th, .zno-q, .zno-opt, .lt-card, div') || el.parentNode;
    try {
      var r = document.createRange();
      r.setStart(blk, 0); r.setEnd(el, 0); out[0] = r.toString().slice(-100);
      r.setStart(el, el.childNodes.length); r.setEnd(blk, blk.childNodes.length); out[1] = r.toString().slice(0, 80); out[2] = blk.textContent; r.setStart(blk, 0); r.setEnd(el, 0); out[3] = r.toString();
    } catch (e) {}
    return out;
  }
  function figure(x) {
    return '<figure><img loading="lazy" alt="' + esc(x[0]) + '" src="' + esc(x[1]) + '"><figcaption>' + esc(x[0]) + '</figcaption></figure>';
  }
  function open(scope, i, el) {
    var t = (data()[scope] || [])[i];
    if (!t) return;
    var key = scope + ':' + t[1], m = my();
    if (!m[key]) { m[key] = Date.now(); saveMy(m); }
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'gloss-sheet';
      document.body.appendChild(sheet);
      sheet.addEventListener('click', function (e) {
        if (e.target === sheet || e.target.closest('.gs-close')) close();
        var k = e.target.closest('.gs-know');
        if (k) { var mm = my(); delete mm[k.getAttribute('data-k')]; saveMy(mm); close(); }
      });
    }
    var pe = (window.GLOSS_PEOPLE || {})[key], ph = '', mean = t[2];
    if (el) lastEl = el; else el = lastEl;
    if (pe && pe.x) {
      // several different people share this word: pick the one the text means, else show each apart
      var ar = around(el);
      function hits(b4, af) {
        return pe.x.filter(function (x) {
          try { return (x.cb && new RegExp(x.cb, 'iu').test(b4)) || (x.ca && new RegExp(x.ca, 'iu').test(af)); } catch (e) { return false; }
        });
      }
      // a name or initial right next to the word decides first; the wider text only if that is not enough
      var hit = hits(ar[0].slice(-25), ar[1].slice(0, 20));
      if (hit.length !== 1) hit = hits(ar[0], ar[1]);
      if (hit.length !== 1 && ar[2]) {
        // the full name said earlier in the same paragraph: «Михайло Левицький … Левицький»
        // the nearest full name before the tap wins; if none before, the one after
        var sur = t[1].slice(0, 5).toLowerCase(), b4 = ar[3].toLowerCase(), txt = ar[2].toLowerCase(), best = null, bi = -1, after = [];
        pe.x.forEach(function (x) {
          var first = x.n.split(' ')[0].toLowerCase().slice(0, 4);
          if (first.length < 3 || sur === first) return;
          var re = new RegExp(first + '\\S*\\s+' + sur, 'g'), m2, last = -1;
          while ((m2 = re.exec(b4))) last = m2.index;
          if (last > bi) { bi = last; best = x; }
          else if (last < 0 && new RegExp(first + '\\S*\\s+' + sur).test(txt)) after.push(x);
        });
        if (best) hit = [best]; else if (after.length === 1) hit = after;
      }
      var one = hit.length === 1 ? hit[0] : pe.x.length === 1 ? pe.x[0] : null;
      if (one) {
        if (one.img) ph += '<div class="gs-people">' + figure([one.n, one.img]) + '</div>';
        if (one.kid) ph += '<p class="gs-kid"><b>🙂 Хто це, коротко:</b> ' + esc(one.kid) + '</p>';
        mean = one.m || mean;
      } else {
        ph += '<p class="gs-many">Під цим ім’ям у конспекті трапляються різні люди — дивись, хто з них підходить:</p>' + pe.x.map(function (x) {
          return '<div class="gs-person">' + (x.img ? '<div class="gs-people">' + figure([x.n, x.img]) + '</div>' : '<p class="gs-pname">' + esc(x.n) + '</p>') +
            (x.kid ? '<p class="gs-kid"><b>🙂 ' + esc(x.n) + ':</b> ' + esc(x.kid) + '</p>' : '') + (x.m ? '<p class="gs-mean">' + esc(x.m) + '</p>' : '') + '</div>';
        }).join('');
        mean = '';
      }
    } else if (pe) {
      var pics = pe.p.filter(function (x) { return x[1]; });
      if (pics.length) ph += '<div class="gs-people">' + pics.map(figure).join('') + '</div>';
      if (pe.f) ph += '<p class="gs-full">' + esc(t[1]) + ' = ' + esc(pe.f) + '</p>';
      if (pe.k) ph += '<p class="gs-kid"><b>🙂 ' + (pe.w === 2 ? 'Що сталося' : pe.w ? 'Що це' : 'Хто це') + ', коротко:</b> ' + esc(pe.k) + '</p>';
    }
    shown = key;
    sheet.innerHTML = '<div class="gs-card"><button class="gs-close" aria-label="Закрити">✕</button>' +
      '<p class="gs-word">' + esc(t[1]) + '</p>' + ph + (mean ? '<p class="gs-mean">' + esc(mean) + '</p>' : '') +
      (t[3] ? '<p class="gs-ex"><b>Приклад:</b> ' + esc(t[3]) + '</p>' : '') +
      (t[4] ? '<p class="gs-memo"><b>💡 Як запам’ятати:</b> ' + esc(t[4]) + '</p>' : '') +
      '<p class="gs-note">Слово додано в «📖 Мої слова» — повториш його в шпаргалці.</p>' +
      '<button class="gs-know" data-k="' + key + '">✓ Я це вже знаю</button></div>';
    var wp = pe && (pe.x || []).concat(pe.p || []).map(function (x) { return x.wiki ? [x.n, x.img, x.wiki] : x; }).filter(function (x) { return x[2]; })[0];
    if (wp) sheet.querySelector('.gs-card').insertAdjacentHTML('beforeend', '<p class="gs-src">Фото: <a href="https://uk.wikipedia.org/wiki/' + encodeURIComponent(wp[2]) + '" target="_blank" rel="noopener">Вікіпедія</a></p>');
    // photos and short stories live in gloss-people-<subject>.js, loaded on the first tap
    var pf = scope === 'history' ? 'history' : 'lang';
    if (!peopleLoaded[pf]) {
      peopleLoaded[pf] = 1;
      var ps = document.createElement('script');
      ps.src = 'gloss-people-' + pf + '.js?v=' + V;
      ps.onload = function () { if (shown === key && sheet.classList.contains('on')) open(scope, i); };
      document.head.appendChild(ps);
    }
    sheet.classList.add('on');
  }
  function close() { if (sheet) sheet.classList.remove('on'); }
  document.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('.gw');
    if (w) { e.preventDefault(); e.stopPropagation(); open(w.getAttribute('data-gs'), +w.getAttribute('data-gi'), w); }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('gw')) {
      e.preventDefault(); open(e.target.getAttribute('data-gs'), +e.target.getAttribute('data-gi'), e.target);
    }
  });

  // load the data files a page needs, then run
  var loading = {};
  function need(scopes, cb) {
    var files = [];
    scopes.forEach(function (s) { var f = FILES[s]; if (f && !data()[s] && files.indexOf(f) < 0) files.push(f); });
    var left = files.length;
    if (!left) return cb();
    files.forEach(function (f) {
      if (!loading[f]) {
        loading[f] = [];
        var s = document.createElement('script');
        s.src = f;
        s.onload = s.onerror = function () { var q = loading[f]; loading[f] = 'done'; q.forEach(function (fn) { fn(); }); };
        document.head.appendChild(s);
      }
      var done = function () { if (--left === 0) cb(); };
      if (loading[f] === 'done') done(); else loading[f].push(done);
    });
  }

  window.Gloss = {
    need: need,
    apply: apply,
    open: open,
    data: data,
    my: my,
    saveMy: saveMy,
    // apply every scope of the page to a freshly drawn block (cheat-sheet quiz, word cards)
    applyPage: function (root, skip) {
      var b = document.body;
      var a = b.getAttribute('data-gloss'), w = b.getAttribute('data-words');
      if (a) apply(root, a);
      if (w && !skip) apply(root, w, b.getAttribute('data-words-skip'));
    }
  };

  var b = document.body;
  var scopes = [b.getAttribute('data-gloss'), b.getAttribute('data-words')].filter(Boolean);
  if (!scopes.length) return;
  need(scopes, function () {
    var a = b.getAttribute('data-gloss'), w = b.getAttribute('data-words');
    var roots = document.querySelectorAll(b.getAttribute('data-gloss-in') || 'section, .cs-wrap');
    if (!roots.length) roots = [document.body];
    function run(r) {
      if (r.__gl) return; r.__gl = 1;
      if (a) apply(r, a);
      if (w) apply(r, w, b.getAttribute('data-words-skip'));
    }
    // only the part of the page near the screen is processed, so long pages stay fast
    if ('IntersectionObserver' in window && roots.length > 1) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); run(en.target); } });
      }, { rootMargin: '1200px 0px' });
      Array.prototype.forEach.call(roots, function (r) { io.observe(r); });
    } else Array.prototype.forEach.call(roots, run);
  });
})();
