// Step-by-step decision trees for spelling and grammar rules on ukrainian.html.
// Data: ukr-trees-data.js sets window.UKR_TREES = { "<section id>": [ {title, start, nodes}, ... ] }.
// Each tree is drawn as a small card at the top of the topic's «Схема» part (or after «Головне» when there is none):
// one question at a time, buttons for the answers, the path so far above, and «Почати знову».
(function () {
  var T = window.UKR_TREES;
  if (!T) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  Object.keys(T).forEach(function (id) {
    var sec = document.getElementById(id);
    if (!sec) return;
    var lt = sec.querySelector('.lt');
    var box = document.createElement('div');
    box.className = 'lt-part lt-tree';
    box.innerHTML = '<p class="lt-label">🌳 Схема-підказка: відповідай на питання</p>';
    T[id].forEach(function (tree) { box.appendChild(draw(tree)); });
    var key = lt && lt.querySelector(':scope > .lt-key'), h2 = sec.querySelector(':scope > h2');
    if (key) key.insertAdjacentElement('afterend', box);
    else if (lt) lt.insertBefore(box, lt.firstChild);
    else if (h2) h2.insertAdjacentElement('afterend', box);
  });

  function draw(tree) {
    var el = document.createElement('div');
    el.className = 'tr-tree';
    var path = [];
    function go(id) {
      var n = tree.nodes[id];
      if (!n) return;
      var h = '<p class="tt-title">' + esc(tree.title) + '</p>';
      if (path.length) h += '<ol class="tt-path">' + path.map(function (p) { return '<li><span>' + esc(p[0]) + '</span> → <b>' + esc(p[1]) + '</b></li>'; }).join('') + '</ol>';
      if (n.r) {
        h += '<div class="tt-res"><p class="tt-r">✅ ' + esc(n.r) + '</p>' + (n.ex ? '<p class="tt-ex">' + esc(n.ex) + '</p>' : '') +
          (n.why ? '<p class="tt-why">💡 ' + esc(n.why) + '</p>' : '') + '</div>';
      } else {
        h += '<p class="tt-q">' + esc(n.q) + '</p>' + (n.hint ? '<p class="tt-hint">' + esc(n.hint) + '</p>' : '') +
          '<div class="tt-a">' + n.a.map(function (a, i) { return '<button type="button" data-i="' + i + '">' + esc(a[0]) + '</button>'; }).join('') + '</div>';
      }
      if (path.length) h += '<button type="button" class="tt-reset">↺ Почати знову</button>';
      el.innerHTML = h;
      el.onclick = function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        if (b.classList.contains('tt-reset')) { path = []; return go(tree.start); }
        var a = n.a && n.a[+b.getAttribute('data-i')];
        if (!a) return;
        path.push([n.q, a[0]]);
        go(a[1]);
      };
    }
    go(tree.start);
    return el;
  }
})();
