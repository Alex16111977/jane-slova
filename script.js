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
    var hasWhy = task.querySelector('.zno-tail, .zno-note, .zno-how');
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
