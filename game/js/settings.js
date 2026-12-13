/* settings.js —— V5.0 統一設置面板：音量與畫質（自動識別手機與軟渲染設備預設流暢模式） */
(function () {
  'use strict';

  var LS = 'dabanshu-settings';
  function detectDefaultQuality() {
    if (/[?&]nobloom=1/.test(location.search)) return 'low';
    var ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua)) return 'low';
    try {
      var r = window.__RENDERER;
      var gl = r && r.getContext ? r.getContext() : null;
      if (gl) {
        var dbg = gl.getExtension('WEBGL_debug_renderer_info');
        var ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
        if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(ren)) return 'low';
      }
    } catch (e) {}
    return 'medium';
  }

  var DEFAULTS = { volume: 0.8, quality: detectDefaultQuality() };
  var s = {};

  try {
    var raw = localStorage.getItem(LS);
    s = Object.assign({}, DEFAULTS, raw ? JSON.parse(raw) : {});
  } catch (e) {
    s = Object.assign({}, DEFAULTS);
  }

  function save() {
    try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {}
  }

  function applyVolume() {
    if (window.SFX && SFX.setVolume) SFX.setVolume(s.volume);
    var vr = document.getElementById('volRange');
    var vv = document.getElementById('volVal');
    var pct = Math.round(s.volume * 100);
    if (vr) vr.value = String(pct);
    if (vv) vv.textContent = pct + '%';
  }

  function applyQuality() {
    var r = window.__RENDERER;
    var fast = /[?&]fasttest=1/.test(location.search);
    if (r) {
      if (s.quality === 'low') {
        r.setPixelRatio(fast ? 0.35 : 0.85);
        r.shadowMap.enabled = false;
        if (window.__GAME_ACTIONS && window.__GAME_ACTIONS.setBloom) window.__GAME_ACTIONS.setBloom(false);
      } else if (s.quality === 'high') {
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        r.shadowMap.enabled = true;
      } else {
        r.setPixelRatio(1);
        r.shadowMap.enabled = true;
      }
      r.setSize(window.innerWidth, window.innerHeight);
      if (r.shadowMap.enabled) r.shadowMap.needsUpdate = true;
    }
    var qBtns = document.querySelectorAll('#qualBtns [data-qual]');
    for (var i = 0; i < qBtns.length; i++) {
      qBtns[i].classList.toggle('active', qBtns[i].getAttribute('data-qual') === s.quality);
    }
  }

  function init() {
    var vr = document.getElementById('volRange');
    if (vr) {
      vr.addEventListener('input', function () {
        s.volume = Math.max(0, Math.min(1, parseInt(vr.value, 10) / 100));
        save();
        applyVolume();
      });
    }

    var qBtns = document.querySelectorAll('#qualBtns [data-qual]');
    for (var i = 0; i < qBtns.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          s.quality = btn.getAttribute('data-qual');
          save();
          applyQuality();
        };
      })(qBtns[i]);
    }

    applyVolume();
    applyQuality();
  }

  window.__SETTINGS = { get: function () { return s; }, setQuality: function (q) { s.quality = q; applyQuality(); } };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
