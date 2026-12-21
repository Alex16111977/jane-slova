// «Дерево епохи»: one picture per part of history-notes.html. A trunk runs through the part's topics in order;
// each branch shows the topic's short name and 2–4 leaves (key dates, names). A tap on a branch opens that topic.
// Data: hist-tree-data.js sets window.HTREE = { "<section id>": {short, leaves: [...]} }.
(function () {
  var T = window.HTREE;
  if (!T) return;
  var PARTS = {
    h1: 'Давнина, Русь, Литва й Польща',
    h2: 'Річ Посполита, козацтво, Гетьманщина',
    h3: 'Українські землі у XIX столітті',
    h4: 'XX–XXI століття'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var secs = [].slice.call(document.querySelectorAll('section[id^="h"]')).filter(function (s) { return /^h[1-4]-/.test(s.id); });
  Object.keys(PARTS).forEach(function (p, pi) {
    var list = secs.filter(function (s) { return s.id.indexOf(p + '-') === 0; });
    if (!list.length) return;
    var box = document.createElement('div');
    box.className = 'et et-' + p;
    var h = '<details class="et-wrap" open><summary class="et-h"><span class="et-ico">🌳</span> Дерево епохи · Частина ' + (pi + 1) + ': ' + esc(PARTS[p]) +
      '<span class="et-sub">усі теми одним поглядом — натисни гілку, щоб відкрити тему</span></summary><ol class="et-trunk">';
    list.forEach(function (s, i) {
      var d = T[s.id];
      if (!d) return;
      var h2 = s.querySelector('h2'), num = h2 && h2.querySelector('.num');
      var title = h2 ? h2.textContent.replace(num ? num.textContent : '', '').trim() : '';
      var ico = (title.match(/^\p{Extended_Pictographic}\uFE0F?/u) || [''])[0];
      h += '<li class="et-br' + (i % 2 ? ' et-r' : '') + '"><a class="et-node" href="#' + s.id + '">' +
        '<span class="et-n">' + esc(num ? num.textContent : '') + '</span> ' + esc(ico) + ' <b>' + esc(d.short) + '</b></a>' +
        '<ul class="et-leaves">' + (d.leaves || []).map(function (l) {
          var m = String(l).match(/^([^—]{1,24}?)\s+—\s+(.*)$/);
          return m && /\d/.test(m[1]) ? '<li><span class="et-y">' + esc(m[1]) + '</span> ' + esc(m[2]) + '</li>' : '<li>' + esc(l) + '</li>';
        }).join('') + '</ul></li>';
    });
    h += '</ol></details>';
    box.innerHTML = h;
    list[0].parentNode.insertBefore(box, list[0]);
  });
})();
