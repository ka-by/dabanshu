/* assets/lang.js —— 大廳 / 遊玩頁 / 介紹頁 三語同步切換（简 zh-CN / 繁 zh-TW / 英 en） */
(function () {
  var KEY = 'dabanshu-lang';

  function normalize(v) {
    if (v === 'en') return 'en';
    if (v === 'zh-CN' || v === 'cn') return 'zh-CN';
    if (v === 'zh-TW' || v === 'zh' || v === 'tw') return 'zh-TW';
    return 'zh-TW';
  }

  function current() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q) return normalize(q);
      var saved = localStorage.getItem(KEY);
      if (saved) return normalize(saved);
    } catch (e) {}
    return 'zh-TW';
  }

  function apply(lang, skipFramePost) {
    var l = normalize(lang);
    document.documentElement.lang = l === 'en' ? 'en' : (l === 'zh-CN' ? 'zh-Hans' : 'zh-Hant');
    var attr = l === 'en' ? 'data-en' : (l === 'zh-CN' ? 'data-cn' : 'data-tw');
    var nodes = document.querySelectorAll('[data-tw],[data-zh]');
    for (var i = 0; i < nodes.length; i++) {
      var text = nodes[i].getAttribute(attr);
      if (text == null && l !== 'en') text = nodes[i].getAttribute('data-tw') || nodes[i].getAttribute('data-zh');
      if (text != null) nodes[i].textContent = text;
    }
    var titleEl = document.querySelector('title[data-tw]');
    if (titleEl) {
      var t = titleEl.getAttribute(attr);
      if (t) document.title = t;
    }
    var buttons = document.querySelectorAll('[data-lang-switch]');
    for (var j = 0; j < buttons.length; j++) {
      var on = normalize(buttons[j].getAttribute('data-lang-switch')) === l;
      buttons[j].classList.toggle('on', on);
      buttons[j].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (!skipFramePost) {
      var targetOrigin = (location.origin && location.origin !== 'null') ? location.origin : '*';
      var frames = document.querySelectorAll('iframe');
      for (var f = 0; f < frames.length; f++) {
        try { frames[f].contentWindow.postMessage({ type: 'dabanshu-lang', lang: l }, targetOrigin); } catch (e2) {}
      }
    }
  }

  document.addEventListener('click', function (e) {
    var button = e.target && e.target.closest ? e.target.closest('[data-lang-switch]') : null;
    if (!button) return;
    var lang = normalize(button.getAttribute('data-lang-switch'));
    try { localStorage.setItem(KEY, lang); } catch (err) {}
    apply(lang, false);
  });

  window.addEventListener('message', function (e) {
    if (location.origin && location.origin !== 'null' && e.origin && e.origin !== 'null' && e.origin !== location.origin) return;
    if (e && e.data && e.data.type === 'dabanshu-lang' && e.data.lang) {
      var lang = normalize(e.data.lang);
      try { localStorage.setItem(KEY, lang); } catch (err) {}
      apply(lang, true);
    }
  });

  window.addEventListener('storage', function (e) {
    if (e && e.key === KEY && e.newValue) apply(e.newValue, true);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { apply(current(), false); });
  } else {
    apply(current(), false);
  }
})();
