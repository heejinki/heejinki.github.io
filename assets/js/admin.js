/* 관리자 — 실제 사이트 화면 위에서 바로 고치는 인라인 편집기 */
(function () {
  'use strict';

  var REPO = 'heejinki/heejinki.github.io';
  var BRANCH = 'main';
  var FILE = 'assets/data/content.json';
  var API = 'https://api.github.com';
  var TOKEN_KEY = 'hk_admin_pat';

  var state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    sha: null,
    content: null,
    page: 'home',
    lang: 'ko',
    dirty: false,
    uploads: new Map(),   // jsonPath -> { prep }
    connected: false
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ───────── path helpers ───────── */
  function parsePath(p) { return String(p).split('.'); }
  function getAt(path) {
    var p = Array.isArray(path) ? path : parsePath(path);
    var o = state.content;
    for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; }
    return o;
  }
  function setAt(path, v) {
    var p = Array.isArray(path) ? path : parsePath(path);
    var o = state.content;
    for (var i = 0; i < p.length - 1; i++) {
      if (o[p[i]] == null) o[p[i]] = {};
      o = o[p[i]];
    }
    o[p[p.length - 1]] = v;
  }
  function parentOf(path) {
    var p = Array.isArray(path) ? path.slice() : parsePath(path);
    var key = p.pop();
    return { path: p, key: key };
  }

  /* ───────── GitHub ───────── */
  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      'Authorization': 'Bearer ' + state.token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }, opts.headers || {});
    return fetch(API + path, opts).then(function (r) {
      return r.text().then(function (t) {
        var body = {};
        try { body = t ? JSON.parse(t) : {}; } catch (e) { body = {}; }
        if (!r.ok) {
          var err = new Error(body.message || ('HTTP ' + r.status));
          err.status = r.status;
          throw err;
        }
        return body;
      });
    });
  }

  function b64encodeUtf8(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }
  function b64decodeUtf8(str) {
    var bin = atob(String(str).replace(/\n/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function loadFromGitHub() {
    return api('/repos/' + REPO + '/contents/' + FILE + '?ref=' + BRANCH + '&t=' + Date.now())
      .then(function (res) {
        state.sha = res.sha;
        state.content = JSON.parse(b64decodeUtf8(res.content));
        return state.content;
      });
  }
  function loadFromSite() {
    return fetch(FILE + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (c) { state.content = c; return c; });
  }

  /* ───────── image prep ───────── */
  function prepareImage(file, maxW) {
    maxW = maxW || 1800;
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, maxW / img.width);
        var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          var reader = new FileReader();
          reader.onload = function () {
            var dataUrl = String(reader.result);
            resolve({ base64: dataUrl.split(',')[1], preview: dataUrl });
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 읽을 수 없습니다')); };
      img.src = url;
    });
  }

  function slugify(s) {
    return String(s || 'photo').replace(/\.[a-z0-9]+$/i, '')
      .replace(/[^a-zA-Z0-9가-힣_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'photo';
  }
  function uploadImage(prep, hint) {
    var path = 'assets/img/uploads/' + Date.now() + '-' + slugify(hint) + '.jpg';
    return api('/repos/' + REPO + '/contents/' + path, {
      method: 'PUT',
      body: JSON.stringify({ message: 'Upload ' + path, content: prep.base64, branch: BRANCH })
    }).then(function () { return path; });
  }

  /* ───────── render ───────── */
  var PAGE_CLASS = { home: 'index', resume: 'resume', career: 'career', portfolio: 'portfolio' };
  var PAGE_CSS = { home: 'home', resume: 'resume', career: 'career', portfolio: 'portfolio' };

  function render() {
    if (!state.content) return;
    document.body.className = 'page-' + PAGE_CLASS[state.page] + ' is-editing';
    document.documentElement.setAttribute('data-theme', state.content.meta.theme || 'noir');
    document.documentElement.setAttribute('data-layout', state.content.meta.layout || 'showcase');
    document.documentElement.setAttribute('data-lang', state.lang);

    var link = $('#page-css');
    var want = 'assets/css/' + PAGE_CSS[state.page] + '.css';
    if (!link.getAttribute('href').endsWith(want)) link.setAttribute('href', want);

    var scroll = window.scrollY;
    $('#stage').innerHTML = window.PortfolioRender.render(state.page, state.content, { lang: state.lang, edit: true });
    window.scrollTo(0, scroll);

    $$('#page-group .ed-pbtn').forEach(function (b) { b.classList.toggle('is-active', b.dataset.page === state.page); });
    $$('[data-admin-lang]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.adminLang === state.lang); });
    $$('[data-theme-value]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.themeValue === (state.content.meta.theme || 'noir')); });
    $$('[data-layout-value]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.layoutValue === (state.content.meta.layout || 'showcase')); });
  }

  /* ───────── blank items ───────── */
  function blankFor(rawPath) {
    var p = parsePath(rawPath).filter(function (x) { return isNaN(Number(x)); });
    var key = p.slice(-2).join('.');
    var map = {
      'resume.brands': { mark: 'BRAND', mark_style: 'en', name: '브랜드 이름', name_sub: '', period_ko: '', period_en: '', projects_ko: '', projects_en: '', note: '' },
      'resume.numbers': { value_ko: '0', value_en: '0', label_ko: '설명', label_en: 'Description' },
      'resume.strengths': { head: '새 강점', desc_ko: '', desc_en: '' },
      'resume.jobs': { company: '새 회사', period_ko: '', period_en: '', company_ko: '', company_en: '', role_ko: '', role_en: '', duties_ko: [], duties_en: [], results_ko: [], results_en: [], chips_ko: [], chips_en: [] },
      'resume.education': { meta: '', title_ko: '', title_en: '', sub_ko: '', sub_en: '' },
      'resume.certs': { meta: '', name_ko: '', name_en: '', sub: '' },
      'career.overview': { period_ko: '', period_en: '', name: '회사 이름', bullets_ko: [], bullets_en: [] },
      'career.companies': { anchor: 'company', name: '회사 이름', role_ko: '', role_en: '', phases: [], projects: [] },
      'companies.phases': { name_ko: '새 단계', name_en: 'New phase', date: '', projects: [] },
      'phases.projects': { title_ko: '새 프로젝트', title_en: 'New project', date_ko: '', date_en: '', mission_ko: [], mission_en: [], exec_ko: [], exec_en: [], own_ko: [], own_en: [], result_ko: [], result_en: [] },
      'companies.projects': { title_ko: '새 프로젝트', title_en: 'New project', date_ko: '', date_en: '', mission_ko: [], mission_en: [], exec_ko: [], exec_en: [], own_ko: [], own_en: [], result_ko: [], result_en: [] },
      'highlights.content_ko': { text: '새 항목', subs: [] },
      'highlights.content_en': { text: 'New item', subs: [] },
      'hero.checkpoints': { text_ko: '새 체크포인트', text_en: 'New checkpoint', cases: [] },
      'portfolio.overview': { title: '새 묶음', desc_ko: '', desc_en: '', cards: [] },
      'overview.cards': { num: '00', date: '', mark: '', title_ko: '새 카드', title_en: 'New card', category_ko: '', category_en: '', summary_ko: [], summary_en: [], results_label: 'Results', results_ko: [], results_en: [], image: '', href: '' },
      'portfolio.cases': { id: 'case-new', num: 'Case Study ⑦', mark: '', hero: '', hero_alt: '', title_ko: '새 케이스', title_en: 'New case', meta: [], stages: [] },
      'cases.stages': { num: '01', tag_ko: '기획 배경', tag_en: 'Context', subs: [] },
      'stages.subs': { title_ko: '', title_en: '', paras_ko: [], paras_en: [], bullets_ko: [], bullets_en: [], gallery: [], results: { cols: 2, items: [] } },
      'subs.gallery': { src: '', alt: '' },
      'results.items': { label_ko: '', label_en: '', value_ko: '', value_en: '', sub_ko: '', sub_en: '' },
      'cases.meta': { label_ko: '', label_en: '', value_ko: '', value_en: '' },
      'how.pillars': { title_ko: '새 묶음', title_en: 'New group', cols: 3, intro_ko: '', intro_en: '', cards: [] },
      'pillars.cards': { label: '', name_ko: '새 카드', name_en: 'New card', desc_ko: '', desc_en: '' }
    };
    return JSON.parse(JSON.stringify(map[key] || {}));
  }

  /* ───────── dirty state ───────── */
  function markDirty() {
    if (state.dirty) return;
    state.dirty = true;
    $('#save-btn').textContent = '저장 및 사이트 반영 •';
  }
  function markClean() {
    state.dirty = false;
    $('#save-btn').textContent = '저장 및 사이트 반영';
  }

  /* ───────── inline text editing ───────── */
  function bindEditing() {
    var stage = $('#stage');

    stage.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a) e.preventDefault();

      var imgEl = e.target.closest('img[data-img]');
      if (imgEl) {
        e.preventDefault();
        pickImage(imgEl.getAttribute('data-img'));
        return;
      }
      var barBtn = e.target.closest('.ed-imgbar button[data-img]');
      if (barBtn) {
        e.preventDefault();
        pickImage(barBtn.getAttribute('data-img'));
        return;
      }
      var tool = e.target.closest('.ed-tools button');
      if (tool) {
        e.preventDefault();
        var blockEl = tool.closest('[data-block]');
        var toolsEl = tool.closest('.ed-tools');
        act(tool.dataset.act, (blockEl && blockEl.dataset.block) || toolsEl.dataset.row, toolsEl.dataset.row);
        return;
      }
      var adder = e.target.closest('[data-addrow]');
      if (adder) {
        e.preventDefault();
        addRow(adder.getAttribute('data-addrow'));
      }
    });

    stage.addEventListener('input', function (e) {
      var el = e.target.closest('[data-edit]');
      if (!el) return;
      var v = el.innerHTML.replace(/<br\s*\/?>$/i, '').trim();
      setAt(el.getAttribute('data-edit'), v);
      markDirty();
    });

    stage.addEventListener('keydown', function (e) {
      var el = e.target.closest('[data-edit]');
      if (!el) return;
      if (e.key === 'Enter' && !/^(P|LI|DIV)$/.test(el.tagName)) {
        e.preventDefault();
        el.blur();
      }
      if (e.key === 'Escape') el.blur();
    });

    stage.addEventListener('paste', function (e) {
      var el = e.target.closest('[data-edit]');
      if (!el) return;
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
    });
  }

  /* ───────── structural actions ───────── */
  function act(action, blockPath, rowPath) {
    var arr = getAt(rowPath);
    var idx = null;
    if (blockPath && blockPath !== rowPath) {
      idx = Number(parsePath(blockPath).pop());
    }
    if (!Array.isArray(arr)) {
      if (action === 'add') {
        setAt(rowPath, []);
        arr = getAt(rowPath);
      } else return;
    }
    if (action === 'add') {
      if (rowPath.indexOf('.gallery') >= 0) { addGalleryPhoto(rowPath); return; }
      arr.push(blankFor(rowPath));
    } else if (action === 'del') {
      if (idx == null || isNaN(idx)) return;
      if (!confirm('이 항목을 삭제할까요? 저장 전까지는 되돌릴 수 있습니다.')) return;
      arr.splice(idx, 1);
    } else if (action === 'up' || action === 'down') {
      if (idx == null || isNaN(idx)) return;
      var to = action === 'up' ? idx - 1 : idx + 1;
      if (to < 0 || to >= arr.length) return;
      arr.splice(to, 0, arr.splice(idx, 1)[0]);
    }
    markDirty();
    render();
  }

  function addRow(path) {
    var arr = getAt(path);
    if (!Array.isArray(arr)) { setAt(path, []); arr = getAt(path); }
    if (path.indexOf('gallery') >= 0) { addGalleryPhoto(path); return; }
    arr.push(blankFor(path));
    markDirty();
    render();
  }

  /* ───────── images ───────── */
  var pickerCallback = null;
  var filePicker = $('#file-picker');
  filePicker.addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (file && pickerCallback) pickerCallback(file);
    pickerCallback = null;
  });
  function pickFile(cb) { pickerCallback = cb; filePicker.value = ''; filePicker.click(); }

  function pickImage(path) {
    pickFile(function (file) {
      prepareImage(file).then(function (prep) {
        state.uploads.set(path, prep);
        setAt(path, prep.preview);
        markDirty();
        render();
        toast('사진을 바꿨습니다. 저장을 누르면 사이트에 반영됩니다.');
      }).catch(function (err) { toast(err.message); });
    });
  }

  function addGalleryPhoto(path) {
    pickFile(function (file) {
      prepareImage(file).then(function (prep) {
        var arr = getAt(path);
        if (!Array.isArray(arr)) { setAt(path, []); arr = getAt(path); }
        arr.push({ src: prep.preview, alt: '' });
        state.uploads.set(path + '.' + (arr.length - 1) + '.src', prep);
        markDirty();
        render();
        toast('사진을 추가했습니다. 저장을 누르면 반영됩니다.');
      }).catch(function (err) { toast(err.message); });
    });
  }

  /* ───────── theme / layout ───────── */
  $('#theme-group').addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-value]');
    if (!b) return;
    state.content.meta.theme = b.dataset.themeValue;
    markDirty();
    render();
  });
  $('#layout-group').addEventListener('click', function (e) {
    var b = e.target.closest('[data-layout-value]');
    if (!b) return;
    state.content.meta.layout = b.dataset.layoutValue;
    markDirty();
    render();
    window.scrollTo(0, 0);
  });

  /* ───────── pages / language ───────── */
  $('#page-group').addEventListener('click', function (e) {
    var b = e.target.closest('[data-page]');
    if (!b || b.dataset.page === state.page) return;
    state.page = b.dataset.page;
    render();
    window.scrollTo(0, 0);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-admin-lang]');
    if (!b) return;
    state.lang = b.dataset.adminLang;
    render();
  });

  /* ───────── toast / sheets ───────── */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 3200);
  }
  function sheet(id, show) { $(id).hidden = !show; }

  /* ───────── save ───────── */
  function progress(pct, label) {
    $('#progress-bar').style.width = pct + '%';
    if (label) $('#save-btn').textContent = label;
  }

  function save() {
    if (!state.connected) { sheet('#token-sheet', true); toast('먼저 GitHub 토큰을 연결해 주세요.'); return; }
    var btn = $('#save-btn');
    btn.disabled = true;
    progress(4, '사진 올리는 중…');

    var jobs = Array.from(state.uploads.entries());
    var i = 0;
    function next() {
      if (i >= jobs.length) return commit();
      var entry = jobs[i];
      progress(4 + Math.round((i / Math.max(1, jobs.length)) * 66), '사진 올리는 중… (' + (i + 1) + '/' + jobs.length + ')');
      uploadImage(entry[1], 'portfolio').then(function (path) {
        setAt(entry[0], path);
        i++;
        next();
      }).catch(function (e) {
        progress(0, '저장 및 사이트 반영');
        btn.disabled = false;
        showResult('사진 업로드 실패', esc(e.message));
      });
    }

    function commit() {
      progress(76, '글 저장 중…');
      var text = JSON.stringify(state.content, null, 1);
      api('/repos/' + REPO + '/contents/' + FILE, { method: 'GET' })
        .then(function (cur) {
          return api('/repos/' + REPO + '/contents/' + FILE, {
            method: 'PUT',
            body: JSON.stringify({
              message: 'Update site content (admin)',
              content: b64encodeUtf8(text),
              sha: cur.sha,
              branch: BRANCH
            })
          });
        })
        .then(function () {
          state.sha = null;
          state.uploads.clear();
          markClean();
          progress(100, '저장 완료');
          render();
          showResult('저장 완료', '변경한 내용이 GitHub에 커밋되었습니다.<br><br><strong>약 1분 후 실제 사이트에 반영됩니다.</strong><br>' +
            '<span style="color:#8A857C">바로 확인하려면 사이트에서 새로고침(Ctrl/Cmd + Shift + R) 해 주세요.</span>');
          setTimeout(function () { progress(0, '저장 및 사이트 반영'); }, 1500);
          btn.disabled = false;
        })
        .catch(function (e) {
          progress(0, '저장 및 사이트 반영');
          btn.disabled = false;
          if (e.status === 409) {
            showResult('저장 실패', '다른 곳에서 먼저 저장되었습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.');
          } else {
            showResult('저장 실패', esc(e.message));
          }
        });
    }
    next();
  }

  function showResult(title, html) {
    $('#result-title').textContent = title;
    $('#result-body').innerHTML = html;
    sheet('#result-sheet', true);
  }
  $('#result-close').addEventListener('click', function () { sheet('#result-sheet', false); });
  $('#result-sheet').addEventListener('click', function (e) { if (e.target.id === 'result-sheet') e.target.hidden = true; });

  /* ───────── token ───────── */
  $('#connect-btn').addEventListener('click', function () {
    $('#token-input').value = state.token || '';
    $('#token-error').textContent = '';
    sheet('#token-sheet', true);
  });
  $('#token-cancel').addEventListener('click', function () { sheet('#token-sheet', false); });
  $('#token-save').addEventListener('click', function () {
    var v = $('#token-input').value.trim();
    if (!v) { $('#token-error').textContent = '토큰을 입력해 주세요.'; return; }
    state.token = v;
    $('#token-error').textContent = '확인 중…';
    api('/repos/' + REPO).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) throw new Error('이 토큰에는 쓰기 권한(repo)이 없습니다.');
      return loadFromGitHub();
    }).then(function (c) {
      localStorage.setItem(TOKEN_KEY, v);
      state.connected = true;
      $('#conn-state').textContent = '연결됨 · ' + REPO;
      sheet('#token-sheet', false);
      markClean();
      render();
      toast('연결되었습니다. 이제 화면에서 바로 고치고 저장할 수 있어요.');
    }).catch(function (e) {
      state.connected = false;
      $('#token-error').textContent = (e.status === 401 ? '토큰이 올바르지 않습니다 (401).' : e.message);
    });
  });

  $('#view-btn').addEventListener('click', function () {
    window.open(state.page === 'home' ? './index.html' : './' + state.page + '.html', '_blank', 'noopener');
  });
  $('#save-btn').addEventListener('click', save);

  window.addEventListener('beforeunload', function (e) {
    if (!state.dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });

  /* ───────── boot ───────── */
  function boot(content) {
    state.content = content;
    if (!state.content.meta) state.content.meta = {};
    state.page = window.PortfolioRender.currentPage() || 'home';
    render();
    bindEditing();
  }

  if (!state.content) {
    var loader = state.token
      ? loadFromGitHub().then(function (c) {
          state.connected = true;
          $('#conn-state').textContent = '연결됨 · ' + REPO;
          return c;
        }).catch(function () {
          state.connected = false;
          $('#conn-state').textContent = '토큰 확인 필요 · 보기 모드';
          return loadFromSite();
        })
      : loadFromSite().then(function (c) {
          $('#conn-state').textContent = '토큰 미연결 · 보기 모드';
          return c;
        });
    loader.then(boot).catch(function (e) {
      $('#stage').innerHTML = '<div style="padding:15vh 6vw;font-family:var(--font-mono);color:#E06D1A">콘텐츠를 불러오지 못했습니다: ' + esc(e.message) + '</div>';
    });
  }
})();
