/* Renders every page from assets/data/content.json.
   public  : bilingual markup, both languages in the DOM (CSS toggles them)
   editing : one language, every value carries data-edit="<json path>" */
(function () {
  'use strict';

  var OPT = { lang: 'ko', edit: false };
  var DATA = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function raw(s) { return s == null ? '' : String(s); }
  function has(v) { return v != null && String(v).trim() !== ''; }

  function T(kp, ep, kv, ev, o) {
    o = o || {};
    var tag = o.tag || 'span';
    var cls = o.cls ? ' class="' + o.cls + '"' : '';
    var extra = o.attr ? ' ' + o.attr : '';
    if (OPT.edit) {
      var useEn = OPT.lang === 'en' && has(ev);
      var p = useEn ? ep : kp;
      return '<' + tag + cls + extra + ' data-edit="' + esc(p) + '" contenteditable="true" spellcheck="false">' +
        raw(useEn ? ev : kv) + '</' + tag + '>';
    }
    return '<' + tag + cls + extra + ' data-lang-ko>' + raw(kv) + '</' + tag + '>' +
           '<' + tag + cls + extra + ' data-lang-en>' + raw(ev) + '</' + tag + '>';
  }

  /* UI label from content.ui */
  function U(key, o) {
    var u = (DATA.ui && DATA.ui[key]) || { ko: '', en: '' };
    return T('ui.' + key + '.ko', 'ui.' + key + '.en', u.ko, u.en, o);
  }

  function Litems(kpBase, epBase, koArr, enArr, tag, cls) {
    tag = tag || 'li';
    var out = '';
    var n = Math.max((koArr || []).length, (enArr || []).length);
    for (var i = 0; i < n; i++) {
      if (OPT.edit) {
        var useEn = OPT.lang === 'en' && (enArr || [])[i] != null;
        out += '<' + tag + (cls ? ' class="' + cls + '"' : '') + ' data-edit="' + esc(useEn ? epBase + '.' + i : kpBase + '.' + i) +
               '" contenteditable="true" spellcheck="false">' + raw(useEn ? enArr[i] : (koArr || [])[i]) + '</' + tag + '>';
      } else {
        if ((koArr || [])[i] != null) out += '<' + tag + (cls ? ' class="' + cls + '"' : '') + ' data-lang-ko>' + raw(koArr[i]) + '</' + tag + '>';
        if ((enArr || [])[i] != null) out += '<' + tag + (cls ? ' class="' + cls + '"' : '') + ' data-lang-en>' + raw(enArr[i]) + '</' + tag + '>';
      }
    }
    return out;
  }

  function dot(line) {
    var s = raw(line).trim();
    if (!s) return '';
    if (s.charAt(s.length - 1) === '.') return s.slice(0, -1) + '<span class="accent">.</span>';
    return s + '<span class="accent">.</span>';
  }

  function tools(path) {
    if (!OPT.edit) return '';
    return '<div class="ed-tools" data-row="' + esc(path) + '">' +
      '<button type="button" data-act="up" title="위로">↑</button>' +
      '<button type="button" data-act="down" title="아래로">↓</button>' +
      '<button type="button" data-act="add" title="이 목록에 추가">+</button>' +
      '<button type="button" data-act="del" title="삭제">삭제</button></div>';
  }
  function addBlock(path, label) {
    if (!OPT.edit) return '';
    return '<button type="button" class="ed-add" data-addrow="' + esc(path) + '">+ ' + esc(label) + ' 추가</button>';
  }
  function img(path, src, alt, cls) {
    var a = ' src="' + esc(src) + '" alt="' + esc(alt || '') + '"';
    if (cls) a += ' class="' + cls + '"';
    if (OPT.edit) a += ' data-img="' + esc(path) + '"';
    else a += ' loading="lazy"';
    return '<img' + a + '>';
  }
  function imgBar(path, label) {
    if (!OPT.edit) return '';
    return '<div class="ed-imgbar"><button type="button" data-img="' + esc(path) + '">' + esc(label || '사진 교체') + '</button></div>';
  }

  /* ───────── header / footer ───────── */
  function header(c, page) {
    var nav = [['index.html', 'nav_home', 'home'], ['resume.html', 'nav_resume', 'resume'],
               ['career.html', 'nav_career', 'career'], ['portfolio.html', 'nav_portfolio', 'portfolio']];
    return '<header class="mag-header" role="banner">' +
      '<div class="mag-header__brand"><a href="index.html" aria-label="홈"><span class="dot" aria-hidden="true">●</span></a></div>' +
      '<nav class="mag-header__nav" aria-label="주요 메뉴">' +
        nav.map(function (n) {
          return '<a href="' + n[0] + '"' + (n[2] === page ? ' aria-current="true"' : '') + '>' + U(n[1]) + '</a>';
        }).join('') +
      '</nav>' +
      '<button type="button" class="mag-header__toggle" data-nav-toggle aria-label="메뉴 열기" aria-expanded="false">' +
        '<span class="mag-header__toggle-icon" aria-hidden="true"></span></button>' +
      '<div class="mag-lang" data-lang-toggle role="group" aria-label="언어 / Language">' +
        '<button type="button" data-lang-value="ko" aria-current="true">KO</button>' +
        '<span class="sep">|</span>' +
        '<button type="button" data-lang-value="en" aria-current="false">EN</button></div>' +
      '</header>';
  }

  function footer(c) {
    return '<footer class="mag-footer" role="contentinfo">' +
      '<span>' + U('footer_left') + '</span><span>' + U('footer_right') + '</span></footer>';
  }

  /* ───────── rail (Layout B) ───────── */
  function rail(c, page) {
    var m = c.meta;
    var nums = ((c.resume && c.resume.numbers) || []).slice(0, 3);
    var nav = [['index.html', 'nav_home', 'home'], ['resume.html', 'nav_resume', 'resume'],
               ['career.html', 'nav_career', 'career'], ['portfolio.html', 'nav_portfolio', 'portfolio']];
    return '<aside class="rail" aria-label="프로필"><div class="rail__inner">' +
      '<div class="rail__top"><span class="rail__dot" aria-hidden="true">●</span>' +
        '<p class="rail__name">' + T('meta.name_ko', 'meta.name_en', m.name_ko, m.name_en) + ' <span>' + T('meta.name_en', 'meta.name_en', m.name_en, m.name_en) + '</span></p>' +
        '<p class="rail__role">' + T('meta.role', 'meta.role', m.role, m.role) + '</p></div>' +
      '<nav class="rail__nav" aria-label="주요 메뉴">' + nav.map(function (n) {
        return '<a href="' + n[0] + '"' + (n[2] === page ? ' aria-current="true"' : '') + '>' + U(n[1]) + '</a>';
      }).join('') + '</nav>' +
      '<dl class="rail__stats">' + nums.map(function (n, i) {
        return '<div><dt>' + T('resume.numbers.' + i + '.value_ko', 'resume.numbers.' + i + '.value_en', n.value_ko, n.value_en) + '</dt>' +
          '<dd>' + T('resume.numbers.' + i + '.label_ko', 'resume.numbers.' + i + '.label_en', n.label_ko, n.label_en) + '</dd></div>';
      }).join('') + '</dl>' +
      '<div class="rail__contact">' +
        '<a href="mailto:' + esc(m.email) + '">' + T('meta.email', 'meta.email', m.email, m.email) + '</a>' +
        '<a href="tel:' + esc(m.phone_link) + '">' + T('meta.phone', 'meta.phone', m.phone, m.phone) + '</a>' +
        '<span>' + T('meta.location_ko', 'meta.location_en', m.location_ko, m.location_en) + '</span></div>' +
      '</div></aside>';
  }

  function coverPortrait(c) {
    if (OPT.edit) {
      return '<div class="cover__portrait ed-photo">' + img('home.intro.portrait', c.home.intro.portrait, c.meta.name_ko + ' 프로필 사진') +
        imgBar('home.intro.portrait', '프로필 사진 교체') + '</div>';
    }
    return '<div class="cover__portrait"><img src="' + esc(c.home.intro.portrait) + '" alt="' + esc(c.meta.name_ko) + ' 프로필 사진"></div>';
  }

  /* ───────── HOME ───────── */
  function home(c) {
    var m = c.meta, h = c.home;

    var lines = '';
    (h.cover.lines_ko || []).forEach(function (t, i) {
      if (OPT.edit) {
        var useEn = OPT.lang === 'en' && (h.cover.lines_en || [])[i];
        lines += '<span class="line" data-edit="' + esc(useEn ? 'home.cover.lines_en.' + i : 'home.cover.lines_ko.' + i) +
                 '" contenteditable="true" spellcheck="false">' + raw(useEn ? h.cover.lines_en[i] : t) + '</span>';
      } else {
        lines += '<span class="line" data-lang-ko>' + dot(t) + '</span>' +
                 '<span class="line" data-lang-en>' + dot((h.cover.lines_en || [])[i] || '') + '</span>';
      }
    });

    var proof = (h.cover.proof_ko || []).map(function (t, i) {
      return '<li>' + T('home.cover.proof_ko.' + i, 'home.cover.proof_en.' + i, t, (h.cover.proof_en || [])[i]) + '</li>';
    }).join('');

    var cover = '<section class="cover" aria-labelledby="cover-title">' +
      '<span class="cover__side">' + U('side_cover') + '</span>' +
      '<span class="cover__page-num">' + U('num_home') + '</span>' +
      '<hr class="cover__line cover__line--top" aria-hidden="true">' +
      '<div class="cover__title-wrap"><span class="num" aria-hidden="true">N°01</span>' +
      '<h1 class="cover__title" id="cover-title">' + lines + '</h1></div>' +
      '<p class="cover__sub">' + T('home.cover.sub_ko', 'home.cover.sub_en', h.cover.sub_ko, h.cover.sub_en) + '</p>' +
      '<ul class="cover__proof" aria-label="핵심 지표">' + proof + '</ul>' +
      '<div class="cover__brands" aria-label="Companies">' + T('home.cover.brands', 'home.cover.brands', h.cover.brands, h.cover.brands) + '</div>' +
      '<hr class="cover__line cover__line--bottom" aria-hidden="true">' +
      '<div class="cover__bottom"><div class="cover__byline">' +
        '<span class="label">' + T('home.cover.byline_label', 'home.cover.byline_label', h.cover.byline_label || m.role, h.cover.byline_label || m.role) + '</span>' +
        '<span class="name">' + T('meta.name_ko', 'meta.name_en', m.name_ko, m.name_en) + ' · ' + T('meta.name_en', 'meta.name_en', m.name_en, m.name_en) + '</span>' +
      '</div><dl class="cover__contacts">' +
        '<dt>' + U('label_email') + '</dt><dd><a href="mailto:' + esc(m.email) + '">' + T('meta.email', 'meta.email', m.email, m.email) + '</a></dd>' +
        '<dt>' + U('label_phone') + '</dt><dd><a href="tel:' + esc(m.phone_link) + '">' + T('meta.phone', 'meta.phone', m.phone, m.phone) + '</a></dd>' +
        '<dt>' + U('label_portfolio') + '</dt><dd><a href="portfolio.html">' + T('meta.domain', 'meta.domain', m.domain, m.domain) + '/portfolio ↗</a></dd>' +
        '<dt>' + U('label_based') + '</dt><dd>' + T('meta.location_ko', 'meta.location_en', m.location_ko, m.location_en) + '</dd>' +
      '</dl></div></section>';

    var introBody = OPT.edit
      ? '<div class="intro__body">' + Litems('home.intro.body_ko', 'home.intro.body_en', h.intro.body_ko, h.intro.body_en, 'p') +
        '<p class="land">' + T('home.intro.land_ko', 'home.intro.land_en', h.intro.land_ko, h.intro.land_en) + '</p></div>'
      : '<div class="intro__body" data-lang-ko>' + (h.intro.body_ko || []).map(function (t) { return '<p>' + raw(t) + '</p>'; }).join('') +
        '<p class="land">' + raw(h.intro.land_ko) + '</p></div>' +
        '<div class="intro__body" data-lang-en>' + (h.intro.body_en || []).map(function (t) { return '<p>' + raw(t) + '</p>'; }).join('') +
        '<p class="land">' + raw(h.intro.land_en) + '</p></div>';

    var intro = '<section class="intro" id="intro">' +
      '<span class="cover__side">' + U('side_intro') + '</span>' +
      '<hr class="cover__line cover__line--top" aria-hidden="true">' +
      '<div class="cover__title-wrap"><span class="num" aria-hidden="true">02</span>' +
      '<h2 class="intro__title">' + raw(h.intro.title) + '<span class="accent">.</span></h2></div>' +
      '<div class="intro__grid"><div class="intro__portrait ed-photo">' +
        img('home.intro.portrait', h.intro.portrait, m.name_ko + ' 프로필 사진') + imgBar('home.intro.portrait', '프로필 사진 교체') +
      '</div><div class="intro__text">' +
        '<h3 class="intro__name">' + T('home.intro.name_ko', 'home.intro.name_en', h.intro.name_ko, h.intro.name_en) + '<span class="accent">.</span></h3>' +
        '<p class="intro__role">' + T('home.intro.role', 'home.intro.role', h.intro.role, h.intro.role) + '</p>' +
        introBody + '</div></div></section>';

    var toc = '<section class="toc"><span class="cover__side">' + U('side_contents') + '</span>' +
      '<h2 class="sr-only">Table of Contents</h2><ol class="toc__menu" role="list">' +
      (h.toc || []).map(function (t, i) {
        var attrs = t.modal ? ' href="#contact" data-modal-open="contact-modal"' : ' href="' + esc(t.href) + '"';
        return '<a class="toc__menu-item"' + attrs + ' role="listitem">' +
          '<span class="toc__menu-num">' + esc(t.num) + '</span>' +
          '<span class="toc__menu-title">' + esc(t.title) + '<span class="accent">.</span></span>' +
          '<span class="toc__menu-arrow" aria-hidden="true">↗</span></a>';
      }).join('') + '</ol></section>';

    var modal = '<div class="contact-modal" id="contact-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title">' +
      '<div class="contact-modal__overlay" data-modal-close></div><div class="contact-modal__inner">' +
      '<button type="button" class="contact-modal__close" data-modal-close aria-label="Close">✕</button>' +
      '<div class="contact-card"><div class="contact-card__topline">' +
        '<span id="contact-modal-title">' + U('contact_card') + '</span><span>' + U('contact_no') + '</span></div>' +
      '<div class="contact-card__grid">' +
        '<div class="contact-card__cell"><div class="contact-card__label">' + U('lbl_name') + '</div>' +
          '<div class="contact-card__value">' + T('meta.name_ko', 'meta.name_en', m.name_ko, m.name_en) + ' <span class="contact-card__sub">· ' + T('meta.name_en', 'meta.name_en', m.name_en, m.name_en) + '</span></div></div>' +
        '<div class="contact-card__cell"><div class="contact-card__label">' + U('lbl_title') + '</div>' +
          '<div class="contact-card__value">' + T('meta.role', 'meta.role', m.role, m.role) + '</div></div>' +
        '<div class="contact-card__cell"><div class="contact-card__label">' + U('lbl_based') + '</div>' +
          '<div class="contact-card__value">' + T('meta.location_ko', 'meta.location_en', m.location_ko, m.location_en) + '</div></div>' +
        '<div class="contact-card__cell"><div class="contact-card__label">' + U('lbl_status') + '</div>' +
          '<div class="contact-card__value"><span class="contact-card__pulse"></span>' + T('home.contact.status_ko', 'home.contact.status_en', h.contact.status_ko, h.contact.status_en) + '</div></div>' +
        '<div class="contact-card__cell contact-card__cell--full"><div class="contact-card__label">' + U('lbl_email') + '</div>' +
          '<div class="contact-card__email-row"><span class="contact-card__value contact-card__email" id="contact-email">' + T('meta.email', 'meta.email', m.email, m.email) + '</span>' +
          '<button type="button" class="contact-card__copy" data-copy="' + esc(m.email) + '">' +
            '<span class="contact-card__copy-default">' + U('copy') + '</span>' +
            '<span class="contact-card__copy-done">' + U('copied') + '</span></button></div></div>' +
        '<div class="contact-card__cell contact-card__cell--full"><div class="contact-card__label">' + U('lbl_phone') + '</div>' +
          '<div class="contact-card__value"><a class="contact-card__link" href="tel:' + esc(m.phone_link) + '">' + T('meta.phone', 'meta.phone', m.phone, m.phone) + '</a></div></div>' +
      '</div></div></div>' +
      '<div class="contact-toast" id="contact-toast" aria-live="polite">' + U('email_copied') + '</div></div>';

    return cover + coverPortrait(c) + '<div class="divider"></div>' + intro + toc + modal;
  }

  /* ───────── shared cover ───────── */
  function cover(c, num, sideKey, numKey, titleKey) {
    var m = c.meta;
    return '<section class="cover" aria-labelledby="cover-title">' +
      '<span class="cover__side">' + U(sideKey) + '</span>' +
      '<span class="cover__page-num">' + U(numKey) + '</span>' +
      '<hr class="cover__line cover__line--top" aria-hidden="true">' +
      '<div class="cover__title-wrap"><span class="num" aria-hidden="true">N°' + esc(num) + '</span>' +
      '<h1 class="cover__title" id="cover-title">' + U(titleKey) + '<span class="accent">.</span></h1></div>' +
      '<hr class="cover__line cover__line--bottom" aria-hidden="true">' +
      '<div class="cover__bottom"><div class="cover__byline">' +
        '<span class="label">' + esc(m.role) + '</span>' +
        '<span class="name">' + esc(m.name_ko) + ' · ' + esc(m.name_en) + '</span></div>' +
      '<dl class="cover__contacts">' +
        '<dt>' + U('label_email') + '</dt><dd><a href="mailto:' + esc(m.email) + '">' + T('meta.email', 'meta.email', m.email, m.email) + '</a></dd>' +
        '<dt>' + U('label_phone') + '</dt><dd><a href="tel:' + esc(m.phone_link) + '">' + T('meta.phone', 'meta.phone', m.phone, m.phone) + '</a></dd>' +
        '<dt>' + U('label_portfolio') + '</dt><dd><a href="portfolio.html">' + T('meta.domain', 'meta.domain', m.domain, m.domain) + '/portfolio ↗</a></dd>' +
        '<dt>' + U('label_based') + '</dt><dd>' + T('meta.location_ko', 'meta.location_en', m.location_ko, m.location_en) + '</dd>' +
      '</dl></div></section>';
  }

  function sectionHead(num, secKey, topKey) {
    return '<div class="mag-section__topline"><span><span class="accent">' + esc(num) + '</span> / ' + U('index_word') +
      ' — ' + U(secKey) + '</span><span>' + U(topKey) + '</span></div><hr class="mag-section__line">' +
      '<div class="mag-section__head"><span class="num" aria-hidden="true">N°' + esc(num) + '</span>' +
      '<h2 class="mag-section__title">' + U(secKey) + '<span class="accent">.</span></h2></div>';
  }

  /* ───────── RESUME ───────── */
  function resume(c) {
    var r = c.resume;

    var profile = '<section class="mag-section" id="profile">' + sectionHead('01', 'sec_profile', 'top_resume') +
      '<div class="section-body"><div class="profile-wrap">' +
      '<p class="profile-hook">' + T('resume.profile.hook_ko', 'resume.profile.hook_en', r.profile.hook_ko, r.profile.hook_en) + '</p>' +
      '<div class="profile-body">' + (OPT.edit
        ? Litems('resume.profile.body_ko', 'resume.profile.body_en', r.profile.body_ko, r.profile.body_en, 'p')
        : '<div data-lang-ko>' + (r.profile.body_ko || []).map(function (t) { return '<p>' + raw(t) + '</p>'; }).join('') + '</div>' +
          '<div data-lang-en>' + (r.profile.body_en || []).map(function (t) { return '<p>' + raw(t) + '</p>'; }).join('') + '</div>') +
      '</div></div></div></section>';

    var brands = '<section class="mag-section" id="brands">' + sectionHead('02', 'sec_brands', 'top_resume') +
      '<div class="section-body"><div class="brands-grid">' +
      (r.brands || []).map(function (b, i) {
        var p = 'resume.brands.' + i;
        return '<div class="brand-card ed-block" data-block="' + esc(p) + '">' + tools(p) +
          '<div class="brand-card__logo"><span class="brand-mark' + (b.mark_style === 'ko' ? ' brand-mark--ko' : '') + '">' + raw(b.mark) + '</span></div>' +
          '<div class="brand-card__name">' + T(p + '.name', p + '.name', b.name, b.name) + '<span class="arrow">·</span>' + T(p + '.name_sub', p + '.name_sub', b.name_sub, b.name_sub) + '</div>' +
          '<div class="brand-card__period">' + T(p + '.period_ko', p + '.period_en', b.period_ko, b.period_en) + '</div>' +
          '<div class="brand-card__projects">' + T(p + '.projects_ko', p + '.projects_en', b.projects_ko, b.projects_en) + '</div>' +
          '<div class="brand-card__award">' + T(p + '.note', p + '.note', b.note, b.note) + '</div></div>';
      }).join('') + '</div>' + addBlock('resume.brands', '브랜드 카드') + '</div></section>';

    var numbers = '<section class="mag-section" id="numbers">' + sectionHead('03', 'sec_numbers', 'top_resume') +
      '<div class="section-body"><div class="stat-grid stat-grid-3">' +
      (r.numbers || []).map(function (n, i) {
        var p = 'resume.numbers.' + i;
        return '<div class="stat-cell ed-block" data-block="' + esc(p) + '">' + tools(p) +
          '<div class="stat-num">' + T(p + '.value_ko', p + '.value_en', n.value_ko, n.value_en) + '</div>' +
          '<div class="stat-label">' + T(p + '.label_ko', p + '.label_en', n.label_ko, n.label_en) + '</div></div>';
      }).join('') + '</div>' + addBlock('resume.numbers', '숫자') + '</div></section>';

    var strengths = '<section class="mag-section" id="strengths">' + sectionHead('04', 'sec_strengths', 'top_resume') +
      '<div class="section-body"><div class="strengths-list">' +
      (r.strengths || []).map(function (s, i) {
        var p = 'resume.strengths.' + i;
        return '<div class="strength ed-block" data-block="' + esc(p) + '">' + tools(p) +
          '<div class="strength-num">' + String(i + 1).padStart(2, '0') + '</div><div>' +
          '<h3 class="strength-head">' + T(p + '.head', p + '.head', s.head, s.head) + '</h3>' +
          '<p class="strength-desc">' + T(p + '.desc_ko', p + '.desc_en', s.desc_ko, s.desc_en) + '</p></div></div>';
      }).join('') + '</div>' + addBlock('resume.strengths', '강점') + '</div></section>';

    var jobs = '<section class="mag-section" id="experience">' + sectionHead('05', 'sec_experience', 'top_resume') +
      '<div class="section-body">' + (r.jobs || []).map(function (j, i) {
        var p = 'resume.jobs.' + i;
        function row(lk, le, koKey, enKey, cls) {
          var koList = j[koKey], enList = j[enKey];
          if ((!koList || !koList.length) && (!enList || !enList.length) && !OPT.edit) return '';
          return '<div class="edu-item"><div class="meta">' + T('', '', lk, le) + '</div><div><ul class="bullets ' + (cls || '') + '" style="margin:0;">' +
            Litems(p + '.' + koKey, p + '.' + enKey, koList, enList) + '</ul></div></div>';
        }
        return '<div class="job ed-block" data-block="' + esc(p) + '" style="grid-template-columns:1fr;">' + tools(p) + '<div>' +
          '<h3 class="company">' + esc(j.company) + '<span class="accent">.</span></h3>' +
          '<div class="edu-item"><div class="meta">' + U('job_period') + '</div><div><p class="role-ko" style="margin:0;">' + T(p + '.period_ko', p + '.period_en', j.period_ko, j.period_en) + '</p></div></div>' +
          '<div class="edu-item"><div class="meta">' + U('job_company') + '</div><div><p class="role-ko" style="margin:0;">' + T(p + '.company_ko', p + '.company_en', j.company_ko, j.company_en) + '</p></div></div>' +
          '<div class="edu-item"><div class="meta">' + U('job_role') + '</div><div><p class="role-ko" style="margin:0;">' + T(p + '.role_ko', p + '.role_en', j.role_ko, j.role_en) + '</p></div></div>' +
          row('', '', 'duties_ko', 'duties_en', 'bullets--duty').replace('<div class="meta"></div>', '<div class="meta">' + U('job_duties') + '</div>') +
          row('', '', 'results_ko', 'results_en', 'bullets--result').replace('<div class="meta"></div>', '<div class="meta">' + U('job_results') + '</div>') +
          (((j.chips_ko && j.chips_ko.length) || (j.chips_en && j.chips_en.length) || OPT.edit) ?
            '<div class="edu-item"><div class="meta">' + U('job_skills') + '</div><div><ul class="skill-chips">' +
            Litems(p + '.chips_ko', p + '.chips_en', j.chips_ko, j.chips_en) + '</ul></div></div>' : '') +
          '</div></div>';
      }).join('') + addBlock('resume.jobs', '경력') + '</div></section>';

    var edu = '<section class="mag-section" id="education">' + sectionHead('06', 'sec_education', 'top_resume') +
      '<div class="section-body"><div>' + (r.education || []).map(function (e, i) {
        var p = 'resume.education.' + i;
        return '<div class="edu-item ed-block" data-block="' + esc(p) + '">' + tools(p) +
          '<div class="meta">' + T(p + '.meta', p + '.meta', e.meta, e.meta) + '</div><div>' +
          '<p class="edu-school">' + T(p + '.title_ko', p + '.title_en', e.title_ko, e.title_en) + '</p>' +
          '<p class="edu-major">' + T(p + '.sub_ko', p + '.sub_en', e.sub_ko, e.sub_en) + '</p></div></div>';
      }).join('') + '</div>' + addBlock('resume.education', '학력') + '</div></section>';

    var certs = '<section class="mag-section" id="more">' + sectionHead('07', 'sec_more', 'top_resume') +
      '<div class="section-body"><div>' + (r.certs || []).map(function (x, i) {
        var p = 'resume.certs.' + i;
        return '<div class="lang-item ed-block" data-block="' + esc(p) + '">' + tools(p) +
          '<div class="meta">' + T(p + '.meta', p + '.meta', x.meta, x.meta) + '</div><div>' +
          '<p class="lang-name">' + T(p + '.name_ko', p + '.name_en', x.name_ko, x.name_en) + '</p>' +
          (has(x.sub) ? '<p class="lang-level">' + T(p + '.sub', p + '.sub', x.sub, x.sub) + '</p>' : '') + '</div></div>';
      }).join('') + '</div>' + addBlock('resume.certs', '자격·관심') + '</div></section>';

    var next = '<aside class="next-step" aria-labelledby="next-step-label">' +
      '<p id="next-step-label" class="next-step__label">' + U('want_more') + '</p>' +
      '<p class="next-step__copy">' + T('resume.next.copy_ko', 'resume.next.copy_en', r.next.copy_ko, r.next.copy_en) + '</p>' +
      '<div class="next-step__ctas">' +
        '<a class="btn btn--primary" href="career.html"><span>→</span> ' + U('btn_career') + '</a>' +
        '<a class="btn btn--primary" href="portfolio.html"><span>→</span> ' + U('btn_portfolio') + '</a>' +
        '<a class="btn btn--tertiary" href="index.html"><span>←</span> ' + U('btn_home') + '</a>' +
      '</div></aside>';

    return cover(c, '02', 'side_resume', 'num_resume', 'nav_resume') +
      '<div class="divider"></div>' + profile + '<div class="divider"></div>' + brands +
      '<div class="divider"></div>' + numbers + '<div class="divider"></div>' + strengths +
      '<div class="divider"></div>' + jobs + '<div class="divider"></div>' + edu +
      '<div class="divider"></div>' + certs + next;
  }

  /* ───────── CAREER ───────── */
  function project(p, path) {
    function row(keyBase, labelKey) {
      var koList = p[keyBase + '_ko'], enList = p[keyBase + '_en'];
      if ((!koList || !koList.length) && (!enList || !enList.length) && !OPT.edit) return '';
      return '<div class="edu-item"><div class="meta">' + U(labelKey) + '</div><div>' +
        '<ul class="bullets">' + Litems(path + '.' + keyBase + '_ko', path + '.' + keyBase + '_en', koList, enList) + '</ul></div></div>';
    }
    return '<div class="subproj ed-block" data-block="' + esc(path) + '">' + tools(path) +
      '<div class="subproj-head"><h4 class="subproj-title">' + T(path + '.title_ko', path + '.title_en', p.title_ko, p.title_en) + '</h4></div>' +
      ((has(p.date_ko) || has(p.date_en) || OPT.edit) ?
        '<p class="subproj-date">' + T(path + '.date_ko', path + '.date_en', p.date_ko, p.date_en) + '</p>' : '') +
      row('mission', 'proj_mission') + row('exec', 'proj_exec') + row('own', 'proj_own') + row('result', 'proj_result') +
      '</div>';
  }

  function career(c) {
    var k = c.career, hl = k.highlights;

    var content = (hl.content_ko || []).map(function (it, i) {
      var en = (hl.content_en || [])[i] || { text: '', subs: [] };
      if (OPT.edit) {
        var useEn = OPT.lang === 'en';
        var p = useEn ? 'career.highlights.content_en.' + i : 'career.highlights.content_ko.' + i;
        var item = useEn ? en : it;
        var subs = (item.subs || []).map(function (s, j) {
          return '<li data-edit="' + esc(p + '.subs.' + j) + '" contenteditable="true" spellcheck="false">' + raw(s) + '</li>';
        }).join('');
        return '<li data-edit="' + esc(p + '.text') + '" contenteditable="true" spellcheck="false">' + raw(item.text) +
          (subs ? '<ul class="bullets">' + subs + '</ul>' : '') + '</li>';
      }
      return '<li data-lang-ko>' + raw(it.text) + ((it.subs && it.subs.length) ? '<ul class="bullets">' + it.subs.map(function (s) { return '<li>' + raw(s) + '</li>'; }).join('') + '</ul>' : '') + '</li>' +
        '<li data-lang-en>' + raw(en.text) + ((en.subs && en.subs.length) ? '<ul class="bullets">' + en.subs.map(function (s) { return '<li>' + raw(s) + '</li>'; }).join('') + '</ul>' : '') + '</li>';
    }).join('');

    var highlights = '<section class="mag-section" id="highlights">' + sectionHead('01', 'sec_highlights', 'top_career') +
      '<div class="section-body"><div class="block-label">' + U('sec_highlights') + '</div>' +
      '<ul class="bullets bullets--lead ed-block" data-block="career.highlights.content_ko">' + tools('career.highlights.content_ko') + content + '</ul>' +
      '<hr class="group-line">' +
      '<div class="block-label">' + U('label_results') + '</div>' +
      '<ul class="bullets bullets--lead">' + Litems('career.highlights.results_ko', 'career.highlights.results_en', hl.results_ko, hl.results_en) + '</ul>' +
      '</div></section>';

    var overview = '<section class="mag-section" id="overview">' + sectionHead('02', 'sec_company', 'top_career') +
      '<div class="section-body">' + (k.overview || []).map(function (o, i) {
        var p = 'career.overview.' + i;
        return '<div class="edu-item ed-block" data-block="' + esc(p) + '">' + tools(p) +
          '<div class="meta">' + T(p + '.period_ko', p + '.period_en', o.period_ko, o.period_en) + '</div><div>' +
          '<p class="edu-school">' + T(p + '.name', p + '.name', o.name, o.name) + '</p>' +
          '<ul class="bullets" style="margin-top:0.75rem;">' + Litems(p + '.bullets_ko', p + '.bullets_en', o.bullets_ko, o.bullets_en) + '</ul>' +
          '</div></div>';
      }).join('') + addBlock('career.overview', '회사') + '</div></section>';

    var companies = '<section class="mag-section" id="detail">' + sectionHead('03', 'sec_detail', 'top_career') +
      '<div class="section-body">' + (k.companies || []).map(function (co, ci) {
        var cp = 'career.companies.' + ci;
        var inner = '';
        (co.phases || []).forEach(function (ph, pi) {
          var php = cp + '.phases.' + pi;
          inner += '<div class="phase-head ed-block" data-block="' + esc(php) + '">' + tools(php) +
            '<span class="phase-head__name">' + T(php + '.name_ko', php + '.name_en', ph.name_ko, ph.name_en) + '</span>' +
            '<span class="phase-head__date">' + T(php + '.date', php + '.date', ph.date, ph.date) + '</span></div>';
          (ph.projects || []).forEach(function (pr, ri) { inner += project(pr, php + '.projects.' + ri); });
          inner += addBlock(php + '.projects', '프로젝트');
        });
        (co.projects || []).forEach(function (pr, ri) { inner += project(pr, cp + '.projects.' + ri); });
        inner += addBlock(cp + '.projects', '프로젝트');
        return '<div class="company-block ed-block" id="' + esc(co.anchor) + '" data-block="' + esc(cp) + '">' + tools(cp) +
          '<h3 class="company-head">' + T(cp + '.name', cp + '.name', co.name, co.name) + '<span class="accent">.</span></h3>' +
          '<p class="role">' + T(cp + '.role_ko', cp + '.role_en', co.role_ko, co.role_en) + '</p>' + inner + '</div>';
      }).join('') + addBlock('career.companies', '회사') + '</div></section>';

    var next = '<aside class="next-step" aria-labelledby="next-step-label">' +
      '<p id="next-step-label" class="next-step__label">' + U('want_more') + '</p>' +
      '<p class="next-step__copy">' + T('career.next.copy_ko', 'career.next.copy_en', k.next.copy_ko, k.next.copy_en) + '</p>' +
      '<div class="next-step__ctas">' +
        '<a class="btn btn--primary" href="portfolio.html"><span>→</span> ' + U('btn_portfolio') + '</a>' +
        '<a class="btn btn--secondary" href="mailto:' + esc(c.meta.email) + '"><span>✉</span> ' + U('btn_email') + '</a>' +
        '<a class="btn btn--tertiary" href="resume.html"><span>←</span> ' + U('btn_resume') + '</a>' +
      '</div></aside>';

    return cover(c, '03', 'side_career', 'num_career', 'nav_career') +
      '<div class="divider"></div>' + highlights + '<div class="divider"></div>' + overview +
      '<div class="divider"></div>' + companies + next;
  }

  /* ───────── PORTFOLIO ───────── */
  var CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];

  function resultsGrid(r, basePath) {
    if ((!r || !r.items || !r.items.length) && !OPT.edit) return '';
    var cols = (r && r.cols) || 3;
    var cls = 'case__results' + (cols === 2 ? ' case__results--two' : cols === 4 ? ' case__results--four' : '');
    var items = (r && r.items) || [];
    return '<div class="' + cls + '">' + items.map(function (it, i) {
      var p = basePath + '.items.' + i;
      return '<div class="case__result ed-block" data-block="' + esc(p) + '">' + tools(p) +
        '<div class="case__result-label">' + T(p + '.label_ko', p + '.label_en', it.label_ko, it.label_en) + '</div>' +
        '<div class="case__result-value">' + T(p + '.value_ko', p + '.value_en', it.value_ko, it.value_en) + '</div>' +
        ((has(it.sub_ko) || has(it.sub_en) || OPT.edit) ?
          '<div class="case__result-sub">' + T(p + '.sub_ko', p + '.sub_en', it.sub_ko, it.sub_en) + '</div>' : '') +
        '</div>';
    }).join('') + '</div>' + addBlock(basePath + '.items', '숫자');
  }

  function gallery(items, basePath) {
    if (!items || !items.length) return OPT.edit ? addBlock(basePath, '사진') : '';
    return '<ul class="case__photo-grid">' + items.map(function (g, i) {
      var p = basePath + '.' + i;
      return '<li class="ed-photo" data-block="' + esc(p) + '">' +
        (OPT.edit ? '<div class="ed-tools" data-row="' + esc(basePath) + '"><button type="button" data-act="del">삭제</button></div>' : '') +
        '<img src="' + esc(g.src) + '" alt="' + esc(g.alt) + '"' +
        (OPT.edit ? ' data-img="' + esc(p + '.src') + '"' : ' loading="lazy"') + '>' +
        (OPT.edit ? '<div class="ed-imgbar"><button type="button" data-img="' + esc(p + '.src') + '">사진 교체</button></div>' : '') +
        '</li>';
    }).join('') + '</ul>' + (OPT.edit ? addBlock(basePath, '사진') : '');
  }

  function portfolio(c) {
    var p = c.portfolio;
    var cases = p.cases || [];

    function chipFor(href) {
      var idx = cases.findIndex(function (x) { return '#' + x.id === href; });
      return '<a class="chip" href="' + esc(href) + '">Case ' + (CIRCLED[idx] || '') + '</a>';
    }

    var indicator = OPT.edit ? '' : '<nav class="indicator" aria-label="섹션 이동">' + cases.map(function (cs, i) {
      return '<a class="indicator__dot" href="#' + esc(cs.id) + '" data-target="' + esc(cs.id) + '">' +
        '<span class="indicator__dot-label">Case ' + (CIRCLED[i] || '') + ' · ' + esc(String(cs.title_ko || '').split('—')[0].trim()) + '</span>' +
        '<span class="indicator__dot-mark"></span></a>';
    }).join('') +
      '<a class="indicator__dot" href="#how-i-work" data-target="how-i-work"><span class="indicator__dot-label">How I Work</span><span class="indicator__dot-mark"></span></a>' +
      '<a class="indicator__dot" href="#closing" data-target="closing"><span class="indicator__dot-label">Closing</span><span class="indicator__dot-mark"></span></a></nav>';

    var hero = '<section class="hero" id="hero"><span class="hero__side">' + U('side_portfolio') + '</span>' +
      '<span class="hero__page-num">' + U('num_portfolio') + '</span><div class="hero__inner">' +
      '<hr class="hero__line" aria-hidden="true">' +
      '<div class="hero__title-wrap"><span class="hero__num" aria-hidden="true">N°04</span>' +
      '<h1 class="hero__title">' + U('nav_portfolio') + '<span class="dot">.</span></h1></div>' +
      '<hr class="hero__line" aria-hidden="true">' +
      '<div class="hero__eyebrow">' + esc(c.meta.role) + ' · ' + esc(c.meta.name_ko) + ' ' + esc(c.meta.name_en) + '</div>' +
      '<p class="hero__sub">' + T('portfolio.hero.sub_ko', 'portfolio.hero.sub_en', p.hero.sub_ko, p.hero.sub_en) + '</p>' +
      '<div class="hero__checkpoints"><p class="hero__checkpoints-lead">' + U('key_checkpoints') + '<span class="accent">.</span></p>' +
      '<ol class="hero__check-list" role="list">' + (p.hero.checkpoints || []).map(function (cp, i) {
        var path = 'portfolio.hero.checkpoints.' + i;
        return '<li class="hero__check ed-block" data-block="' + esc(path) + '">' + tools(path) +
          '<span class="hero__check-num">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="hero__check-text">' + T(path + '.text_ko', path + '.text_en', cp.text_ko, cp.text_en) + '</span>' +
          '<span class="hero__check-cases">' + (cp.cases || []).map(chipFor).join('') + '</span></li>';
      }).join('') + '</ol>' + addBlock('portfolio.hero.checkpoints', '체크포인트') + '</div></div></section>';

    var overview = '<section class="section" id="overview">' +
      '<div class="section-topline"><span><span class="accent">01</span> / ' + U('index_word') + ' — Overview</span><span>' + U('top_portfolio') + '</span></div>' +
      '<hr class="section-line"><div class="section__inner">' +
      '<div class="section-header"><div class="section-num">N°01</div><h2 class="section-title">Overview<span class="accent">.</span></h2></div>' +
      (p.overview || []).map(function (g, gi) {
        var gp = 'portfolio.overview.' + gi;
        var twoUp = gi > 0 ? ' overview-grid--two' : '';
        return '<div class="subgroup ed-block" data-block="' + esc(gp) + '">' + tools(gp) +
          '<div class="subgroup-header"><h3 class="subgroup-title">' + T(gp + '.title', gp + '.title', g.title, g.title) + '</h3>' +
          '<p class="subgroup-desc">' + T(gp + '.desc_ko', gp + '.desc_en', g.desc_ko, g.desc_en) + '</p></div>' +
          '<div class="overview-grid' + twoUp + '">' + (g.cards || []).map(function (card, ci) {
            var cp = gp + '.cards.' + ci;
            var inner = '<div class="ov-card__visual" style="background-image:url(\'' + esc(card.image) + '\')">' +
              '<span class="ov-card__visual-mark">' + raw(card.mark) + '</span>' +
              (card.href ? '<span class="ov-card__visual-arrow" aria-label="자세히">↗</span>' : '') + '</div>' +
              '<div class="ov-card__body"><div class="ov-card__top"><span class="ov-card__num">' + T(cp + '.num', cp + '.num', card.num, card.num) + '</span>' +
              '<span class="ov-card__date">' + T(cp + '.date', cp + '.date', card.date, card.date) + '</span></div>' +
              '<div class="ov-card__category">' + T(cp + '.category_ko', cp + '.category_en', card.category_ko, card.category_en) + '</div>' +
              '<h3 class="ov-card__name">' + T(cp + '.title_ko', cp + '.title_en', card.title_ko, card.title_en) + '</h3>' +
              '<div class="ov-card__summary"><ul>' + Litems(cp + '.summary_ko', cp + '.summary_en', card.summary_ko, card.summary_en) + '</ul></div>' +
              '<div class="ov-card__results"><div class="ov-card__results-label">' + T(cp + '.results_label', cp + '.results_label', card.results_label || 'Results', card.results_label || 'Results') + '</div>' +
              '<div class="ov-card__results-text"><ul>' + Litems(cp + '.results_ko', cp + '.results_en', card.results_ko, card.results_en) + '</ul></div></div></div>';
            return '<article class="ov-card ed-block" data-block="' + esc(cp) + '">' + tools(cp) + imgBar(cp + '.image', '썸네일 교체') +
              (card.href ? '<a href="' + esc(card.href) + '">' + inner + '</a>' : inner) + '</article>';
          }).join('') + '</div>' + addBlock(gp + '.cards', '카드') + '</div>';
      }).join('') + addBlock('portfolio.overview', '묶음') + '</div></section>';

    var caseHtml = '<section class="section" id="case-studies">' +
      '<div class="section-topline"><span><span class="accent">02</span> / ' + U('index_word') + ' — Case Studies</span><span>' + U('top_portfolio') + '</span></div>' +
      '<hr class="section-line"><div class="section__inner">' +
      '<div class="section-header"><div class="section-num">N°02</div><h2 class="section-title">Case Studies<span class="accent">.</span></h2></div>' +
      cases.map(function (cs, ci) {
        var cp = 'portfolio.cases.' + ci;
        var stages = (cs.stages || []).map(function (st, si) {
          var sp = cp + '.stages.' + si;
          var subs = (st.subs || []).map(function (s, bi) {
            var bp = sp + '.subs.' + bi;
            return '<div class="case__sub ed-block" data-block="' + esc(bp) + '">' + tools(bp) +
              ((has(s.title_ko) || has(s.title_en) || OPT.edit) ? '<h4 class="case__sub-title">' + T(bp + '.title_ko', bp + '.title_en', s.title_ko, s.title_en) + '</h4>' : '') +
              Litems(bp + '.paras_ko', bp + '.paras_en', s.paras_ko, s.paras_en, 'p') +
              (((s.bullets_ko && s.bullets_ko.length) || (s.bullets_en && s.bullets_en.length) || OPT.edit) ?
                '<ul class="case__list">' + Litems(bp + '.bullets_ko', bp + '.bullets_en', s.bullets_ko, s.bullets_en) + '</ul>' : '') +
              gallery(s.gallery, bp + '.gallery') +
              (s.results || OPT.edit ? resultsGrid(s.results, bp + '.results') : '') + '</div>';
          }).join('');
          return '<div class="case__stage ed-block" data-block="' + esc(sp) + '">' + tools(sp) +
            '<div class="case__stage-tag"><div class="case__stage-num">' + T(sp + '.num', sp + '.num', st.num, st.num) + '</div>' +
            '<div class="case__stage-name">' + T(sp + '.tag_ko', sp + '.tag_en', st.tag_ko, st.tag_en) + '</div></div>' +
            '<div class="case__stage-body">' + subs + addBlock(sp + '.subs', '내용') + '</div></div>';
        }).join('');
        return '<article class="case ed-block" id="' + esc(cs.id) + '" data-block="' + esc(cp) + '">' + tools(cp) +
          '<div class="case__hero ed-photo ed-photo--hero">' + img(cp + '.hero', cs.hero, cs.hero_alt, '') +
            imgBar(cp + '.hero', '대표 이미지 교체') +
            '<div class="case__hero-mark">' + T(cp + '.mark', cp + '.mark', cs.mark, cs.mark) + '</div></div>' +
          '<header class="case__header"><div class="case__num">' + esc(cs.num) + '</div>' +
          '<h3 class="case__title">' + T(cp + '.title_ko', cp + '.title_en', cs.title_ko, cs.title_en) + '</h3><div class="case__meta">' +
          (cs.meta || []).map(function (m, mi) {
            var mp = cp + '.meta.' + mi;
            return '<div class="case__meta-row ed-block" data-block="' + esc(mp) + '">' + tools(mp) +
              '<div class="case__meta-label">' + T(mp + '.label_ko', mp + '.label_en', m.label_ko, m.label_en) + '</div>' +
              '<div class="case__meta-value">' + T(mp + '.value_ko', mp + '.value_en', m.value_ko, m.value_en) + '</div></div>';
          }).join('') + '</div></header>' + stages + addBlock(cp + '.stages', '단계') + '</article>';
      }).join('') + addBlock('portfolio.cases', '케이스 스터디') + '</div></section>';

    var how = '<section class="section" id="how-i-work">' +
      '<div class="section-topline"><span><span class="accent">03</span> / ' + U('index_word') + ' — ' + U('sec_how') + '</span><span>' + U('top_portfolio') + '</span></div>' +
      '<hr class="section-line"><div class="section__inner">' +
      '<div class="section-header"><div class="section-num">N°03</div><h2 class="section-title">' + U('sec_how') + '<span class="accent">.</span></h2></div>' +
      '<div class="work__intro reveal">' + Litems('portfolio.how.intro_ko', 'portfolio.how.intro_en', p.how.intro_ko, p.how.intro_en, 'p') + '</div>' +
      (p.how.pillars || []).map(function (pl, pi) {
        var pp = 'portfolio.how.pillars.' + pi;
        var cols = pl.cols || 4;
        return '<div class="work__pillar reveal ed-block" data-block="' + esc(pp) + '">' + tools(pp) +
          '<h3 class="work__pillar-title">' + T(pp + '.title_ko', pp + '.title_en', pl.title_ko, pl.title_en) + '</h3>' +
          ((has(pl.intro_ko) || has(pl.intro_en) || OPT.edit) ?
            '<div class="work__pillar-intro"><p>' + T(pp + '.intro_ko', pp + '.intro_en', pl.intro_ko, pl.intro_en) + '</p></div>' : '') +
          '<div class="work__steps-grid" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr));">' +
          (pl.cards || []).map(function (cd, cdi) {
            var cdp = pp + '.cards.' + cdi;
            return '<div class="work__step-card ed-block" data-block="' + esc(cdp) + '">' + tools(cdp) +
              '<div class="work__step-card-label">' + T(cdp + '.label', cdp + '.label', cd.label, cd.label) + '</div>' +
              '<div class="work__step-card-name">' + T(cdp + '.name_ko', cdp + '.name_en', cd.name_ko, cd.name_en) + '</div>' +
              '<div class="work__step-card-q">' + T(cdp + '.desc_ko', cdp + '.desc_en', cd.desc_ko, cd.desc_en) + '</div></div>';
          }).join('') + '</div>' + addBlock(pp + '.cards', '카드') + '</div>';
      }).join('') + addBlock('portfolio.how.pillars', '묶음') + '</div></section>';

    var cl = p.closing;
    var closing = '<section class="section section--closing" id="closing">' +
      '<div class="section-topline section-topline--dark"><span><span class="accent">04</span> / ' + U('index_word') + ' — ' + U('sec_closing') + '</span><span>' + U('top_portfolio') + '</span></div>' +
      '<hr class="section-line section-line--dark"><div class="section__inner">' +
      '<div class="section-header"><div class="section-num">N°04</div><h2 class="section-title">' + U('sec_closing') + '<span class="accent">.</span></h2></div>' +
      '<div class="closing"><p class="closing__lead reveal">' + T('portfolio.closing.lead_ko', 'portfolio.closing.lead_en', cl.lead_ko, cl.lead_en) + '</p>' +
      '<h3 class="closing__thesis reveal"><span class="closing__thesis-line">' + T('portfolio.closing.thesis_ko', 'portfolio.closing.thesis_en', cl.thesis_ko, cl.thesis_en) + '</span></h3>' +
      '<div class="closing__card reveal"><div class="closing__card-topline"><span>' + U('contact_card') + '</span><span>' + U('contact_no') + '</span></div>' +
      '<div class="closing__card-grid">' +
        '<div class="closing__card-cell"><div class="closing__card-label">' + U('lbl_name') + '</div>' +
          '<div class="closing__card-value">' + T('meta.name_ko', 'meta.name_en', c.meta.name_ko, c.meta.name_en) + ' <span class="closing__card-sub">· ' + T('meta.name_en', 'meta.name_en', c.meta.name_en, c.meta.name_en) + '</span></div></div>' +
        '<div class="closing__card-cell"><div class="closing__card-label">' + U('lbl_title') + '</div>' +
          '<div class="closing__card-value">' + T('meta.role', 'meta.role', c.meta.role, c.meta.role) + '</div></div>' +
        '<div class="closing__card-cell"><div class="closing__card-label">' + U('lbl_based') + '</div>' +
          '<div class="closing__card-value">' + T('meta.location_ko', 'meta.location_en', c.meta.location_ko, c.meta.location_en) + '</div></div>' +
        '<div class="closing__card-cell"><div class="closing__card-label">' + U('lbl_status') + '</div>' +
          '<div class="closing__card-value"><span class="closing__card-pulse"></span>' + T('portfolio.closing.status_ko', 'portfolio.closing.status_en', cl.status_ko, cl.status_en) + '</div></div>' +
        '<div class="closing__card-cell closing__card-cell--full"><div class="closing__card-label">' + U('lbl_email') + '</div>' +
          '<div class="closing__card-email-row"><a class="closing__card-value closing__card-email" href="mailto:' + esc(c.meta.email) + '">' + T('meta.email', 'meta.email', c.meta.email, c.meta.email) + '</a>' +
          '<button type="button" class="closing__card-copy" data-copy="' + esc(c.meta.email) + '">' +
            '<span class="closing__card-copy-default">' + U('copy') + '</span>' +
            '<span class="closing__card-copy-done">' + U('copied') + '</span></button></div></div>' +
        '<div class="closing__card-cell closing__card-cell--full"><div class="closing__card-label">' + U('lbl_phone') + '</div>' +
          '<div class="closing__card-value"><a class="closing__card-link" href="tel:' + esc(c.meta.phone_link) + '">' + T('meta.phone', 'meta.phone', c.meta.phone, c.meta.phone) + '</a></div></div>' +
      '</div></div>' +
      '<div class="closing__ctas reveal">' +
        '<a class="closing__cta closing__cta--primary" href="resume.html"><span class="closing__cta-arrow">→</span> ' + U('btn_resume_view') + '</a>' +
        '<a class="closing__cta" href="career.html"><span class="closing__cta-arrow">→</span> ' + U('btn_career_short') + '</a>' +
        '<a class="closing__cta" href="#hero"><span class="closing__cta-arrow">↑</span> ' + U('btn_top') + '</a>' +
      '</div>' +
      '<div class="closing__finale reveal"><hr class="closing__finale-line"><div class="closing__finale-mark">' +
        '<span>End</span><span class="closing__finale-dot">·</span><span>N°00</span><span class="closing__finale-dot">·</span><span>' + esc(c.meta.year) + '</span>' +
      '</div><hr class="closing__finale-line"></div></div>' +
      '<div class="closing__toast" id="closing-toast" aria-live="polite">' + U('email_copied') + '</div>' +
      '</div></section>';

    var lightbox = '<div class="case__lightbox" id="lightbox" hidden>' +
      '<button class="case__lightbox-close" aria-label="닫기">×</button>' +
      '<button class="case__lightbox-nav case__lightbox-nav--prev" aria-label="이전" hidden>‹</button>' +
      '<button class="case__lightbox-nav case__lightbox-nav--next" aria-label="다음" hidden>›</button>' +
      '<img class="case__lightbox-img" alt="" hidden></div>';

    return indicator + '<main>' + hero + overview + caseHtml + how + closing + '</main>' + lightbox;
  }

  /* ───────── page composition ───────── */
  var BODY = { home: home, resume: resume, career: career, portfolio: portfolio };
  var PAGE_OF_CLASS = { 'page-index': 'home', 'page-resume': 'resume', 'page-career': 'career', 'page-portfolio': 'portfolio' };

  function pageHTML(page, c) {
    DATA = c || {};
    var body = BODY[page] ? BODY[page](c) : '';
    return header(c, page) + rail(c, page) + body + footer(c);
  }

  function currentPage() {
    var found = null;
    Object.keys(PAGE_OF_CLASS).forEach(function (cls) { if (document.body.classList.contains(cls)) found = PAGE_OF_CLASS[cls]; });
    return found;
  }

  window.PortfolioRender = {
    render: function (page, content, opts) {
      OPT = { lang: (opts && opts.lang) || 'ko', edit: !!(opts && opts.edit) };
      DATA = content || {};
      return pageHTML(page, content || {});
    },
    header: function (c, page) { return header(c, page); },
    currentPage: currentPage
  };

  /* public boot */
  if (!window.__ADMIN__) {
    var boot = function () {
      var page = currentPage();
      var app = document.getElementById('app');
      if (!page || !app) return;
      fetch('assets/data/content.json?v=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (c) {
          if (c.meta && c.meta.theme) document.documentElement.setAttribute('data-theme', c.meta.theme);
          document.documentElement.setAttribute('data-layout', (c.meta && c.meta.layout) || 'showcase');
          app.innerHTML = pageHTML(page, c);
          document.documentElement.classList.add('is-ready');
          document.dispatchEvent(new CustomEvent('site:ready'));
        })
        .catch(function (e) {
          app.innerHTML = '<main><section class="mag-section"><div class="section-body">' +
            '<p style="font-family:var(--font-mono);font-size:13px;color:var(--accent)">콘텐츠를 불러오지 못했습니다. (' + esc(e.message) + ')</p>' +
            '<p style="margin-top:12px"><a href="index.html" style="border-bottom:1px solid currentColor">홈으로</a></p></div></section></main>';
          document.dispatchEvent(new CustomEvent('site:ready'));
        });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
