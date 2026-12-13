/* i18n.js —— 大番薯 · 方塊突擊 RBMK-1000 V5.0 全站與遊戲內可逆三語引擎（zh-CN / zh-TW / en）
 * 特點：
 * 1. 選單 + 遊戲內 HUD / 廣播 / 對講機 / 購買裝備 / F1 說明 / 結算排名 / 3D 寵物牌與 BOT 名牌 100% 即時切換。
 * 2. 每個文字節點保留 __origText，任意往返切換「简 ↔ 繁 ↔ EN」永不卡死或殘留。
 * 3. 與大廳（index.html）、遊玩外框（play.html）、介紹頁（guide/）共用 localStorage['dabanshu-lang'] 與 postMessage。
 */
(function (global) {
  'use strict';

  var KEY = 'dabanshu-lang';
  var SUPPORTED = ['zh-CN', 'zh-TW', 'en'];
  var tables = global.__DABANSHU_STRINGS || { 'zh-CN': {}, 'zh-TW': {}, 'en': {} };
  var fragKeys = { 'zh-CN': null, 'zh-TW': null, 'en': null };
  var current = 'zh-TW';
  var applying = false;

  function normalizeLang(v) {
    if (v === 'en') return 'en';
    if (v === 'zh-CN' || v === 'cn') return 'zh-CN';
    if (v === 'zh-TW' || v === 'zh' || v === 'tw') return 'zh-TW';
    return 'zh-TW';
  }

  try {
    var q = new URLSearchParams(location.search).get('lang');
    var saved = q || localStorage.getItem(KEY) || localStorage.getItem('bns-lang');
    if (saved) current = normalizeLang(saved);
  } catch (e) {}

  function getFragments(lang) {
    if (!fragKeys[lang]) {
      var tb = tables[lang] || {};
      fragKeys[lang] = Object.keys(tb).sort(function (a, b) { return b.length - a.length; });
    }
    return fragKeys[lang];
  }

  function tr(text, targetLang) {
    var lang = targetLang || current;
    if (!text) return text;
    var tb = tables[lang];
    if (!tb) return text;
    if (tb[text] !== undefined) return tb[text];
    var trimmed = text.trim();
    if (!trimmed) return text;
    if (tb[trimmed] !== undefined) {
      var lead = text.slice(0, text.indexOf(trimmed));
      var trail = text.slice(lead.length + trimmed.length);
      return lead + tb[trimmed] + trail;
    }
    /* 長句／動態拼接字串（如「回合 3」「夜貓子-12 擊殺了 你」）：按最長片段替換 */
    var frags = getFragments(lang);
    var out = text;
    for (var i = 0; i < frags.length; i++) {
      var k = frags[i];
      if (k.length >= 2 && out.indexOf(k) >= 0) {
        out = out.split(k).join(tb[k]);
      }
    }
    /* 單字補漏（例如「點」「秒」「你」） */
    if (out === text || /[\u3400-\u9fff]/.test(out)) {
      for (var j = 0; j < frags.length; j++) {
        var k1 = frags[j];
        if (k1.length === 1 && out.indexOf(k1) >= 0) {
          out = out.split(k1).join(tb[k1]);
        }
      }
    }
    return out;
  }

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CANVAS') return true;
    if (el.hasAttribute('data-lang-btn')) return true;
    if (el.id === 'brandLine' || (el.parentElement && el.parentElement.id === 'brandLine')) return true;
    return false;
  }

  function processTextNode(node) {
    var p = node.parentElement;
    if (p && shouldSkipElement(p)) return;
    var val = node.nodeValue;
    if (!val || !val.trim()) return;
    if (node.__origText === undefined || (val !== node.__lastRendered && /[\u3400-\u9fff]/.test(val))) {
      node.__origText = val;
    }
    var rendered = tr(node.__origText);
    node.__lastRendered = rendered;
    if (node.nodeValue !== rendered) {
      node.nodeValue = rendered;
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      processTextNode(root);
      return;
    }
    if (root.nodeType !== 1 || shouldSkipElement(root)) return;
    if (root.hasAttribute('title')) {
      var tv = root.getAttribute('title');
      if (root.__origTitle === undefined || (tv !== root.__lastTitle && /[\u3400-\u9fff]/.test(tv))) {
        root.__origTitle = tv;
      }
      var rt = tr(root.__origTitle);
      root.__lastTitle = rt;
      if (tv !== rt) root.setAttribute('title', rt);
    }
    for (var c = root.firstChild; c; c = c.nextSibling) {
      walk(c);
    }
  }

  function syncButtons() {
    var btns = document.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lang-btn') === current;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      document.documentElement.lang = current === 'en' ? 'en' : (current === 'zh-CN' ? 'zh-Hans' : 'zh-Hant');
      if (!/^STATS /.test(document.title)) {
        document.title = tr('大番薯 · 方塊突擊 RBMK-1000');
      }
      if (document.body) walk(document.body);
      syncButtons();
    } finally {
      applying = false;
    }
  }

  function setLang(lang, silentBroadcast) {
    var next = normalizeLang(lang);
    if (SUPPORTED.indexOf(next) < 0) return false;
    current = next;
    try { localStorage.setItem(KEY, current); } catch (e) {}
    applyAll();
    try {
      global.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: current } }));
    } catch (e2) {}
    if (!silentBroadcast && global.parent && global.parent !== global) {
      var tOrigin = (location.origin && location.origin !== 'null') ? location.origin : '*';
      try { global.parent.postMessage({ type: 'dabanshu-lang', lang: current }, tOrigin); } catch (e3) {}
    }
    return true;
  }

  function startObserver() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    var obs = new MutationObserver(function (mutations) {
      if (applying) return;
      applying = true;
      try {
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.type === 'characterData') {
            processTextNode(m.target);
          } else if (m.type === 'childList') {
            for (var j = 0; j < m.addedNodes.length; j++) {
              walk(m.addedNodes[j]);
            }
          }
        }
      } finally {
        applying = false;
      }
    });
    obs.observe(document.body, { childList: true, characterData: true, subtree: true });
  }

  function boot() {
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-lang-btn]') : null;
      if (!btn) return;
      setLang(btn.getAttribute('data-lang-btn'));
    });
    applyAll();
    startObserver();
  }

  global.addEventListener('storage', function (e) {
    if (e && e.key === KEY && e.newValue) {
      var nl = normalizeLang(e.newValue);
      if (nl !== current) setLang(nl, true);
    }
  });

  global.addEventListener('message', function (e) {
    if (location.origin && location.origin !== 'null' && e.origin && e.origin !== 'null' && e.origin !== location.origin) return;
    if (e && e.data && e.data.type === 'dabanshu-lang' && e.data.lang) {
      var nl = normalizeLang(e.data.lang);
      if (nl !== current) setLang(nl, true);
    }
  });

  global.I18N = {
    t: tr,
    tr: tr,
    localize: tr,
    setLang: setLang,
    getLang: function () { return current; },
    apply: applyAll,
    SUPPORTED: SUPPORTED.slice()
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
