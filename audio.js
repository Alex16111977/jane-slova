// Audio for topics: «🎧 Слухати тему» (from «Навіщо це знати» to the end of «Приклад → правило»)
// and «🎧 Слухати тест» (the questions of «Перевір себе» with a pause before each answer).
// Files: audio/<scope>/<id>.mp3 and audio/<scope>/<id>-test.mp3, listed with their length in seconds
// in audio-list.js: window.AUDIO_LIST = { "<scope>": { "<id>": [mainSec, testSec] } }.
// Only one file plays at a time; where you stopped is remembered, and the speed is shared by all files.
(function () {
  var L = window.AUDIO_LIST, scope = document.body.getAttribute('data-audio');
  if (!L || !scope || !L[scope]) return;
  var A = L[scope], POS = 'audioPos', SPD = 'audioSpeed';
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function pos() { try { return JSON.parse(get(POS, '{}')); } catch (e) { return {}; } }
  function mins(s) { return s < 60 ? Math.round(s) + ' с' : Math.round(s / 60) + ' хв'; }
  var SPEEDS = ['1', '1.25', '1.5', '0.85'];

  function bar(src, label, secs) {
    var el = document.createElement('div');
    el.className = 'au-bar';
    el.innerHTML = '<button type="button" class="au-open">🎧 ' + label + ' <span class="au-len">· ' + mins(secs) + '</span></button>';
    el.querySelector('.au-open').addEventListener('click', function () {
      if (el.querySelector('audio')) return;
      var au = document.createElement('audio');
      au.controls = true; au.preload = 'metadata'; au.src = src;
      var box = document.createElement('div'); box.className = 'au-box';
      box.appendChild(au);
      var sp = document.createElement('button'); sp.type = 'button'; sp.className = 'au-speed';
      function paintSpeed() { sp.textContent = '⏩ ' + get(SPD, '1').replace('.', ',') + '×'; au.playbackRate = +get(SPD, '1'); }
      sp.addEventListener('click', function () {
        var i = SPEEDS.indexOf(get(SPD, '1')); set(SPD, SPEEDS[(i + 1) % SPEEDS.length]);
        [].forEach.call(document.querySelectorAll('.au-box audio'), function (a) { a.playbackRate = +get(SPD, '1'); });
        [].forEach.call(document.querySelectorAll('.au-speed'), function (b) { b.textContent = '⏩ ' + get(SPD, '1').replace('.', ',') + '×'; });
      });
      box.appendChild(sp);
      el.appendChild(box);
      paintSpeed();
      au.addEventListener('loadedmetadata', function () {
        var p = pos()[src];
        if (p && p < au.duration - 5) au.currentTime = p;
        au.playbackRate = +get(SPD, '1');
      });
      au.addEventListener('play', function () {
        au.playbackRate = +get(SPD, '1');
        [].forEach.call(document.querySelectorAll('.au-box audio'), function (a) { if (a !== au) a.pause(); });
      });
      var last = 0;
      au.addEventListener('timeupdate', function () {
        if (Math.abs(au.currentTime - last) < 5) return;
        last = au.currentTime; var p = pos(); p[src] = Math.floor(au.currentTime); set(POS, JSON.stringify(p));
      });
      au.addEventListener('ended', function () { var p = pos(); delete p[src]; set(POS, JSON.stringify(p)); });
      au.play().catch(function () {});
    });
    return el;
  }

  Object.keys(A).forEach(function (id) {
    var sec = document.getElementById(id), d = A[id];
    if (!sec) return;
    var base = 'audio/' + scope + '/' + id;
    if (d[0]) {
      var meta = sec.querySelector(':scope > .read-meta') || sec.querySelector(':scope > h2');
      if (meta) meta.insertAdjacentElement('afterend', bar(base + '.mp3', 'Слухати тему', d[0]));
    }
    if (d[1]) {
      var chk = sec.querySelector('.lt-check');
      if (chk) {
        var host = chk.querySelector(':scope > .lt-body') || chk, lab = chk.querySelector(':scope > .lt-label');
        var b = bar(base + '-test.mp3', 'Слухати тест', d[1]);
        if (host !== chk) host.insertBefore(b, host.firstChild);
        else if (lab) lab.insertAdjacentElement('afterend', b);
      }
    }
  });
})();
