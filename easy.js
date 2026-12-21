// «Простіше» block: each topic told four ways — a story, «Уяви» (you are there), images to remember, modern comparisons.
// Data: easy-history.js / easy-lang.js set window.EASY = { "<section id>": {story, imagine, images: [[fact, image]], now: [[term, like]]} }.
// The block goes right after «Головне за 30 секунд» of the topic's first .lt; one tab shows at a time, the last tab chosen is remembered.
(function () {
  var D = window.EASY;
  if (!D) return;
  var TABS = [['story', '📖 Історія'], ['imagine', '👀 Уяви'], ['images', '🖼️ Образи'], ['now', '📱 Як зараз']];
  var KEY = 'easyTab';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function paras(t) { return String(t || '').split(/\n\s*\n|\n/).filter(function (p) { return p.trim(); }).map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join(''); }
  function pairs(list, cls, mid) {
    return '<ul class="ez-pairs ' + cls + '">' + (list || []).map(function (x) {
      return '<li><span class="ez-f">' + esc(x[0]) + '</span><span class="ez-m">' + mid + '</span><span class="ez-i">' + esc(x[1]) + '</span></li>';
    }).join('') + '</ul>';
  }
  var cur = 'story';
  try { cur = localStorage.getItem(KEY) || 'story'; } catch (e) {}

  Object.keys(D).forEach(function (id) {
    var sec = document.getElementById(id), d = D[id];
    if (!sec || !d) return;
    var el = document.createElement('div');
    el.className = 'lt-part lt-easy';
    var h = '<p class="lt-label">🌊 Простіше: історією й образами</p><div class="ez-tabs" role="tablist">';
    TABS.forEach(function (t) { h += '<button type="button" role="tab" class="ez-tab" data-t="' + t[0] + '">' + t[1] + '</button>'; });
    h += '</div>';
    h += '<div class="ez-pane" data-t="story">' + paras(d.story) + '</div>';
    h += '<div class="ez-pane" data-t="imagine">' + paras(d.imagine) + '</div>';
    h += '<div class="ez-pane" data-t="images">' + pairs(d.images, 'ez-img', '→') + '</div>';
    h += '<div class="ez-pane" data-t="now">' + pairs(d.now, 'ez-now', '≈') + '</div>';
    el.innerHTML = h;
    show(el, cur);
    var lt = sec.querySelector('.lt'), key = lt && lt.querySelector(':scope > .lt-key'), h2 = sec.querySelector(':scope > h2');
    if (key) key.insertAdjacentElement('afterend', el);
    else if (lt) lt.insertBefore(el, lt.firstChild);
    else if (h2) h2.insertAdjacentElement('afterend', el);
  });

  function show(el, t) {
    [].forEach.call(el.querySelectorAll('.ez-tab'), function (b) {
      var on = b.getAttribute('data-t') === t;
      b.classList.toggle('ez-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    [].forEach.call(el.querySelectorAll('.ez-pane'), function (p) { p.hidden = p.getAttribute('data-t') !== t; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lt-easy .ez-tab');
    if (!b) return;
    cur = b.getAttribute('data-t');
    try { localStorage.setItem(KEY, cur); } catch (er) {}
    show(b.closest('.lt-easy'), cur);
  });
})();
