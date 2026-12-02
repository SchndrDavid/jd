/* ==========================================================================
   Elektroinstalace JD – drobné interakce
   Mobilní menu, animace při scrollu, předvyplnění služby ve formuláři, lightbox.
   Web funguje i bez JS (menu jako odkazy, fotky se otevřou samostatně).
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Aktuální rok v patičce ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Mobilní menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('menu');

  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // Klik na odkaz v menu menu zavře
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    // Escape zavře menu a vrátí focus na tlačítko
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    // Při přechodu na desktop menu resetovat
    window.matchMedia('(min-width: 1100px)').addEventListener('change', function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Animace při scrollu ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Předvyplnění typu služby ve formuláři ---------- */
  var serviceSelect = document.getElementById('f-sluzba');

  function preselectService(value) {
    if (!serviceSelect || !value) return;
    var match = Array.prototype.some.call(serviceSelect.options, function (o) { return o.value === value; });
    if (match) serviceSelect.value = value;
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-service]');
    if (link) preselectService(link.getAttribute('data-service'));
  });

  // Podpora odkazu typu /?sluzba=Hromosvod#poptavka (např. z jiných stránek)
  try {
    var param = new URLSearchParams(window.location.search).get('sluzba');
    if (param) preselectService(param);
  } catch (err) { /* starý prohlížeč – nevadí */ }

  /* ---------- Lightbox galerie (nativní <dialog>) ---------- */
  var dialog = document.getElementById('lightbox');
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-gallery] .gallery__link'));

  if (dialog && typeof dialog.showModal === 'function' && links.length) {
    var stage = dialog.querySelector('.lightbox__stage');
    var caption = dialog.querySelector('.lightbox__caption');
    var counter = dialog.querySelector('.lightbox__count');
    var img = document.createElement('img');
    img.decoding = 'async';
    stage.appendChild(img);
    var current = 0;
    var opener = null;

    function captionFor(link) {
      if (link.dataset.caption) return link.dataset.caption;
      var fig = link.closest('figure');
      var fc = fig && fig.querySelector('figcaption');
      if (fc) {
        var strong = fc.querySelector('strong');
        var rest = fc.textContent.replace(strong ? strong.textContent : '', '').trim();
        return strong ? strong.textContent + ' – ' + rest : fc.textContent.trim();
      }
      var thumb = link.querySelector('img');
      return thumb ? thumb.alt : '';
    }

    function show(index) {
      current = (index + links.length) % links.length;
      var link = links[current];
      var thumb = link.querySelector('img');
      img.src = link.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      caption.textContent = captionFor(link);
      counter.textContent = (current + 1) + ' / ' + links.length;
    }

    links.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        opener = link;
        show(i);
        dialog.showModal();
      });
    });

    dialog.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-lb]');
      if (btn) {
        var action = btn.getAttribute('data-lb');
        if (action === 'close') dialog.close();
        if (action === 'prev') show(current - 1);
        if (action === 'next') show(current + 1);
        return;
      }
      // Klik mimo fotku zavře lightbox
      if (e.target === dialog || e.target === stage) dialog.close();
    });

    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
    });

    // Swipe na mobilu
    var startX = null;
    dialog.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    dialog.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      startX = null;
    });

    dialog.addEventListener('close', function () {
      img.removeAttribute('src');
      if (opener) opener.focus();
    });
  }
})();
