/* touch.js —— V5.0 雙端獨立精修操控層（參考《夜班開鑼》v4.5 + 結合《方塊突擊》FPS 實戰設計）
 * 核心特性：
 * 1. 頂部與主選單一鍵切換「💻 電腦版 ↔ 📱 手機版」（嚴格隔離 body.ui-desktop / body.ui-mobile，絕不誤判電腦為手機）。
 * 2. 左半屏無遮擋隱形跟手搖桿 + 淡青指尖光圈（#touchGlow，鬆手即消，反向折返零延遲！支援滑鼠預覽拖動）。
 * 3. 右半屏空白絲滑轉準星 + 雙擊右屏一鍵水平回正 + 雙指捏合/張開切換第一人稱 / 背後第三人稱看寵物！
 * 4. 右下黃金比例大拇指扇形圓鍵：核心金色大「開火」（支援按住掃射並同時拖動壓槍！）+ 內圈「換彈/開鏡/跳躍」+ 外圈「蹲下/切槍/視角」。
 * 5. 內建雙端高清 SVG 圖解彈窗（💻 電腦鍵鼠操作圖 / 📱 手機觸屏操作圖）自動跟隨當前模式切換分頁！
 */
(function () {
  'use strict';

  var LS_UI = 'dabanshu-uimode'; // 'auto' | 'desktop' | 'mobile'
  var uiPref = 'auto';
  try {
    var saved = localStorage.getItem(LS_UI);
    if (saved === 'desktop' || saved === 'mobile' || saved === 'auto') uiPref = saved;
  } catch (e) {}

  function detectDefaultMobileUI() {
    var ua = navigator.userAgent || '';
    var isMobileUA = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua);
    var coarseOnly = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches);
    var narrowTouch = (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)) && Math.min(window.innerWidth, window.innerHeight) <= 560;
    return isMobileUA || coarseOnly || narrowTouch;
  }

  function isMobileUI() {
    if (uiPref === 'mobile') return true;
    if (uiPref === 'desktop') return false;
    return detectDefaultMobileUI();
  }

  window.__TOUCH_MOVE = { fwd: 0, str: 0 };
  window.__TOUCH_ACTIVE = false;

  var style = document.createElement('style');
  style.textContent = [
    '#touchGlow{display:none;position:fixed;left:0;top:0;width:72px;height:72px;margin-left:-36px;margin-top:-36px;border-radius:50%;',
    '  border:1.8px solid rgba(94,242,255,.48);background:radial-gradient(circle,rgba(94,242,255,.16),rgba(94,242,255,.02) 72%);',
    '  box-shadow:0 0 16px rgba(94,242,255,.28);pointer-events:none;z-index:24;}',
    '#touchGlow .tg-dot{position:absolute;left:50%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;',
    '  background:rgba(94,242,255,.45);box-shadow:0 0 12px rgba(94,242,255,.65);}',
    '#touchGlow.show{display:block;}',
    '#touchLayer{position:fixed;inset:0;z-index:25;pointer-events:none;display:none;}',
    'body.ui-mobile.in-match #touchLayer{display:block;}',
    '.tTopBar{position:fixed;left:50%;top:max(46px,calc(env(safe-area-inset-top) + 38px));transform:translateX(-50%);',
    '  z-index:36;display:flex;gap:6px;pointer-events:auto;flex-wrap:nowrap;}',
    '.tPill{border:1.5px solid rgba(255,255,255,.28);background:rgba(10,16,24,.76);color:#eef6ff;border-radius:999px;',
    '  height:28px;padding:0 10px;font-size:11.5px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45);',
    '  touch-action:none;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:3px;}',
    '.tPill:active,.tPill.held,.tPill.onState{background:rgba(46,230,200,.42);border-color:#7dffe2;}',
    '.tPill.glow{border-color:#ffd84a;background:rgba(247,164,29,.36);color:#fff6cc;animation:tGlow 1.1s infinite;}',
    '@keyframes tGlow{0%,100%{box-shadow:0 0 6px rgba(247,164,29,.35);}50%{box-shadow:0 0 18px rgba(247,164,29,.92);}}',
    /* 左下微提示浮標（手指按下前提示「左滑走路」，一碰即隱） */
    '#leftHintRing{position:fixed;left:max(24px,calc(env(safe-area-inset-left) + 18px));bottom:max(24px,calc(env(safe-area-inset-bottom) + 18px));',
    '  width:84px;height:84px;border-radius:50%;border:1.5px dashed rgba(94,242,255,.32);background:rgba(10,20,32,.25);',
    '  display:flex;align-items:center;justify-content:center;color:rgba(155,247,255,.62);font-size:11px;font-weight:800;',
    '  pointer-events:none;transition:opacity .2s;}',
    '#leftHintRing.hide{opacity:0;}',
    /* 右下黃金比例大拇指扇形圓鍵區（參考夜班開鑼 v4.5） */
    '.tCluster{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));',
    '  z-index:26;pointer-events:none;width:238px;height:202px;}',
    '.tBtn{position:absolute;pointer-events:auto;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;',
    '  border-radius:50%;border:2px solid rgba(255,255,255,.34);background:rgba(14,22,36,.78);color:#eef6ff;',
    '  font-weight:900;font-size:12.5px;letter-spacing:.02em;box-shadow:0 6px 18px rgba(0,0,0,.52);cursor:pointer;font-family:inherit;}',
    '.tBtn:active,.tBtn.held{transform:scale(.93);background:rgba(46,230,200,.46);border-color:#7dffe2;}',
    '.tBtn.onState{background:rgba(247,164,29,.48);border-color:#ffd84a;color:#fff;}',
    /* 核心金色大圓鍵：開火 */
    '.tBtn.fire{right:6px;bottom:6px;width:78px;height:78px;font-size:16px;color:#ffe799;',
    '  background:radial-gradient(circle at 32% 30%,rgba(255,210,110,.45),rgba(130,42,14,.92));border:2.5px solid #ffd666;',
    '  box-shadow:0 0 20px rgba(255,160,50,.45),0 6px 18px rgba(0,0,0,.58);}',
    '.tBtn.fire:active,.tBtn.fire.held{background:radial-gradient(circle,rgba(255,215,110,.92),rgba(220,70,18,.94));color:#1f1103;transform:scale(.94);}',
    /* 內圈 3 常用鍵：換彈(左)、開鏡(左上)、跳躍(上) */
    '.tBtn.reload{right:98px;bottom:10px;width:56px;height:56px;border-color:rgba(255,209,92,.76);}',
    '.tBtn.scope{right:84px;bottom:76px;width:56px;height:56px;border-color:rgba(110,232,255,.76);}',
    '.tBtn.jump{right:14px;bottom:96px;width:56px;height:56px;border-color:#5ef2ff;}',
    /* 外圈 3 戰術鍵：蹲下(外左)、切槍(外中)、視角看寵物(外上) */
    '.tBtn.crouch{right:166px;bottom:14px;width:50px;height:50px;font-size:11.5px;}',
    '.tBtn.switch{right:152px;bottom:78px;width:50px;height:50px;font-size:11.5px;}',
    '.tBtn.view{right:102px;bottom:140px;width:50px;height:50px;font-size:11.5px;border-color:rgba(255,130,220,.75);color:#ffd4f4;}',
    '#portraitTip{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:48;display:none;',
    '  background:rgba(14,20,30,.92);border:1px solid rgba(247,164,29,.65);color:#ffe6a3;border-radius:999px;',
    '  padding:6px 14px;font-size:12px;font-weight:800;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.6);cursor:pointer;}',
    '#portraitTip.show{display:none !important;}',
    '@media (orientation: portrait) and (max-width: 620px){',
    '  .tTopBar{top:max(88px,calc(env(safe-area-inset-top) + 78px));gap:4px;}',
    '  .tPill{height:25px;padding:0 8px;font-size:10.5px;}',
    '  .tCluster{right:max(8px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));transform:scale(.84);transform-origin:right bottom;}',
    '  #leftHintRing{left:max(14px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));transform:scale(.85);transform-origin:left bottom;}',
    '}'
  ].join('\n');
  document.head.appendChild(style);

  var glow = document.createElement('div');
  glow.id = 'touchGlow';
  glow.innerHTML = '<div class="tg-dot"></div>';
  document.body.appendChild(glow);
  var glowDot = glow.querySelector('.tg-dot');

  var layer = document.createElement('div');
  layer.id = 'touchLayer';
  layer.innerHTML = [
    '<div id="leftHintRing">左滑走路</div>',
    '<div class="tTopBar">',
    '  <button type="button" class="tPill" id="tbBuy">買槍</button>',
    '  <button type="button" class="tPill" id="tbAct">下包/拆包</button>',
    '  <button type="button" class="tPill" id="tbTab">計分板</button>',
    '  <button type="button" class="tPill" id="tbGuide">圖解</button>',
    '  <button type="button" class="tPill" id="tbFs">⛶ 全屏</button>',
    '  <button type="button" class="tPill" id="tbPause">暫停</button>',
    '</div>',
    '<div class="tCluster">',
    '  <button type="button" class="tBtn fire" id="tbFire">開火</button>',
    '  <button type="button" class="tBtn reload" id="tbReload">換彈</button>',
    '  <button type="button" class="tBtn scope" id="tbScope">開鏡</button>',
    '  <button type="button" class="tBtn jump" id="tbJump">跳躍</button>',
    '  <button type="button" class="tBtn crouch" id="tbCrouch">蹲下</button>',
    '  <button type="button" class="tBtn switch" id="tbSwitch">切槍</button>',
    '  <button type="button" class="tBtn view" id="tbView">視角</button>',
    '</div>'
  ].join('');
  document.body.appendChild(layer);

  var pTip = document.createElement('div');
  pTip.id = 'portraitTip';
  pTip.textContent = '建議手機橫屏遊玩視野更寬 · 點此關閉';
  var tipDismissed = false;
  pTip.onclick = function () { tipDismissed = true; pTip.classList.remove('show'); };
  document.body.appendChild(pTip);

  var canvas = document.getElementById('c');
  var leftHint = document.getElementById('leftHintRing');
  var scoreboardToggled = false;

  function act() { return window.__GAME_ACTIONS; }
  function tr(s) { return (window.I18N && window.I18N.tr) ? window.I18N.tr(s) : s; }

  function setTouchGlow(show, ox, oy, dx, dy) {
    if (!show) {
      glow.classList.remove('show');
      if (leftHint) leftHint.classList.remove('hide');
      return;
    }
    if (leftHint) leftHint.classList.add('hide');
    glow.style.left = ox + 'px';
    glow.style.top = oy + 'px';
    var d = Math.hypot(dx || 0, dy || 0);
    var maxDot = 24;
    var sx = d > maxDot ? (dx / d) * maxDot : (dx || 0);
    var sy = d > maxDot ? (dy / d) * maxDot : (dy || 0);
    glowDot.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
    glow.classList.add('show');
  }

  /* ---------- 圖解彈窗與電腦/手機雙端切換 ---------- */
  function selectGuideTab(tab) {
    var tPc = document.getElementById('guideTabPc');
    var tMob = document.getElementById('guideTabMob');
    var pPc = document.getElementById('guidePanelPc');
    var pMob = document.getElementById('guidePanelMob');
    var isMob = tab === 'mob';
    if (tPc) tPc.classList.toggle('active', !isMob);
    if (tMob) tMob.classList.toggle('active', isMob);
    if (pPc) pPc.classList.toggle('active', !isMob);
    if (pMob) pMob.classList.toggle('active', isMob);
  }

  function openGuideOverlay(preferTab) {
    var ov = document.getElementById('guideOverlay');
    if (!ov) return;
    selectGuideTab(preferTab || (isMobileUI() ? 'mob' : 'pc'));
    ov.classList.add('show');
    document.body.classList.add('guide-open');
  }

  function closeGuideOverlay() {
    var ov = document.getElementById('guideOverlay');
    if (ov) ov.classList.remove('show');
    document.body.classList.remove('guide-open');
  }

  function syncModeButtons() {
    var mob = isMobileUI();
    window.__TOUCH_ACTIVE = mob;
    document.body.classList.toggle('ui-mobile', mob);
    document.body.classList.toggle('ui-desktop', !mob);

    var topBtn = document.getElementById('uiModeBtn');
    if (topBtn) {
      topBtn.textContent = tr(mob ? '布局：📱 手機版' : '布局：💻 電腦版');
    }
    var menuBtn = document.getElementById('menuUiModeBtn');
    if (menuBtn) {
      menuBtn.textContent = tr(mob ? '💻 切換電腦鍵鼠版' : '📱 切換手機觸屏版');
    }
    var pauseBtn = document.getElementById('pauseUiModeBtn');
    if (pauseBtn) {
      pauseBtn.textContent = tr(mob ? '💻 切換電腦鍵鼠版' : '📱 切換手機觸屏版');
    }
    selectGuideTab(mob ? 'mob' : 'pc');
  }

  function toggleUiMode() {
    var next = isMobileUI() ? 'desktop' : 'mobile';
    uiPref = next;
    try { localStorage.setItem(LS_UI, next); } catch (e) {}
    if (next === 'mobile') {
      var A = act();
      if (A && A.setBloom) A.setBloom(false);
    }
    if (document.pointerLockElement && next === 'mobile') {
      try { document.exitPointerLock(); } catch (e2) {}
    }
    syncModeButtons();
    refreshState();
  }

  window.__TOUCH_SET_MODE = function (m) {
    if (m === 'on' || m === 'mobile') uiPref = 'mobile';
    else if (m === 'off' || m === 'desktop') uiPref = 'desktop';
    else uiPref = 'auto';
    try { localStorage.setItem(LS_UI, uiPref); } catch (e) {}
    syncModeButtons();
    refreshState();
  };

  function refreshState() {
    var mob = isMobileUI();
    window.__TOUCH_ACTIVE = mob;
    document.body.classList.toggle('ui-mobile', mob);
    document.body.classList.toggle('ui-desktop', !mob);

    var A = act();
    var st = A ? A.getState() : null;
    var inMatch = !!(st && (st.gameState === 'live' || st.gameState === 'buy' || st.gameState === 'roundEnd') && !st.buyOpen);
    document.body.classList.toggle('in-match', inMatch || !!(st && st.gameState === 'intro'));

    if (mob && !tipDismissed && window.innerHeight > window.innerWidth * 1.05) {
      pTip.classList.add('show');
    } else {
      pTip.classList.remove('show');
    }

    if (st && mob && inMatch) {
      var bBuy = document.getElementById('tbBuy');
      if (bBuy) {
        bBuy.style.display = (st.mode === 'gungame' || st.mode === 'happy' || st.mode === 'walk') ? 'none' : '';
        bBuy.classList.toggle('glow', st.gameState === 'buy' && st.buyTimer > 0);
      }
      var bAct = document.getElementById('tbAct');
      if (bAct) {
        var showAct = (st.mode === 'defuse' || st.nearElevator);
        bAct.style.display = showAct ? '' : 'none';
        bAct.classList.toggle('glow', !!(st.nearSite || st.nearBomb || st.nearElevator));
        if (st.nearElevator) bAct.textContent = tr('搭電梯');
        else if (st.bombPlanted && !st.isAttack) bAct.textContent = tr('按住拆包');
        else if (st.hasBomb && st.isAttack) bAct.textContent = tr('按住下包');
        else bAct.textContent = tr('下包/拆包');
      }
      var bScope = document.getElementById('tbScope');
      if (bScope) bScope.classList.toggle('onState', !!st.scoped);
      var bCrouch = document.getElementById('tbCrouch');
      if (bCrouch) bCrouch.classList.toggle('onState', !!st.crouch);
      var bTab = document.getElementById('tbTab');
      if (bTab) bTab.classList.toggle('onState', scoreboardToggled);
    }
  }

  /* 綁定頂部與選單切換按鈕 + 圖解彈窗按鈕 */
  ['uiModeBtn', 'menuUiModeBtn', 'pauseUiModeBtn'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.onclick = function (e) { e.stopPropagation(); toggleUiMode(); };
  });
  ['topGuideBtn', 'menuGuideBtn', 'pauseGuideBtn'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.onclick = function (e) {
      e.stopPropagation();
      var ov = document.getElementById('guideOverlay');
      if (id === 'topGuideBtn' && ov && ov.classList.contains('show')) closeGuideOverlay();
      else openGuideOverlay();
    };
  });
  var gClose = document.getElementById('guideCloseBtn');
  if (gClose) gClose.onclick = closeGuideOverlay;
  var gOv = document.getElementById('guideOverlay');
  if (gOv) {
    gOv.addEventListener('click', function (e) { if (e.target === gOv) closeGuideOverlay(); });
  }
  var tPcBtn = document.getElementById('guideTabPc');
  var tMobBtn = document.getElementById('guideTabMob');
  if (tPcBtn) tPcBtn.onclick = function () { selectGuideTab('pc'); };
  if (tMobBtn) tMobBtn.onclick = function () { selectGuideTab('mob'); };

  window.addEventListener('i18n:change', syncModeButtons);

  /* ---------- Canvas 多指觸控手勢（參考夜班開鑼 v4.5：左滑隱形搖桿+光圈、右滑瞄準、雙擊回正、雙指捏合切視角） ---------- */
  var leftMoveId = null, leftOX = 0, leftOY = 0, leftMoved = 0, MAX_R = 44;
  var camTouchId = null, camLX = 0, camLY = 0, camMoved = 0, camTapT = 0, lastRightTapAt = 0, lastRightTapX = 0, lastRightTapY = 0;
  var pinchActive = false, pinchStartDist = 0;

  function resetMove() {
    leftMoveId = null;
    leftMoved = 0;
    window.__TOUCH_MOVE.fwd = 0;
    window.__TOUCH_MOVE.str = 0;
    setTouchGlow(false);
  }

  if (canvas) {
    canvas.addEventListener('touchstart', function (e) {
      if (uiPref === 'auto' && !isMobileUI()) {
        uiPref = 'mobile';
        syncModeButtons();
        refreshState();
      }
      var A = act();
      if (!A) return;
      var st = A.getState();
      if (st.gameState === 'intro') {
        if (e.cancelable) e.preventDefault();
        A.skipIntro();
        return;
      }
      if ((st.gameState !== 'live' && st.gameState !== 'buy' && st.gameState !== 'roundEnd') || st.buyOpen) return;
      if (e.cancelable) e.preventDefault();

      var splitX = (window.innerWidth || 640) * 0.5;
      /* 雙指捏合/張開判定：僅限雙指都在右半屏時觸發，絕不干擾左手走路 + 右手瞄準同時按下！ */
      if (e.touches.length === 2) {
        var a = e.touches[0], b = e.touches[1];
        if (a.clientX > splitX && b.clientX > splitX) {
          pinchActive = true;
          pinchStartDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
          camTouchId = null;
          return;
        }
      }
      if (pinchActive) return;

      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.clientX <= splitX && leftMoveId === null) {
          leftMoveId = t.identifier;
          leftOX = t.clientX;
          leftOY = t.clientY;
          leftMoved = 0;
          setTouchGlow(true, leftOX, leftOY, 0, 0);
        } else if (t.clientX > splitX && camTouchId === null) {
          camTouchId = t.identifier;
          camLX = t.clientX;
          camLY = t.clientY;
          camMoved = 0;
          camTapT = e.timeStamp || Date.now();
        }
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', function (e) {
      var A = act();
      if (!A) return;
      if (pinchActive && e.touches.length >= 2) {
        var a = e.touches[0], b = e.touches[1];
        var dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        if (pinchStartDist > 20) {
          /* 雙指捏合縮小 -> 切背後第三人稱看自己與寵物；雙指張開放大 -> 回第一人稱 */
          if (dist < pinchStartDist * 0.76) {
            A.setCamMode(1);
            pinchStartDist = dist;
          } else if (dist > pinchStartDist * 1.32) {
            A.setCamMode(0);
            pinchStartDist = dist;
          }
        }
        if (e.cancelable) e.preventDefault();
        return;
      }

      if (leftMoveId === null && camTouchId === null) return;
      if (e.cancelable) e.preventDefault();

      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === leftMoveId) {
          var ldx = t.clientX - leftOX;
          var ldy = t.clientY - leftOY;
          var ldist = Math.hypot(ldx, ldy);
          leftMoved = Math.max(leftMoved, ldist);
          if (ldist > 6) {
            if (ldist > MAX_R) {
              window.__TOUCH_MOVE.str = ldx / ldist;
              window.__TOUCH_MOVE.fwd = -ldy / ldist;
              /* 動態跟隨中心點，反向折返零延遲！ */
              if (ldist > MAX_R * 1.45) {
                leftOX = t.clientX - (ldx / ldist) * MAX_R;
                leftOY = t.clientY - (ldy / ldist) * MAX_R;
              }
            } else {
              window.__TOUCH_MOVE.str = ldx / MAX_R;
              window.__TOUCH_MOVE.fwd = -ldy / MAX_R;
            }
          }
          setTouchGlow(true, leftOX, leftOY, t.clientX - leftOX, t.clientY - leftOY);
        } else if (t.identifier === camTouchId) {
          var dx = t.clientX - camLX;
          var dy = t.clientY - camLY;
          camMoved += Math.abs(dx) + Math.abs(dy);
          camLX = t.clientX;
          camLY = t.clientY;
          if (camMoved > 4) A.look(dx, dy);
        }
      }
    }, { passive: false });

    function onTouchEnd(e) {
      if (pinchActive) {
        if (e.touches.length < 2) {
          pinchActive = false;
          pinchStartDist = 0;
        }
        return;
      }
      var A = act();
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === leftMoveId) {
          resetMove();
        } else if (t.identifier === camTouchId) {
          camTouchId = null;
          var now = e.timeStamp || Date.now();
          if (now - camTapT < 450 && camMoved < 16 && A) {
            var st = A.getState();
            if (!st.alive) {
              A.spectateNext(1);
            } else if (now - lastRightTapAt < 550 && Math.hypot(t.clientX - lastRightTapX, t.clientY - lastRightTapY) < 65) {
              A.resetLook();
              lastRightTapAt = 0;
            } else {
              lastRightTapAt = now;
              lastRightTapX = t.clientX;
              lastRightTapY = t.clientY;
            }
          }
        }
      }
    }
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });

    /* 當使用者在電腦上切換到「📱 手機版」預覽時：也支援用滑鼠在左半屏拖出光圈走路、右半屏拖轉視角！ */
    var simMode = null, simOX = 0, simOY = 0, simLX = 0, simLY = 0;
    canvas.addEventListener('mousedown', function (e) {
      if (!window.__TOUCH_ACTIVE || e.button !== 0) return;
      var A = act();
      if (!A) return;
      var st = A.getState();
      if ((st.gameState !== 'live' && st.gameState !== 'buy') || st.buyOpen) return;
      var splitX = (window.innerWidth || 640) * 0.5;
      if (e.clientX <= splitX) {
        simMode = 'move';
        simOX = e.clientX; simOY = e.clientY;
        setTouchGlow(true, simOX, simOY, 0, 0);
      } else {
        simMode = 'look';
        simLX = e.clientX; simLY = e.clientY;
      }
    });
    window.addEventListener('mousemove', function (e) {
      if (!simMode || !window.__TOUCH_ACTIVE) return;
      if (simMode === 'move') {
        var dx = e.clientX - simOX, dy = e.clientY - simOY;
        var dist = Math.hypot(dx, dy);
        if (dist > MAX_R) {
          window.__TOUCH_MOVE.str = dx / dist;
          window.__TOUCH_MOVE.fwd = -dy / dist;
        } else {
          window.__TOUCH_MOVE.str = dx / MAX_R;
          window.__TOUCH_MOVE.fwd = -dy / MAX_R;
        }
        setTouchGlow(true, simOX, simOY, dx, dy);
      } else if (simMode === 'look') {
        var A = act();
        if (A) A.look(e.clientX - simLX, e.clientY - simLY);
        simLX = e.clientX; simLY = e.clientY;
      }
    });
    window.addEventListener('mouseup', function () {
      if (simMode === 'move') resetMove();
      simMode = null;
    });
  }

  /* ---------- 核心金色大圓鍵：開火（支援按住連發 + 同時拖動手指追蹤壓槍！） ---------- */
  var fireBtn = document.getElementById('tbFire');
  var fireTouchId = null, fireLX = 0, fireLY = 0, mouseFireHeld = false;
  fireBtn.addEventListener('touchstart', function (e) {
    e.preventDefault(); e.stopPropagation();
    var t = e.changedTouches[0];
    fireTouchId = t.identifier;
    fireLX = t.clientX; fireLY = t.clientY;
    fireBtn.classList.add('held');
    var A = act(); if (A) A.setFire(true);
  }, { passive: false });
  fireBtn.addEventListener('touchmove', function (e) {
    if (fireTouchId === null) return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === fireTouchId) {
        e.preventDefault(); e.stopPropagation();
        var dx = t.clientX - fireLX, dy = t.clientY - fireLY;
        fireLX = t.clientX; fireLY = t.clientY;
        var A = act(); if (A) A.look(dx, dy);
        break;
      }
    }
  }, { passive: false });
  function endFire(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === fireTouchId) {
        fireTouchId = null;
        fireBtn.classList.remove('held');
        var A = act(); if (A) A.setFire(false);
        break;
      }
    }
  }
  fireBtn.addEventListener('touchend', endFire, { passive: false });
  fireBtn.addEventListener('touchcancel', endFire, { passive: false });
  fireBtn.addEventListener('mousedown', function (e) {
    e.preventDefault(); e.stopPropagation();
    mouseFireHeld = true;
    fireLX = e.clientX; fireLY = e.clientY;
    fireBtn.classList.add('held');
    var A = act(); if (A) A.setFire(true);
  });
  window.addEventListener('mousemove', function (e) {
    if (!mouseFireHeld) return;
    var A = act();
    if (A) A.look(e.clientX - fireLX, e.clientY - fireLY);
    fireLX = e.clientX; fireLY = e.clientY;
  });
  window.addEventListener('mouseup', function () {
    if (mouseFireHeld) {
      mouseFireHeld = false;
      fireBtn.classList.remove('held');
      var A = act(); if (A) A.setFire(false);
    }
  });

  function bindBtn(id, onDown, onUp) {
    var el = document.getElementById(id);
    if (!el) return;
    var touched = false;
    el.addEventListener('touchstart', function (e) {
      e.preventDefault(); e.stopPropagation();
      touched = true;
      el.classList.add('held');
      onDown();
    }, { passive: false });
    function up(e) {
      e.preventDefault(); e.stopPropagation();
      el.classList.remove('held');
      if (onUp) onUp();
      setTimeout(function () { touched = false; }, 260);
    }
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', function (e) {
      if (touched) return;
      e.preventDefault(); e.stopPropagation();
      el.classList.add('held');
      onDown();
    });
    el.addEventListener('mouseup', function (e) {
      if (touched) return;
      e.preventDefault(); e.stopPropagation();
      el.classList.remove('held');
      if (onUp) onUp();
    });
  }

  bindBtn('tbJump', function () { var A = act(); if (A) A.jump(true); }, function () { var A = act(); if (A) A.jump(false); });
  bindBtn('tbScope', function () { var A = act(); if (A) A.scope(); refreshState(); });
  bindBtn('tbReload', function () { var A = act(); if (A) A.reload(); });
  bindBtn('tbSwitch', function () { var A = act(); if (A) A.cycleWeapon(1); });
  bindBtn('tbCrouch', function () { var A = act(); if (A) A.toggleCrouch(); refreshState(); });
  bindBtn('tbView', function () { var A = act(); if (A) A.cycleView(); });
  bindBtn('tbBuy', function () { scoreboardToggled = false; var A = act(); if (A) { A.toggleScoreboard(false); A.toggleBuy(); } refreshState(); });
  bindBtn('tbAct', function () { var A = act(); if (A) A.setInteract(true); }, function () { var A = act(); if (A) A.setInteract(false); });
  bindBtn('tbTab', function () {
    scoreboardToggled = !scoreboardToggled;
    var A = act(); if (A) A.toggleScoreboard(scoreboardToggled);
    refreshState();
  });
  var sbEl = document.getElementById('scoreboard');
  if (sbEl) {
    sbEl.addEventListener('click', function () {
      if (scoreboardToggled) {
        scoreboardToggled = false;
        var A = act(); if (A) A.toggleScoreboard(false);
        refreshState();
      }
    });
  }
  bindBtn('tbGuide', function () { openGuideOverlay('mob'); });
  bindBtn('tbPause', function () { scoreboardToggled = false; var A = act(); if (A) { A.toggleScoreboard(false); A.pause(); } refreshState(); });

  window.addEventListener('blur', function () { resetMove(); camTouchId = null; fireTouchId = null; mouseFireHeld = false; pinchActive = false; });

  if (isMobileUI()) {
    var A0 = act();
    if (A0 && A0.setBloom) A0.setBloom(false);
  }
  syncModeButtons();
  setInterval(refreshState, 200);
  window.addEventListener('resize', function () { syncModeButtons(); refreshState(); });

  /* v5.1 全屏與主畫面 App 模式支援 */
  (function initRbmkFullscreen() {
    if (window.top !== window.self) {
      var hl = document.getElementById('topHallLink');
      if (hl) hl.style.display = 'none';
    }
    function checkSA() {
      var isSA = !!(window.navigator.standalone ||
        (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches)));
      document.body.classList.toggle('is-standalone', isSA);
    }
    checkSA();
    var topFs = document.getElementById('topFsBtn');
    var tbFs = document.getElementById('tbFs');
    var toast = document.getElementById('fsGuideToast');
    var closeBtn = document.getElementById('fsgCloseBtn');
    function syncFsTxt() {
      checkSA();
      var inFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      var lbl = inFs ? tr('⛶ 退出') : tr('⛶ 全屏');
      if (topFs) topFs.textContent = lbl;
      if (tbFs) tbFs.textContent = lbl;
    }
    function triggerFs() {
      var targetEl = document.documentElement;
      try { if (window.top !== window.self && window.parent && window.parent.document) targetEl = window.parent.document.documentElement; } catch (e) {}
      var docObj = targetEl.ownerDocument || document;
      var inFs = !!(docObj.fullscreenElement || docObj.webkitFullscreenElement);
      if (inFs) {
        if (docObj.exitFullscreen) docObj.exitFullscreen().catch(function(){});
        else if (docObj.webkitExitFullscreen) docObj.webkitExitFullscreen();
        return;
      }
      var req = targetEl.requestFullscreen || targetEl.webkitRequestFullscreen;
      if (req) {
        try {
          var p = req.call(targetEl);
          if (p && p.then) {
            p.then(function () {
              if (screen.orientation && screen.orientation.unlock) {
                try { screen.orientation.unlock(); } catch (e) {}
              }
              window.dispatchEvent(new Event('resize'));
            }).catch(function () {
              if (toast) toast.classList.add('show');
            });
          }
          return;
        } catch (e) {}
      }
      if (toast) toast.classList.add('show');
    }
    if (topFs) topFs.addEventListener('click', triggerFs);
    if (tbFs) tbFs.addEventListener('click', triggerFs);
    if (closeBtn && toast) {
      closeBtn.addEventListener('click', function () { toast.classList.remove('show'); });
      toast.addEventListener('click', function (e) { if (e.target === toast) toast.classList.remove('show'); });
    }
    document.addEventListener('fullscreenchange', syncFsTxt);
    document.addEventListener('webkitfullscreenchange', syncFsTxt);
    setInterval(syncFsTxt, 1200);
    syncFsTxt();
  })();

  refreshState();
})();
