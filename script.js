(function(){
  var fill = document.getElementById('progressFill');
  var toTop = document.getElementById('toTop');

  function onScroll(){
    var doc = document.documentElement;
    var scrollTop = doc.scrollTop || document.body.scrollTop;
    var scrollHeight = (doc.scrollHeight || document.body.scrollHeight) - doc.clientHeight;
    var pct = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    if(fill) fill.style.width = pct + '%';
    if(toTop){
      if(scrollTop > 500){ toTop.classList.add('show'); } else { toTop.classList.remove('show'); }
    }
  }
  if(toTop) toTop.addEventListener('click', function(){ window.scrollTo({top:0,behavior:'smooth'}); });
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  function centerPillInNav(nav, pill){
    var opts = null;
    if(nav.scrollWidth > nav.clientWidth){
      opts = opts || {behavior:'smooth'};
      opts.left = Math.max(0, pill.offsetLeft - (nav.clientWidth - pill.clientWidth) / 2);
    }
    if(nav.scrollHeight > nav.clientHeight){
      opts = opts || {behavior:'smooth'};
      opts.top = Math.max(0, pill.offsetTop - (nav.clientHeight - pill.clientHeight) / 2);
    }
    if(opts) nav.scrollTo(opts);
  }

  function initScrollspy(nav){
    var pills = Array.prototype.slice.call(nav.querySelectorAll('.toc-pill'));
    var sections = pills.map(function(p){ return document.querySelector(p.getAttribute('href')); });
    if(!('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        var idx = sections.indexOf(entry.target);
        if(idx === -1) return;
        if(entry.isIntersecting){
          pills.forEach(function(p){ p.classList.remove('active'); });
          pills[idx].classList.add('active');
          centerPillInNav(nav, pills[idx]);
        }
      });
    }, {rootMargin:'-45% 0px -50% 0px', threshold:0});
    sections.forEach(function(s){ if(s) observer.observe(s); });
  }
  Array.prototype.forEach.call(document.querySelectorAll('nav.toc[id]'), initScrollspy);
})();

/* Завдання ЗНО: відповідь прихована, доки не обереш варіант або не натиснеш кнопку */
(function(){
  var tasks = document.querySelectorAll('.zno-task');
  Array.prototype.forEach.call(tasks, function(task){
    if(!task.querySelector('.zno-ans, .zno-ok, .zno-no')) return;
    // Пояснення після останньої позначки (наприклад, «✗ — це етнографія») теж ховаємо
    Array.prototype.forEach.call(task.querySelectorAll('.zno-opt'), function(opt){
      var marks = opt.querySelectorAll('.zno-ok, .zno-no');
      // Пробіл перед позначкою переносимо всередину неї, щоб не лишалось «книгарням ,»
      Array.prototype.forEach.call(marks, function(m){
        var prev = m.previousSibling;
        if(prev && prev.nodeType === 3 && /\s$/.test(prev.nodeValue)){
          prev.nodeValue = prev.nodeValue.replace(/\s+$/, '');
          m.insertBefore(document.createTextNode(' '), m.firstChild);
        }
      });
      var last = marks[marks.length - 1];
      if(!last || !last.nextSibling) return;
      var tail = document.createElement('span');
      tail.className = 'zno-tail';
      while(last.nextSibling) tail.appendChild(last.nextSibling);
      if(tail.textContent.trim()) opt.appendChild(tail);
      else while(tail.firstChild) opt.appendChild(tail.firstChild);
    });
    task.classList.add('zno-quiz');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zno-reveal';
    btn.textContent = 'Показати відповідь';
    var opts = task.querySelector('.zno-opts');
    var anchor = opts || task.querySelector('.zno-q');
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    // «Чому так?»: пояснення відкривається окремою кнопкою, щоб спершу самій подумати над помилкою
    var hasWhy = task.querySelector('.zno-tail, .zno-note, .zno-how, .zno-deep');
    function reveal(){
      task.classList.add('zno-shown'); btn.remove();
      if(!hasWhy) return;
      var why = document.createElement('button');
      why.type = 'button';
      why.className = 'zno-reveal zno-whybtn';
      why.textContent = '❓ Чому так? Показати пояснення';
      var ans = task.querySelector('.zno-ans');
      var at = ans || task.querySelector('.zno-opts') || task.querySelector('.zno-q');
      at.parentNode.insertBefore(why, at.nextSibling);
      why.addEventListener('click', function(){ task.classList.add('zno-why'); why.remove(); });
    }
    btn.addEventListener('click', reveal);
    if(opts) Array.prototype.forEach.call(opts.querySelectorAll('.zno-opt'), function(opt){
      opt.addEventListener('click', function(){
        if(task.classList.contains('zno-shown')) return;
        opt.classList.add('zno-picked');
        reveal();
      });
    });
  });
})();

/* Бічна вкладка «Розділи»: усі розділи сторінки списком з пошуком, перехід одним дотиком */
(function(){
  var secs = Array.prototype.filter.call(document.querySelectorAll('section.block[id]'), function(s){ return s.querySelector('h2'); });
  if(secs.length < 10) return;
  document.body.classList.add('has-side');
  var html = '<div class="sn-head"><b>📑 Розділи</b><span><button class="sn-hide" type="button" title="Сховати вкладку">⇤ Сховати</button><button class="sn-x" aria-label="Закрити">✕</button></span></div>' +
    '<p class="sn-prog"></p><input class="sn-q" type="search" placeholder="🔍 Знайти розділ…" autocomplete="off"><div class="sn-list">';
  var lastGroup = null, items = [];
  secs.forEach(function(s){
    // назва групи — найближчий розділювач перед секцією
    var g = null, el = s;
    while(el && !g){
      el = el.previousElementSibling || (el.parentNode && el.parentNode !== document.body ? el.parentNode : null);
      if(el && el.classList && el.classList.contains('group-divider')) g = el.textContent.trim();
      if(el && el.querySelector && !g){
        var ds = el.querySelectorAll ? el.querySelectorAll('.group-divider') : [];
        if(ds.length && el !== s.parentNode) g = ds[ds.length - 1].textContent.trim();
      }
    }
    if(g && g !== lastGroup){ html += '<p class="sn-group">' + g + '</p>'; lastGroup = g; }
    var h = s.querySelector('h2'), num = h.querySelector('.num');
    var title = h.textContent.replace(num ? num.textContent : '', '').trim();
    html += '<a class="sn-item" href="#' + s.id + '">' + (num ? '<span class="sn-num">' + num.textContent + '</span>' : '') + '<span>' + title.replace(/</g, '&lt;') + '</span></a>';
  });
  html += '</div>';
  var nav = document.createElement('nav');
  nav.className = 'side-nav'; nav.setAttribute('aria-label', 'Розділи сторінки'); nav.innerHTML = html;
  var tab = document.createElement('button');
  tab.className = 'side-tab'; tab.type = 'button'; tab.innerHTML = '📑<span>Розділи</span>';
  var shade = document.createElement('div'); shade.className = 'side-shade';
  document.body.appendChild(shade); document.body.appendChild(nav); document.body.appendChild(tab);
  var list = nav.querySelector('.sn-list'), q = nav.querySelector('.sn-q');

  // «Вивчено»: галочка на кожну тему, зберігається в телефоні
  var DK = 'doneTopics:' + location.pathname.split('/').pop();
  var done = {}; try{ done = JSON.parse(localStorage.getItem(DK) || '{}'); }catch(e){}
  function saveDone(){ try{ localStorage.setItem(DK, JSON.stringify(done)); }catch(e){} }
  function paint(){
    var n = 0;
    secs.forEach(function(s){
      var on = !!done[s.id]; if(on) n++;
      s.classList.toggle('topic-done', on);
      var b = s.querySelector('.done-btn'); if(b) b.innerHTML = on ? '✅ Вивчено — зняти позначку' : '☐ Позначити тему як вивчену';
      var a = list.querySelector('.sn-item[href="#' + s.id + '"]'); if(a) a.classList.toggle('done', on);
    });
    nav.querySelector('.sn-prog').innerHTML = '✅ Вивчено: <b>' + n + '</b> з ' + secs.length +
      '<span class="sn-bar"><i style="width:' + Math.round(n * 100 / secs.length) + '%"></i></span>';
  }
  secs.forEach(function(s){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'done-btn';
    b.addEventListener('click', function(){ if(done[s.id]) delete done[s.id]; else done[s.id] = Date.now(); saveDone(); paint(); });
    s.appendChild(b);
  });
  paint();
  // far sections are laid out lazily, so the first jump can land short: correct until it settles
  function jump(t){
    var n = 0;
    (function step(){
      t.scrollIntoView({behavior:'instant', block:'start'});
      var top = t.getBoundingClientRect().top;
      if(++n < 12 && Math.abs(top) > 80) requestAnimationFrame(function(){ setTimeout(step, 40); });
    })();
    setTimeout(function(){ if(Math.abs(t.getBoundingClientRect().top) > 80) t.scrollIntoView({behavior:'instant', block:'start'}); }, 600);
  }
  function open(){ document.body.classList.add('side-open'); var a = list.querySelector('.sn-item.on'); if(a) a.scrollIntoView({block:'center'}); }
  function close(){ document.body.classList.remove('side-open'); }
  // «Сховати»: вкладка стає тонкою смужкою біля краю (а широка бічна панель згортається); вибір запам'ятовується
  var MINK = 'sideNavHidden';
  function setMin(on){
    document.body.classList.toggle('side-min', on);
    try{ on ? localStorage.setItem(MINK, '1') : localStorage.removeItem(MINK); }catch(e){}
  }
  try{ if(localStorage.getItem(MINK)) document.body.classList.add('side-min'); }catch(e){}
  nav.querySelector('.sn-hide').addEventListener('click', function(){ close(); setMin(true); });
  tab.addEventListener('click', function(){
    if(document.body.classList.contains('side-min')){ setMin(false); return; }
    open();
  });
  shade.addEventListener('click', close);
  nav.querySelector('.sn-x').addEventListener('click', close);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });
  list.addEventListener('click', function(e){
    var a = e.target.closest('.sn-item'); if(!a) return;
    e.preventDefault();
    var t = document.getElementById(a.getAttribute('href').slice(1));
    close();
    if(t){ jump(t); history.replaceState(null, '', '#' + t.id); }
  });
  q.addEventListener('input', function(){
    var s = q.value.trim().toLowerCase();
    Array.prototype.forEach.call(list.children, function(el){
      if(el.classList.contains('sn-item')) el.style.display = !s || el.textContent.toLowerCase().indexOf(s) > -1 ? '' : 'none';
      else el.style.display = s ? 'none' : '';
    });
  });
  // підсвічуємо розділ, який зараз на екрані
  if('IntersectionObserver' in window){
    var links = {};
    Array.prototype.forEach.call(list.querySelectorAll('.sn-item'), function(a){ links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(!en.isIntersecting) return;
        var a = links[en.target.id]; if(!a) return;
        var old = list.querySelector('.sn-item.on'); if(old) old.classList.remove('on');
        a.classList.add('on');
        if(window.innerWidth >= 1400) { var r = a.getBoundingClientRect(), lr = list.getBoundingClientRect(); if(r.top < lr.top || r.bottom > lr.bottom) a.scrollIntoView({block:'center'}); }
      });
    }, {rootMargin:'-40% 0px -55% 0px'});
    secs.forEach(function(s){ io.observe(s); });
  }
})();
