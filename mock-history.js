/* Пробний НМТ з історії: 10 варіантів, таймер, оцінювання за правилами НМТ, розбір помилок */
(function(){
  var box = document.getElementById('mock'), V = window.MOCK, TN = window.MOCK_T;
  if (!box || !V) return;
  var KEY = 'mockHist', MIN = 60, AB = 'АБВГД';
  // тестовий бал → шкала 100–200, починаючи з 9 (додаток 5 до Порядку прийому 2026)
  var SC = [100,105,110,115,120,125,130,132,134,136,138,140,141,142,143,144,145,146,147,148,149,150,151,152,154,156,158,160,163,166,168,169,170,172,173,175,177,179,181,183,185,188,191,194,197,200];
  var MAX = {1:1, 2:4, 3:3, 4:3};
  var KIND = {1:'Одна правильна відповідь', 2:'Відповідність', 3:'Послідовність', 4:'Три правильні з семи'};
  var HOW = {1:'Обери одну відповідь.', 2:'До кожної цифри добери одну букву. Одна буква зайва.', 3:'Постав події за часом: 1 — найдавніша, 4 — найпізніша.', 4:'Обери три відповіді із семи.'};
  var st = {run:null, log:[]}, tick = null;
  try { var j = JSON.parse(localStorage.getItem(KEY)); if (j && j.log) st = j; } catch(e){}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e){} }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function scale(p){ return p < 9 ? 0 : SC[p - 9]; }
  function pts(t, a){
    if (a == null) return 0;
    if (t.k === 1) return a === t.a ? 1 : 0;
    if (t.k === 2) return t.a.filter(function(x, i){ return a[i] === x; }).length;
    if (t.k === 4) return a.filter(function(x){ return t.a.indexOf(x) >= 0; }).length;
    var f = a[0] === t.a[0], l = a[3] === t.a[3];
    if (f && l && a[1] === t.a[1] && a[2] === t.a[2]) return 3;
    return f && l ? 2 : f || l ? 1 : 0;
  }
  function full(t, a){
    if (a == null) return false;
    if (t.k === 1) return true;
    if (t.k === 4) return a.length === 3;
    return [0,1,2,3].every(function(i){ return a[i] != null; });
  }
  function any(t, a){ return a != null && (t.k === 1 || a.some(function(x){ return x != null; })); }
  function plural(n, a, b, c){ var d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); }
  function clock(ms){ var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s %= 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function top(){ window.scrollTo({top: Math.max(0, box.getBoundingClientRect().top + scrollY - 12), behavior:'instant'}); }
  function spent(r){ return Math.min(Date.now() - r.t0, r.timed ? MIN * 60000 : Infinity); }

  function home(){
    clearInterval(tick);
    var h = '';
    if (st.run) h += '<div class="mk-card mk-go"><b>Незакінчений варіант ' + (st.run.v + 1) + '</b><p>Відповіді збережено.' + (st.run.timed ? ' Час іде далі, як на іспиті.' : '') + '</p><button class="mk-main" data-a="resume">Продовжити</button></div>';
    h += '<section class="block" id="mk-rules"><h2>Як проходить тест</h2><ul class="mk-rules">' +
      '<li><b>№ 1–20</b> — одна відповідь, 1 бал</li><li><b>№ 21–24</b> — відповідність, 1 бал за кожну пару, до 4</li>' +
      '<li><b>№ 25–27</b> — послідовність: усе правильно — 3 бали, правильні перша й остання подія — 2, лише одна з них — 1</li><li><b>№ 28–30</b> — три правильні із семи, по 1 балу</li></ul>' +
      '<p>Максимум 54 бали. Щоб скласти, треба щонайменше 9. За неправильну відповідь балів не знімають, тому не лишай порожніх завдань.</p></section>';
    h += '<section class="block" id="mk-list"><h2>Обери варіант</h2><div class="mk-vars">';
    V.forEach(function(_, i){
      var l = st.log.filter(function(x){ return x.v === i; }), b = l.reduce(function(m, x){ return Math.max(m, x.p); }, -1);
      h += '<button class="mk-var' + (l.length ? ' done' : '') + '" data-a="pick" data-v="' + i + '"><b>Варіант ' + (i + 1) + '</b><span>' + (l.length ? (scale(b) ? 'найкраще: ' + scale(b) : 'ще не складено') + ' · ' + b + ' з 54' : 'не проходила') + '</span></button>';
    });
    h += '</div><div id="mkStart"></div></section>';
    if (st.log.length) {
      h += '<section class="block" id="mk-log"><h2>Мої результати</h2><ol class="mk-log">';
      st.log.map(function(x, i){ return [x, i]; }).reverse().slice(0, 15).forEach(function(q){
        var x = q[0], d = new Date(x.d);
        h += '<li><button data-a="old" data-i="' + q[1] + '"><b>' + (scale(x.p) || 'не складено') + '</b><span>Варіант ' + (x.v + 1) + ' · ' + x.p + ' з 54 · ' + d.toLocaleDateString('uk-UA') + ' · ' + Math.max(1, Math.round(x.ms / 60000)) + ' хв</span></button></li>';
      });
      h += '</ol></section>';
    }
    box.innerHTML = h;
  }
  function pick(v){
    [].forEach.call(box.querySelectorAll('.mk-var'), function(b){ b.classList.toggle('on', +b.dataset.v === v); });
    var d = document.getElementById('mkStart');
    d.innerHTML = '<div class="mk-card mk-go"><b>Варіант ' + (v + 1) + '</b>' + (st.run ? '<p>Незакінчений варіант ' + (st.run.v + 1) + ' буде стерто.</p>' : '') +
      '<div class="mk-row"><button class="mk-main" data-a="start" data-v="' + v + '" data-t="1">⏱ З таймером, 60 хв</button><button class="mk-sec" data-a="start" data-v="' + v + '" data-t="0">Без таймера</button></div></div>';
    d.scrollIntoView({block:'nearest'});
  }
  function start(v, timed){ st.run = {v:v, timed:timed, t0:Date.now(), a:{}, i:0}; save(); play(); top(); }

  function grid(t, a){
    var rows = t.k === 2 ? t.l : ['1','2','3','4'], n = t.k === 2 ? 5 : 4, h = '';
    h += '<ul class="mk-opts">';
    t.o.forEach(function(o, i){ h += '<li><b>' + AB[i] + '</b> ' + esc(o) + '</li>'; });
    h += '</ul><div class="mk-grid">';
    rows.forEach(function(l, r){
      h += '<div class="mk-gr"><span class="mk-gl">' + (t.k === 2 ? '<b>' + (r + 1) + '</b> ' + esc(l) : '<b>' + (r + 1) + '</b> ' + ['найдавніша','друга','третя','найпізніша'][r]) + '</span><span class="mk-gb" role="group" aria-label="Відповідь на ' + (r + 1) + '">';
      for (var c = 0; c < n; c++) h += '<button data-a="cell" data-r="' + r + '" data-c="' + c + '" aria-pressed="' + !!(a && a[r] === c) + '">' + AB[c] + '</button>';
      h += '</span></div>';
    });
    return h + '</div>';
  }
  function play(){
    var r = st.run, T = V[r.v], t = T[r.i], a = r.a[r.i], h;
    h = '<div class="mk-bar"><b>Варіант ' + (r.v + 1) + '</b><span id="mkClock"></span><button class="mk-sec" data-a="finish">Завершити</button></div><div class="mk-nums" aria-label="Завдання">';
    T.forEach(function(x, i){ h += '<button data-a="go" data-i="' + i + '" class="' + (full(x, r.a[i]) ? 'full' : any(x, r.a[i]) ? 'part' : '') + (i === r.i ? ' cur' : '') + '" aria-label="Завдання ' + (i + 1) + '">' + (i + 1) + '</button>'; });
    h += '</div><div class="mk-card"><p class="mk-kind">№ ' + (r.i + 1) + ' · ' + KIND[t.k] + '</p><p class="mk-q">' + esc(t.q) + '</p>';
    if (t.img) h += '<img class="mk-img" src="' + t.img + '" alt="Зображення до завдання">';
    h += '<p class="mk-how">' + HOW[t.k] + '</p>';
    if (t.k === 2 || t.k === 3) h += grid(t, a);
    else {
      h += '<div class="mk-ch">';
      t.o.forEach(function(o, i){ var on = t.k === 1 ? a === i : a && a.indexOf(i) >= 0; h += '<button data-a="opt" data-c="' + i + '" aria-pressed="' + !!on + '"><b>' + (t.k === 1 ? AB[i] : i + 1) + '</b><span>' + esc(o) + '</span></button>'; });
      h += '</div>';
    }
    h += '</div><div class="mk-row mk-nav"><button class="mk-sec" data-a="go" data-i="' + (r.i - 1) + '"' + (r.i ? '' : ' disabled') + '>← Назад</button>' +
      (r.i < 29 ? '<button class="mk-main" data-a="go" data-i="' + (r.i + 1) + '">Далі →</button>' : '<button class="mk-main" data-a="finish">Завершити тест</button>') + '</div><div id="mkAsk"></div>';
    box.innerHTML = h;
    var c = box.querySelector('.mk-nums .cur'), w = c.parentNode; w.scrollLeft = c.offsetLeft - w.offsetLeft - w.clientWidth / 2 + 20;
    clearInterval(tick); beat(); tick = setInterval(beat, 1000);
  }
  function beat(){
    var r = st.run, el = document.getElementById('mkClock'); if (!r || !el) return;
    if (!r.timed) { el.textContent = 'без таймера'; return; }
    var left = r.t0 + MIN * 60000 - Date.now();
    el.textContent = '⏱ ' + clock(left); el.classList.toggle('low', left < 300000);
    if (left <= 0) finish(true);
  }
  function ask(){
    var T = V[st.run.v], miss = T.map(function(t, i){ return full(t, st.run.a[i]) ? 0 : i + 1; }).filter(Boolean);
    var d = document.getElementById('mkAsk');
    d.innerHTML = '<div class="mk-card mk-go"><b>Завершити тест?</b><p>' + (miss.length ? 'Не до кінця виконані: № ' + miss.join(', ') + '.' : 'Усі завдання виконано.') + '</p><div class="mk-row"><button class="mk-main" data-a="yes">Так, показати бал</button><button class="mk-sec" data-a="no">Ще подумаю</button></div></div>';
    d.scrollIntoView({block:'center'});
  }
  function finish(late){
    clearInterval(tick);
    var r = st.run, p = V[r.v].reduce(function(s, t, i){ return s + pts(t, r.a[i]); }, 0);
    st.log.push({v:r.v, p:p, d:Date.now(), ms:spent(r), a:r.a}); st.run = null; save();
    result(st.log.length - 1, late); top();
  }
  function ansText(t, a){
    if (!any(t, a)) return 'немає відповіді';
    if (t.k === 1) return AB[a] + ' — ' + t.o[a];
    if (t.k === 4) return a.slice().sort().map(function(x){ return x + 1; }).join(', ');
    return [0,1,2,3].map(function(i){ var c = a[i] == null ? '?' : AB[a[i]]; return t.k === 2 ? (i + 1) + '-' + c : c; }).join(', ');
  }
  function key(t){
    if (t.k === 1) return esc(ansText(t, t.a));
    if (t.k === 2) return '<ul>' + t.l.map(function(l, i){ return '<li>' + (i + 1) + '-' + AB[t.a[i]] + ': ' + esc(l) + ' — ' + esc(t.o[t.a[i]]) + '</li>'; }).join('') + '</ul>';
    return '<ul>' + t.a.map(function(x){ return '<li>' + (t.k === 3 ? AB[x] : x + 1) + ' — ' + esc(t.o[x]) + '</li>'; }).join('') + '</ul>';
  }
  function result(n, late){
    clearInterval(tick);
    var x = st.log[n], T = V[x.v], s = scale(x.p), weak = {}, by = {1:0,2:0,3:0,4:0}, h, bad = 0;
    T.forEach(function(t, i){ var p = pts(t, x.a[i]); by[t.k] += p; if (p < MAX[t.k]) { bad++; weak[t.s] = (weak[t.s] || 0) + MAX[t.k] - p; } });
    h = '<div class="mk-card mk-res"><p class="mk-kind">Варіант ' + (x.v + 1) + (late ? ' · час вийшов' : '') + '</p><p class="mk-big">' + (s || 'Не складено') + '</p><p>' + plural(x.p, 'бал', 'бали', 'балів') + ' з 54 · ' + Math.max(1, Math.round(x.ms / 60000)) + ' хв' + (s ? '' : ' · до порога бракує ' + (9 - x.p)) + '</p>' +
      '<dl class="mk-by"><div><dt>Одна відповідь</dt><dd>' + by[1] + ' / 20</dd></div><div><dt>Відповідність</dt><dd>' + by[2] + ' / 16</dd></div><div><dt>Послідовність</dt><dd>' + by[3] + ' / 9</dd></div><div><dt>Три із семи</dt><dd>' + by[4] + ' / 9</dd></div></dl>' +
      '<div class="mk-row"><button class="mk-main" data-a="home">До варіантів</button><button class="mk-sec" data-a="pickhome" data-v="' + x.v + '">Пройти ще раз</button></div></div>';
    var ks = Object.keys(weak).sort(function(a, b){ return weak[b] - weak[a]; }).slice(0, 6);
    if (ks.length) h += '<section class="block"><h2>Що повторити</h2><ul class="mk-weak">' + ks.map(function(k){ return '<li><a href="history-notes.html#' + k + '">' + esc(TN[k]) + '</a><span>−' + plural(weak[k], 'бал', 'бали', 'балів') + '</span></li>'; }).join('') + '</ul></section>';
    h += '<section class="block"><h2>Розбір завдань</h2><div class="mk-row"><button class="mk-sec" data-a="flt" aria-pressed="' + !!bad + '">Лише з помилками (' + bad + ')</button></div><div class="mk-rev' + (bad ? ' only' : '') + '">';
    T.forEach(function(t, i){
      var p = pts(t, x.a[i]), m = MAX[t.k], c = p === m ? 'ok' : p ? 'mid' : 'no';
      h += '<article class="mk-t ' + c + '"><p class="mk-kind">№ ' + (i + 1) + ' · ' + p + ' з ' + m + '</p><p class="mk-q">' + esc(t.q) + '</p>' + (t.img ? '<img class="mk-img" loading="lazy" src="' + t.img + '" alt="Зображення до завдання">' : '') +
        '<p><b>Твоя відповідь:</b> ' + esc(ansText(t, x.a[i])) + '</p>' +
        '<details><summary>Правильна відповідь і пояснення</summary><div class="mk-key">' + key(t) + '</div><div class="mk-n">' + t.n + '</div><p><a href="history-notes.html#' + t.s + '">До теми: ' + esc(TN[t.s]) + '</a></p></details></article>';
    });
    box.innerHTML = h + '</div></section>';
  }

  box.addEventListener('click', function(e){
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    var a = b.dataset.a, r = st.run, t, v, c;
    if (a === 'pick') pick(+b.dataset.v);
    else if (a === 'start') start(+b.dataset.v, b.dataset.t === '1');
    else if (a === 'resume') { play(); top(); }
    else if (a === 'home') { home(); top(); }
    else if (a === 'pickhome') { v = +b.dataset.v; home(); pick(v); }
    else if (a === 'old') { result(+b.dataset.i); top(); }
    else if (a === 'flt') { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); box.querySelector('.mk-rev').classList.toggle('only', on); }
    else if (!r) return;
    else if (a === 'go') { r.i = +b.dataset.i; save(); play(); top(); }
    else if (a === 'finish') ask();
    else if (a === 'no') document.getElementById('mkAsk').innerHTML = '';
    else if (a === 'yes') finish(false);
    else {
      t = V[r.v][r.i]; c = +b.dataset.c; v = r.a[r.i];
      if (a === 'opt' && t.k === 1) v = c;
      else if (a === 'opt') { v = (v || []).slice(); if (v.indexOf(c) >= 0) v.splice(v.indexOf(c), 1); else if (v.length < 3) v.push(c); else { box.querySelector('.mk-how').textContent = 'Уже обрано три. Зніми одну, щоб обрати іншу.'; return; } }
      else { var row = +b.dataset.r; v = (v || [null, null, null, null]).map(function(x, i){ return x === c && i !== row ? null : x; }); v[row] = v[row] === c ? null : c; }
      r.a[r.i] = v; save();
      var y = scrollY; play(); window.scrollTo({top:y, behavior:'instant'});
      var f = box.querySelector(a === 'opt' ? '[data-a=opt][data-c="' + c + '"]' : '[data-a=cell][data-r="' + b.dataset.r + '"][data-c="' + c + '"]'); if (f) f.focus({preventScroll:true});
    }
  });
  if (st.run && st.run.timed && Date.now() > st.run.t0 + MIN * 60000) finish(true); else home();
})();
