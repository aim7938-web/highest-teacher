// 다리 파일 — 화면의 google.script.run.함수(...) 부름을 구글 대신 새 서버(Supabase)로 보낸다 (2026-11-27 2단계)
// 화면 코드는 그대로 두고, 이 파일을 화면보다 먼저 읽히기만 하면 된다.
// 지원하는 모양: google.script.run.withSuccessHandler(f).withFailureHandler(g).함수(인자...)
(function () {
  // 어느 서버로 보낼지는 <script src="bridge.js" data-api="…">에 적는다 (선생님 highest / 학부모 highest-parent)
  var me = document.currentScript;
  var API = (me && me.getAttribute('data-api')) || 'https://bqdazkvxecfpwecquznb.supabase.co/functions/v1/highest';
  // 마지막 부름의 걸린 시간 (시험 화면이 보여 준다)
  window.HIGHEST_LAST = { fn: '', ms: 0, serverMs: 0, bytes: 0 };

  function call(fn, args, ok, bad) {
    var t0 = performance.now();
    // text/plain = 브라우저가 미리 묻는 한 번(preflight)을 건너뛴다
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ fn: fn, args: args }) })
      .then(function (res) {
        var serverMs = Number(res.headers.get('X-Server-Ms') || 0);
        return res.text().then(function (text) {
          window.HIGHEST_LAST = { fn: fn, ms: Math.round(performance.now() - t0), serverMs: serverMs, bytes: text.length };
          var j = JSON.parse(text);
          if (j.ok) { if (ok) ok(j.v); } else if (bad) bad(new Error(j.error)); else console.error(j.error);
        });
      })
      .catch(function (e) { if (bad) bad(new Error('서버에 닿지 못했습니다. 인터넷 연결을 확인해 주세요.')); else console.error(e); });
  }

  function runner(ok, bad) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (f) { return runner(f, bad); };
        if (name === 'withFailureHandler') return function (f) { return runner(ok, f); };
        if (name === 'withUserObject') return function () { return runner(ok, bad); };
        return function () { call(String(name), Array.prototype.slice.call(arguments), ok, bad); };
      },
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = runner(null, null);
  // google.script.url.getLocation (주소 끝 ?sso= 등을 읽는 곳)
  window.google.script.url = {
    getLocation: function (cb) {
      var p = {}, ps = {};
      new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; (ps[k] = ps[k] || []).push(v); });
      cb({ hash: location.hash.slice(1), parameter: p, parameters: ps });
    },
  };
})();
