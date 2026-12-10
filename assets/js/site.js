/* Public site behaviour: language, mobile nav, copy, reveal, indicator, lightbox.
   Everything binds after render.js has inserted the page (event: site:ready). */
(function () {
  'use strict';

  var LANG_KEY = 'hk_site_language';
  var html = document.documentElement;

  function applyLang(lang) {
    if (lang !== 'ko' && lang !== 'en') lang = 'ko';
    html.setAttribute('data-lang', lang);
    html.setAttribute('lang', lang);
    document.querySelectorAll('.mag-lang button[data-lang-value]').forEach(function (btn) {
      btn.setAttribute('aria-current', btn.getAttribute('data-lang-value') === lang ? 'true' : 'false');
    });
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }

  function initialLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'ko' || q === 'en') return q;
    } catch (e) {}
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === 'ko' || saved === 'en') return saved;
    } catch (e) {}
    return ((navigator.language || '').toLowerCase().indexOf('en') === 0) ? 'en' : 'ko';
  }
  applyLang(initialLang());

  /* copy email — delegated, works for both cards */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    e.preventDefault();
    var text = btn.getAttribute('data-copy');
    var done = function () {
      btn.classList.add('is-copied');
      var toast = document.getElementById('contact-toast') || document.getElementById('closing-toast');
      if (toast) {
        toast.classList.add('is-visible');
        setTimeout(function () { toast.classList.remove('is-visible'); }, 1600);
      }
      setTimeout(function () { btn.classList.remove('is-copied'); }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else { done(); }
  });

  /* contact modal */
  document.addEventListener('click', function (e) {
    var modal = document.getElementById('contact-modal');
    if (!modal) return;
    if (e.target.closest('[data-modal-open="contact-modal"]')) {
      e.preventDefault();
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      return;
    }
    if (e.target.closest('[data-modal-close]')) {
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  });
  document.addEventListener('keydown', function (e) {
    var modal = document.getElementById('contact-modal');
    if (!modal || modal.getAttribute('aria-hidden') !== 'false') return;
    if (e.key === 'Escape') {
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  });

  function afterRender() {
    /* sync the pill with the language already applied */
    applyLang(html.getAttribute('data-lang') || 'ko');

    /* header: language pill + mobile nav */
    document.querySelectorAll('.mag-lang').forEach(function (group) {
      group.onclick = function (e) {
        var btn = e.target.closest('button[data-lang-value]');
        if (btn) applyLang(btn.getAttribute('data-lang-value'));
      };
    });
    (function () {
      var toggle = document.querySelector('[data-nav-toggle]');
      var nav = document.querySelector('.mag-header__nav');
      if (!toggle || !nav) return;
      toggle.onclick = function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      document.addEventListener('click', function (e) {
        if (nav.classList.contains('is-open') &&
            !e.target.closest('.mag-header__nav') &&
            !e.target.closest('[data-nav-toggle]')) {
          nav.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    })();

    /* reveal */
    (function () {
      var items = document.querySelectorAll('.reveal:not(.is-visible)');
      if (!items.length) return;
      if (!('IntersectionObserver' in window)) {
        items.forEach(function (el) { el.classList.add('is-visible'); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      items.forEach(function (el) { io.observe(el); });
    })();

    /* indicator */
    (function () {
      var dots = Array.prototype.slice.call(document.querySelectorAll('.indicator__dot'));
      if (!dots.length) return;
      var targets = [];
      dots.forEach(function (dot) {
        var t = document.getElementById(dot.getAttribute('data-target'));
        if (t) targets.push({ dot: dot, el: t });
      });
      function update() {
        var y = window.scrollY + window.innerHeight * 0.35;
        var active = 0;
        targets.forEach(function (t, i) { if (t.el.offsetTop <= y) active = i; });
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === active); });
      }
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    })();

    /* layout A floating pill index */
    (function () {
      var links = Array.prototype.slice.call(document.querySelectorAll('.a-float__sections a[data-target]'));
      if (!links.length) return;
      var pairs = [];
      links.forEach(function (a) {
        var t = document.getElementById(a.getAttribute('data-target'));
        if (t) pairs.push({ link: a, section: t });
      });
      if (!pairs.length) return;
      function update() {
        var y = window.scrollY + window.innerHeight * 0.35;
        var active = 0;
        pairs.forEach(function (p, i) { if (p.section.offsetTop <= y) active = i; });
        pairs.forEach(function (p, i) { p.link.classList.toggle('is-active', i === active); });
      }
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    })();

    /* lightbox */
    (function () {
      var box = document.getElementById('lightbox');
      if (!box) return;
      var img = box.querySelector('.case__lightbox-img');
      var prev = box.querySelector('.case__lightbox-nav--prev');
      var next = box.querySelector('.case__lightbox-nav--next');
      var close = box.querySelector('.case__lightbox-close');
      var group = [], idx = 0;
      function paint() {
        var item = group[idx];
        if (!item) return;
        img.hidden = false; img.src = item.src; img.alt = item.alt || '';
        var multi = group.length > 1;
        if (prev) prev.hidden = !multi;
        if (next) next.hidden = !multi;
      }
      function open(items, i) { group = items; idx = i; box.hidden = false; document.body.style.overflow = 'hidden'; paint(); }
      function closeBox() { box.hidden = true; document.body.style.overflow = ''; img.removeAttribute('src'); }
      document.querySelectorAll('.case__photo-grid li[data-full]').forEach(function (cell) {
        cell.addEventListener('click', function () {
          var list = Array.prototype.slice.call(cell.parentNode.querySelectorAll('li[data-full]'));
          var items = list.map(function (n) {
            var im = n.querySelector('img');
            return { src: n.getAttribute('data-full'), alt: im ? im.alt : '' };
          });
          open(items, list.indexOf(cell));
        });
      });
      if (prev) prev.addEventListener('click', function () { idx = (idx - 1 + group.length) % group.length; paint(); });
      if (next) next.addEventListener('click', function () { idx = (idx + 1) % group.length; paint(); });
      if (close) close.addEventListener('click', closeBox);
      box.addEventListener('click', function (e) { if (e.target === box) closeBox(); });
      document.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'Escape') closeBox();
        if (e.key === 'ArrowLeft' && prev) prev.click();
        if (e.key === 'ArrowRight' && next) next.click();
      });
    })();
  }

  document.addEventListener('site:ready', afterRender);
})();
