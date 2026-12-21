// Cheat sheets: a short «Простіше» inside every topic card — a 2–3 sentence story-image and three images to remember.
// Data: easy-mini-history.js / easy-mini-lang.js set window.EASYMINI = { "<topic id>": {s, i: [[fact, image] ×3]} }.
(function () {
  var D = window.EASYMINI;
  if (!D) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  [].forEach.call(document.querySelectorAll('details.cs-topic[data-id]'), function (t) {
    var d = D[t.getAttribute('data-id')], body = t.querySelector('.cs-body');
    if (!d || !body) return;
    var el = document.createElement('div');
    el.className = 'cs-easy';
    el.innerHTML = '<p class="cs-lab">🌊 Простіше</p><p class="cs-easy-s">' + esc(d.s) + '</p>' +
      '<ul class="ez-pairs ez-img">' + (d.i || []).map(function (x) {
        return '<li><span class="ez-f">' + esc(x[0]) + '</span><span class="ez-m">→</span><span class="ez-i">' + esc(x[1]) + '</span></li>';
      }).join('') + '</ul>';
    var key = body.querySelector('.cs-key');
    if (key) key.insertAdjacentElement('afterend', el); else body.insertBefore(el, body.firstChild);
  });
})();
