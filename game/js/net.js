/* net.js —— 連線介面預留（V5.0 單機／電腦手機雙端版，預留 host/join/快照介面）
 *
 * 之後要接 WebSocket / WebRTC 時，只要替換 NET 內部的 transport，
 * game.js 只需要在每個固定 tick 呼叫 NET.pushSnapshot()，並在
 * 收到遠端快照時呼叫 NET.onSnapshot 回呼即可。
 */
(function () {
  'use strict';

  var NET = {
    version: 5,
    enabled: false,
    status: 'offline',       // offline | hosting | joining | connected | error
    room: null,
    peers: 0,
    tickRate: 20,
    lastSnapshot: null,
    onSnapshot: null,

    isAvailable: function () { return false; },

    host: function () {
      NET.status = 'error';
      return { ok: false, reason: 'V5.0 為單機雙端版，多人即時連線介面已預留' };
    },

    join: function () {
      NET.status = 'error';
      return { ok: false, reason: 'V5.0 為單機雙端版，多人即時連線介面已預留' };
    },

    leave: function () {
      NET.status = 'offline';
      NET.room = null;
      NET.peers = 0;
    },

    pushSnapshot: function (state) {
      NET.lastSnapshot = state;
      return state;
    },

    applySnapshot: function (snap) {
      NET.lastSnapshot = snap;
      if (typeof NET.onSnapshot === 'function') NET.onSnapshot(snap);
    }
  };

  window.NET = NET;
})();
