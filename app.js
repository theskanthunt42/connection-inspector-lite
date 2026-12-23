/* Connection Inspector Lite - Strict ES3 Compatible Engine */
/* Works on legacy handsets (N900, iOS 4+, Android 2.3+, Symbian, KaiOS) and IE 6-11 / old Firefox / Safari. */
(function () {
  var CI = (window.ConnLite = window.ConnLite || {});

  /* ---- ES3 Utilities ---- */
  function safeCall(fn, fallback) {
    try {
      var v = fn();
      return v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function trimStr(s) {
    if (s === null || s === undefined) { return ''; }
    return String(s).replace(/^\s+|\s+$/g, '');
  }

  function startsWithStr(s, prefix) {
    s = String(s);
    prefix = String(prefix);
    return s.indexOf(prefix) === 0;
  }

  function containsStr(hay, needle) {
    return String(hay).indexOf(String(needle)) !== -1;
  }

  function indexOfArr(arr, item) {
    var i;
    for (i = 0; i < arr.length; i++) {
      if (arr[i] === item) { return i; }
    }
    return -1;
  }

  function escapeHtml(v) {
    if (v === null || v === undefined) { return ''; }
    return String(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getEl(id) {
    return document.getElementById ? document.getElementById(id) : null;
  }

  function setHtml(id, html) {
    var el = getEl(id);
    if (el) { el.innerHTML = html; }
  }

  function setText(id, text) {
    var el = getEl(id);
    if (!el) { return; }
    if (typeof el.textContent === 'string') {
      el.textContent = text;
    } else {
      el.innerText = text;
    }
  }

  function addEvt(el, type, fn) {
    if (!el) { return; }
    if (el.addEventListener) {
      el.addEventListener(type, fn, false);
    } else if (el.attachEvent) {
      el.attachEvent('on' + type, fn);
    } else {
      el['on' + type] = fn;
    }
  }

  function getTarget(e) {
    e = e || window.event;
    if (!e) { return null; }
    return e.target || e.srcElement || null;
  }

  function hasClass(el, cls) {
    if (!el || !el.className) { return false; }
    return containsStr(' ' + el.className + ' ', ' ' + cls + ' ');
  }

  function addClass(el, cls) {
    if (!el || hasClass(el, cls)) { return; }
    el.className = trimStr((el.className || '') + ' ' + cls);
  }

  function removeClass(el, cls) {
    if (!el || !el.className) { return; }
    var re = new RegExp('(^|\\s+)' + cls + '(\\s+|$)', 'g');
    el.className = trimStr(el.className.replace(re, ' '));
  }

  function nowMs() {
    if (window.performance && typeof window.performance.now === 'function') {
      return window.performance.now();
    }
    return new Date().getTime();
  }

  function fmtMs(ms) {
    if (ms === null || ms === undefined || isNaN(ms) || ms < 0) { return 'N/A'; }
    if (ms < 10) { return (Math.round(ms * 10) / 10) + ' ms'; }
    return Math.round(ms) + ' ms';
  }

  function fmtBytes(b) {
    if (b === null || b === undefined || isNaN(b) || b < 0) { return 'N/A'; }
    if (b === 0) { return '0 B'; }
    var units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0;
    var val = b;
    while (val >= 1024 && i < units.length - 1) {
      val = val / 1024;
      i++;
    }
    return (Math.round(val * 100) / 100) + ' ' + units[i];
  }

  function fmtUtcOffset(offsetMin) {
    var sign = offsetMin <= 0 ? '+' : '-';
    var abs = Math.abs(offsetMin);
    var h = Math.floor(abs / 60);
    var m = abs % 60;
    return 'UTC' + sign + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function fmtTimeStr(d) {
    var h = d.getHours();
    var m = d.getMinutes();
    var s = d.getSeconds();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function safeJsonParse(txt) {
    if (window.JSON && typeof window.JSON.parse === 'function') {
      try {
        return window.JSON.parse(txt);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  function parseQueryFlags() {
    var q = safeCall(function () { return window.location.search || ''; }, '');
    var out = { local: false, dark: false, tor: false };
    if (!q || q.length < 2) { return out; }
    var parts = q.substring(1).split('&');
    var i, kv;
    for (i = 0; i < parts.length; i++) {
      kv = parts[i].split('=');
      if (kv[0] === 'local' && kv[1] === '1') { out.local = true; }
      if (kv[0] === 'dark' && kv[1] === '1') { out.dark = true; }
      if (kv[0] === 'tor' && kv[1] === '1') { out.tor = true; }
    }
    return out;
  }

  function badge(text, cls) {
    return '<span class="b b-' + (cls || 'dim') + '">' + escapeHtml(text) + '</span>';
  }

  function boolBadge(val, tText, fText) {
    if (val === true) { return badge(tText || 'Yes', 'ok'); }
    if (val === false) { return badge(fText || 'No', 'bad'); }
    return badge('N/A', 'dim');
  }

  function kvRow(k, vHtml) {
    return '<tr><th>' + escapeHtml(k) + '</th><td class="wrap">' + vHtml + '</td></tr>';
  }

  function kvTable(rows) {
    return '<div class="table-scroll"><table class="kv"><tbody>' + rows.join('') + '</tbody></table></div>';
  }

  function detectIpType(ip) {
    if (!ip) { return null; }
    return containsStr(ip, ':') ? 'IPv6' : 'IPv4';
  }

  function formatAsn(val) {
    if (val === null || val === undefined || val === '') { return null; }
    var s = trimStr(String(val));
    if (!s) { return null; }
    return /^AS/i.test(s) ? s.toUpperCase() : 'AS' + s;
  }

  function toNum(v) {
    if (typeof v === 'number' && !isNaN(v)) { return v; }
    if (typeof v === 'string' && trimStr(v) !== '') {
      var n = Number(v);
      return !isNaN(n) ? n : null;
    }
    return null;
  }

  /* ---- Legacy HTTP & JSONP Transports ---- */
  function createXhr(isSameOrigin) {
    if (typeof window.XMLHttpRequest !== 'undefined') {
      var xhr = new window.XMLHttpRequest();
      if (isSameOrigin || ('withCredentials' in xhr)) {
        return { kind: 'xhr', obj: xhr };
      }
      if (typeof window.XDomainRequest !== 'undefined') {
        return { kind: 'xdr', obj: new window.XDomainRequest() };
      }
      return { kind: 'xhr', obj: xhr };
    }
    if (typeof window.XDomainRequest !== 'undefined' && !isSameOrigin) {
      return { kind: 'xdr', obj: new window.XDomainRequest() };
    }
    if (typeof window.ActiveXObject !== 'undefined') {
      return safeCall(function () {
        return { kind: 'ax', obj: new window.ActiveXObject('Microsoft.XMLHTTP') };
      }, null);
    }
    return null;
  }

  function httpGet(url, timeoutMs, isSameOrigin, cb) {
    var done = false;
    var t0 = nowMs();
    var timer = null;
    var wrap = createXhr(isSameOrigin);

    function finish(err, text, status, transport) {
      if (done) { return; }
      done = true;
      if (timer) { clearTimeout(timer); }
      cb(err, text, status, Math.round(nowMs() - t0), transport);
    }

    if (!wrap) {
      finish('no XHR', null, 0, 'none');
      return;
    }

    var req = wrap.obj;
    timer = setTimeout(function () {
      safeCall(function () { req.abort(); }, null);
      finish('timeout', null, 0, wrap.kind);
    }, timeoutMs || 5500);

    try {
      if (wrap.kind === 'xdr') {
        req.onload = function () { finish(null, req.responseText, 200, 'XDomainRequest'); };
        req.onerror = function () { finish('error/CORS', null, 0, 'XDomainRequest'); };
        req.ontimeout = function () { finish('timeout', null, 0, 'XDomainRequest'); };
        req.open('GET', url);
        req.send();
      } else {
        req.onreadystatechange = function () {
          if (req.readyState !== 4) { return; }
          if (req.status >= 200 && req.status < 300) {
            finish(null, req.responseText, req.status, wrap.kind === 'ax' ? 'ActiveX' : 'XHR');
          } else if (req.status === 0) {
            finish('blocked/CORS', null, 0, wrap.kind === 'ax' ? 'ActiveX' : 'XHR');
          } else {
            finish('HTTP ' + req.status, null, req.status, wrap.kind === 'ax' ? 'ActiveX' : 'XHR');
          }
        };
        req.open('GET', url, true);
        req.send(null);
      }
    } catch (e) {
      finish('exception/CORS', null, 0, wrap.kind);
    }
  }

  var jsonpSeq = 0;
  function jsonpGet(url, timeoutMs, cb) {
    var done = false;
    var t0 = nowMs();
    var cbName = '_ciJsonp' + (++jsonpSeq) + '_' + new Date().getTime();
    var script = document.createElement('script');
    var sep = containsStr(url, '?') ? '&' : '?';
    var timer = null;
    var head = document.getElementsByTagName('head')[0] || document.body;

    function cleanup() {
      if (timer) { clearTimeout(timer); }
      safeCall(function () { delete window[cbName]; }, function () { window[cbName] = undefined; });
      if (script && script.parentNode) {
        safeCall(function () { script.parentNode.removeChild(script); }, null);
      }
    }

    function finish(err, data) {
      if (done) { return; }
      done = true;
      cleanup();
      cb(err, data, Math.round(nowMs() - t0));
    }

    window[cbName] = function (data) {
      finish(null, data);
    };

    timer = setTimeout(function () {
      finish('JSONP timeout', null);
    }, timeoutMs || 5500);

    script.onerror = function () {
      finish('JSONP failed', null);
    };
    script.type = 'text/javascript';
    script.src = url + sep + 'callback=' + cbName;
    if (head) {
      head.appendChild(script);
    } else {
      finish('no DOM head', null);
    }
  }

  /* ---- Era Detection (safe string-evaluated probes) ---- */
  function probeSyntax(code) {
    try {
      var fn = new Function(code);
      return Boolean(fn());
    } catch (e) {
      return false;
    }
  }

  function detectJsEra() {
    var hasEs5 = Boolean(
      typeof Array.prototype.forEach === 'function' &&
      window.JSON && typeof window.JSON.parse === 'function'
    );
    var hasEs6 = probeSyntax('var f = function(){ return 1; }; var a = function() { let x = 2; const g = () => x; return g(); }; return a() === 2;');
    var hasEs2017 = probeSyntax('return typeof (async function(){}) === "function";');
    var hasEs2020 = probeSyntax('var o = {a: 1}; return o?.a === 1 && (null ?? 5) === 5;');
    var hasModern = Boolean(
      typeof Array.prototype.at === 'function' &&
      typeof window.structuredClone === 'function'
    );

    var label = 'ES3 (Legacy)';
    if (hasModern && hasEs2020) { label = 'Modern (ES2022+)'; }
    else if (hasEs2020) { label = 'ES2020+'; }
    else if (hasEs2017) { label = 'ES2017 (async/await)'; }
    else if (hasEs6) { label = 'ES6 / ES2015'; }
    else if (hasEs5) { label = 'ES5 (2009)'; }

    return {
      label: label,
      es5: hasEs5,
      es6: hasEs6,
      es2017: hasEs2017,
      es2020: hasEs2020,
      modern: hasModern
    };
  }

  function testCssProp(prop, val) {
    return safeCall(function () {
      var div = document.createElement('div');
      if (!div || !div.style) { return false; }
      if (!(prop in div.style)) { return false; }
      if (val !== undefined) {
        div.style[prop] = val;
        return div.style[prop] !== '';
      }
      return true;
    }, false);
  }

  function cssSupportsRule(query) {
    return safeCall(function () {
      return Boolean(window.CSS && typeof window.CSS.supports === 'function' && window.CSS.supports(query));
    }, false);
  }

  function detectCssEra() {
    var borderRadius = testCssProp('borderRadius') || testCssProp('WebkitBorderRadius') || testCssProp('MozBorderRadius');
    var flexbox = testCssProp('flexWrap') || testCssProp('WebkitFlexWrap') || testCssProp('msFlexWrap');
    var cssVars = cssSupportsRule('--ci-test: 1');
    var cssGrid = testCssProp('gridTemplateColumns') || testCssProp('msGridColumns');
    var modernCss = cssSupportsRule('container-type: inline-size') || cssSupportsRule('selector(:has(*))');

    var label = 'CSS 2.1 (Classic)';
    if (modernCss && cssGrid) { label = 'Modern CSS (Container / :has)'; }
    else if (cssGrid) { label = 'CSS Grid Era'; }
    else if (cssVars && flexbox) { label = 'CSS3 + Variables & Flex'; }
    else if (flexbox) { label = 'CSS3 + Flexbox'; }
    else if (borderRadius) { label = 'CSS3 Basic'; }

    return {
      label: label,
      borderRadius: borderRadius,
      flexbox: flexbox,
      cssVars: cssVars,
      cssGrid: cssGrid,
      modernCss: modernCss
    };
  }

  /* ---- Browser & Legacy Parsing ---- */
  function parseUserAgent(ua) {
    var s = ua || '';
    var browser = 'Unknown';
    var ver = '';
    var engine = 'Unknown';
    var os = 'Unknown';
    var device = 'Desktop';
    var m;

    if (containsStr(s, 'MSIE ') || containsStr(s, 'Trident/')) {
      engine = 'Trident';
      m = s.match(/MSIE\s([\d.]+)/i);
      if (m) { browser = 'Internet Explorer'; ver = m[1]; }
      else {
        m = s.match(/rv:([\d.]+)/i);
        browser = 'Internet Explorer';
        ver = m ? m[1] : '11';
      }
    } else if (window.opera || containsStr(s, 'Presto/')) {
      engine = 'Presto';
      browser = 'Opera (Presto)';
      m = s.match(/Version\/([\d.]+)/i) || s.match(/Opera[\/ ]([\d.]+)/i);
      ver = m ? m[1] : '';
    } else if ((m = s.match(/EdgA?\/([\d.]+)/i))) {
      browser = 'Edge'; ver = m[1]; engine = 'Blink';
    } else if ((m = s.match(/OPR\/([\d.]+)/i))) {
      browser = 'Opera'; ver = m[1]; engine = 'Blink';
    } else if ((m = s.match(/Maemo Browser\s([\d.]+)/i)) || containsStr(s, 'MicroB')) {
      browser = 'MicroB (Maemo)'; ver = m ? m[1] : ''; engine = 'Gecko';
    } else if ((m = s.match(/TenFourFox\/([\d.]+)/i))) {
      browser = 'TenFourFox'; ver = m[1]; engine = 'Gecko';
    } else if ((m = s.match(/Fennec\/([\d.]+)/i))) {
      browser = 'Fennec (Firefox Mobile)'; ver = m[1]; engine = 'Gecko';
    } else if ((m = s.match(/(?:Firefox|FxiOS)\/([\d.]+)/i))) {
      browser = 'Firefox'; ver = m[1]; engine = 'Gecko';
    } else if ((m = s.match(/(?:Chrome|CriOS)\/([\d.]+)/i))) {
      browser = 'Chrome'; ver = m[1]; engine = 'Blink/WebKit';
    } else if ((m = s.match(/Version\/([\d.]+).*Safari/i))) {
      browser = 'Safari'; ver = m[1]; engine = 'WebKit';
    } else if (containsStr(s, 'AppleWebKit')) {
      engine = 'WebKit';
      browser = containsStr(s, 'Android') ? 'Android Browser' : (containsStr(s, 'Kindle') ? 'Kindle Browser' : 'WebKit Browser');
    } else if (containsStr(s, 'Gecko/')) {
      engine = 'Gecko';
      browser = 'Gecko Browser';
    }

    if (containsStr(s, 'Maemo') || containsStr(s, 'N900')) { os = 'Maemo (Nokia N900)'; device = 'Handset'; }
    else if (containsStr(s, 'Symbian') || containsStr(s, 'Series60')) { os = 'Symbian S60'; device = 'Handset'; }
    else if (containsStr(s, 'BlackBerry') || containsStr(s, 'BB10')) { os = 'BlackBerry'; device = 'Handset'; }
    else if (containsStr(s, 'KAIOS')) { os = 'KaiOS'; device = 'Handset'; }
    else if (containsStr(s, 'Kindle') || containsStr(s, 'Silk/')) { os = 'Kindle / FireOS'; device = 'E-Reader / Tablet'; }
    else if (containsStr(s, 'PlayStation Vita')) { os = 'PS Vita'; device = 'Handheld'; }
    else if (containsStr(s, 'PSP')) { os = 'PSP'; device = 'Handheld'; }
    else if (containsStr(s, 'Nintendo 3DS')) { os = 'Nintendo 3DS'; device = 'Handheld'; }
    else if (containsStr(s, 'iPhone') || containsStr(s, 'iPod')) {
      m = s.match(/OS\s([\d_]+)/i);
      os = 'iOS' + (m ? ' ' + m[1].replace(/_/g, '.') : '');
      device = 'Handset';
    } else if (containsStr(s, 'iPad')) {
      m = s.match(/OS\s([\d_]+)/i);
      os = 'iPadOS/iOS' + (m ? ' ' + m[1].replace(/_/g, '.') : '');
      device = 'Tablet';
    } else if (containsStr(s, 'Android')) {
      m = s.match(/Android\s([\d.]+)/i);
      os = 'Android' + (m ? ' ' + m[1] : '');
      device = containsStr(s, 'Mobile') ? 'Handset' : 'Tablet';
    } else if (containsStr(s, 'Windows NT')) {
      m = s.match(/Windows NT\s([\d.]+)/i);
      var nt = { '10.0': '10/11', '6.3': '8.1', '6.2': '8', '6.1': '7', '6.0': 'Vista', '5.1': 'XP', '5.0': '2000' };
      os = 'Windows ' + (m ? (nt[m[1]] || m[1]) : '');
    } else if (containsStr(s, 'Mac OS X')) {
      m = s.match(/Mac OS X\s([\d_.]+)/i);
      os = 'macOS/OS X' + (m ? ' ' + m[1].replace(/_/g, '.') : '');
    } else if (containsStr(s, 'PPC') || containsStr(s, 'PowerPC')) {
      os = 'Linux/Mac PowerPC';
    } else if (containsStr(s, 'Linux')) {
      os = 'Linux';
    }

    return {
      browser: browser,
      version: ver,
      label: ver ? browser + ' ' + ver : browser,
      engine: engine,
      os: os,
      device: device
    };
  }

  function getPluginsSummary() {
    return safeCall(function () {
      var list = navigator.plugins;
      if (!list || !list.length) { return []; }
      var names = [];
      var i, n;
      for (i = 0; i < list.length && i < 15; i++) {
        n = list[i] && list[i].name ? String(list[i].name) : '';
        if (n && indexOfArr(names, n) === -1) { names.push(n); }
      }
      return names;
    }, []);
  }

  function collectBrowserInfo() {
    var ua = safeCall(function () { return navigator.userAgent || 'Unknown'; }, 'Unknown');
    var parsed = parseUserAgent(ua);
    var d = new Date();
    var tzOffsetMin = d.getTimezoneOffset();
    var tzName = safeCall(function () {
      if (window.Intl && window.Intl.DateTimeFormat) {
        return window.Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
      }
      return 'Unavailable (no Intl)';
    }, 'Unavailable');
    var javaOn = safeCall(function () {
      return typeof navigator.javaEnabled === 'function' ? navigator.javaEnabled() : null;
    }, null);
    var dnt = safeCall(function () {
      var v = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      if (v === '1' || v === 'yes') { return 'Enabled (1)'; }
      if (v === '0' || v === 'no') { return 'Disabled (0)'; }
      return 'Unspecified';
    }, 'Unavailable');

    return {
      ua: ua,
      parsed: parsed,
      vendor: safeCall(function () { return navigator.vendor || '(empty)'; }, 'N/A'),
      platform: safeCall(function () { return navigator.platform || '(empty)'; }, 'N/A'),
      language: safeCall(function () { return navigator.language || navigator.userLanguage || 'Unknown'; }, 'Unknown'),
      cookieEnabled: safeCall(function () { return Boolean(navigator.cookieEnabled); }, null),
      online: safeCall(function () { return typeof navigator.onLine === 'boolean' ? navigator.onLine : null; }, null),
      dnt: dnt,
      gpc: safeCall(function () { return typeof navigator.globalPrivacyControl === 'boolean' ? (navigator.globalPrivacyControl ? 'Enabled' : 'Disabled') : 'N/A'; }, 'N/A'),
      webdriver: safeCall(function () { return Boolean(navigator.webdriver); }, false),
      compatMode: safeCall(function () { return document.compatMode === 'BackCompat' ? 'BackCompat (Quirks Mode)' : (document.compatMode || 'Unknown'); }, 'Unknown'),
      docMode: safeCall(function () { return document.documentMode || null; }, null),
      activeX: typeof window.ActiveXObject !== 'undefined',
      javaEnabled: javaOn,
      plugins: getPluginsSummary(),
      protocol: safeCall(function () { return window.location.protocol || 'N/A'; }, 'N/A'),
      origin: safeCall(function () { return window.location.origin || (window.location.protocol + '//' + window.location.host); }, 'N/A'),
      referrer: safeCall(function () { return document.referrer || '(none)'; }, 'N/A'),
      secureContext: safeCall(function () { return typeof window.isSecureContext === 'boolean' ? window.isSecureContext : (window.location.protocol === 'https:'); }, false),
      tzName: tzName,
      tzOffsetMin: tzOffsetMin,
      tzOffsetStr: fmtUtcOffset(tzOffsetMin),
      localTime: d.toString(),
      jsEra: detectJsEra(),
      cssEra: detectCssEra()
    };
  }

  /* ---- Hardware, Screen, Battery & Storage ---- */
  function getViewport() {
    var w = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || (document.body && document.body.clientWidth) || 0;
    var h = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || (document.body && document.body.clientHeight) || 0;
    return { w: w, h: h };
  }

  function getWebGlBrief() {
    return safeCall(function () {
      var c = document.createElement('canvas');
      if (!c || !c.getContext) { return { supported: false, webgl2: false, renderer: 'Unavailable' }; }
      var gl = c.getContext('webgl2');
      var is2 = Boolean(gl);
      if (!gl) { gl = c.getContext('webgl') || c.getContext('experimental-webgl'); }
      if (!gl) { return { supported: false, webgl2: false, renderer: 'Unavailable' }; }
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      var renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      var vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose && lose.loseContext) { lose.loseContext(); }
      return { supported: true, webgl2: is2, vendor: vendor || 'Unknown', renderer: renderer || 'Unknown' };
    }, { supported: false, webgl2: false, renderer: 'Unavailable' });
  }

  function testStorageWrite(kind) {
    return safeCall(function () {
      var s = window[kind];
      if (!s) { return { ok: false, keys: 0 }; }
      var k = '__ci_lite_t__';
      s.setItem(k, '1');
      var ok = s.getItem(k) === '1';
      s.removeItem(k);
      return { ok: ok, keys: s.length || 0 };
    }, { ok: false, keys: 0 });
  }

  function testCookieWrite() {
    return safeCall(function () {
      var n = '__ci_lite_c__';
      document.cookie = n + '=1; path=/';
      var ok = containsStr(document.cookie, n + '=1');
      document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      return ok;
    }, false);
  }

  function collectHardwareInfo() {
    var vp = getViewport();
    var scr = window.screen || {};
    var legacyBat = safeCall(function () { return navigator.battery || navigator.mozBattery || navigator.webkitBattery || null; }, null);
    var batInfo = { supported: false, text: 'Unavailable' };
    if (legacyBat && typeof legacyBat.level === 'number') {
      batInfo = {
        supported: true,
        text: Math.round(legacyBat.level * 100) + '% (' + (legacyBat.charging ? 'Charging' : 'On battery') + ')'
      };
    }

    var netConn = safeCall(function () { return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null; }, null);
    var netConnText = 'Unavailable';
    if (netConn) {
      var parts = [];
      if (netConn.effectiveType) { parts.push(String(netConn.effectiveType).toUpperCase()); }
      else if (netConn.type) { parts.push(String(netConn.type)); }
      if (typeof netConn.downlink === 'number') { parts.push(netConn.downlink + ' Mbps'); }
      if (typeof netConn.rtt === 'number') { parts.push('RTT ' + netConn.rtt + ' ms'); }
      netConnText = parts.length ? parts.join(' / ') : 'API present';
    }

    var orient = safeCall(function () {
      if (scr.orientation && scr.orientation.type) { return scr.orientation.type; }
      if (typeof window.orientation === 'number') { return window.orientation + ' deg'; }
      return vp.w >= vp.h ? 'landscape' : 'portrait';
    }, 'Unknown');

    return {
      screenW: scr.width || 0,
      screenH: scr.height || 0,
      availW: scr.availWidth || 0,
      availH: scr.availHeight || 0,
      vpW: vp.w,
      vpH: vp.h,
      colorDepth: scr.colorDepth || 0,
      dpr: window.devicePixelRatio || 1,
      orient: orient,
      touchPoints: safeCall(function () { return navigator.maxTouchPoints || 0; }, 0),
      cores: safeCall(function () { return typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null; }, null),
      memory: safeCall(function () { return typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null; }, null),
      netConnText: netConnText,
      battery: batInfo,
      webgl: getWebGlBrief(),
      cookieWrite: testCookieWrite(),
      localStore: testStorageWrite('localStorage'),
      sessionStore: testStorageWrite('sessionStorage'),
      indexedDb: safeCall(function () { return Boolean(window.indexedDB || window.webkitIndexedDB || window.mozIndexedDB); }, false),
      webSql: safeCall(function () { return typeof window.openDatabase === 'function'; }, false),
      appCache: safeCall(function () { return Boolean(window.applicationCache); }, false),
      serviceWorker: safeCall(function () { return Boolean(navigator.serviceWorker); }, false)
    };
  }

  function fetchModernBattery(cb) {
    if (typeof navigator.getBattery !== 'function') { return; }
    safeCall(function () {
      var p = navigator.getBattery();
      if (p && typeof p.then === 'function') {
        p.then(function (bat) {
          if (bat && typeof bat.level === 'number') {
            cb({
              supported: true,
              text: Math.round(bat.level * 100) + '% (' + (bat.charging ? 'Charging' : 'On battery') + ')'
            });
          }
        }, function () {});
      }
    }, null);
  }

  /* ---- Navigation Timing (Modern L2 + Legacy performance.timing) ---- */
  function collectTiming() {
    var perf = window.performance;
    if (!perf) { return { supported: false }; }
    var entry = safeCall(function () {
      return perf.getEntriesByType ? perf.getEntriesByType('navigation')[0] : null;
    }, null);
    if (entry && typeof entry.loadEventEnd === 'number') {
      return {
        supported: true,
        source: 'NavigationTiming L2',
        proto: entry.nextHopProtocol || '(unknown)',
        dns: Math.max(0, entry.domainLookupEnd - entry.domainLookupStart),
        connect: Math.max(0, entry.connectEnd - entry.connectStart),
        ttfb: Math.max(0, entry.responseStart - entry.requestStart),
        total: Math.max(entry.loadEventEnd || 0, entry.domComplete || 0, entry.responseEnd || 0),
        bytes: typeof entry.transferSize === 'number' ? entry.transferSize : null
      };
    }
    var t = perf.timing;
    if (t && t.navigationStart) {
      var end = t.loadEventEnd || t.domComplete || t.responseEnd || 0;
      return {
        supported: true,
        source: 'Legacy performance.timing',
        proto: '(N/A)',
        dns: t.domainLookupEnd && t.domainLookupStart ? Math.max(0, t.domainLookupEnd - t.domainLookupStart) : 0,
        connect: t.connectEnd && t.connectStart ? Math.max(0, t.connectEnd - t.connectStart) : 0,
        ttfb: t.responseStart && t.requestStart ? Math.max(0, t.responseStart - t.requestStart) : 0,
        total: end > t.navigationStart ? (end - t.navigationStart) : 0,
        bytes: null
      };
    }
    return { supported: false };
  }

  /* ---- 3-Tier Compatibility Matrix ---- */
  function canPlayMedia(tag, mime) {
    return safeCall(function () {
      var el = document.createElement(tag);
      if (!el || typeof el.canPlayType !== 'function') { return false; }
      var r = el.canPlayType(mime);
      return r === 'probably' || r === 'maybe';
    }, false);
  }

  function collectCapabilities(br, hw) {
    var hasCorsXhr = safeCall(function () {
      return typeof window.XMLHttpRequest !== 'undefined' && ('withCredentials' in new window.XMLHttpRequest());
    }, false);
    var hasCanvas = safeCall(function () {
      var c = document.createElement('canvas');
      return Boolean(c && c.getContext && c.getContext('2d'));
    }, false);
    var hasSvg = safeCall(function () {
      return Boolean(document.createElementNS && document.createElementNS('http://www.w3.org/2000/svg', 'svg').createSVGRect);
    }, false);

    return [
      /* Tier 1: Core Web & JS Era */
      { tier: 'Tier 1: Core Web & JS', name: 'addEventListener', ok: Boolean(document.addEventListener) },
      { tier: 'Tier 1: Core Web & JS', name: 'querySelector', ok: Boolean(document.querySelector) },
      { tier: 'Tier 1: Core Web & JS', name: 'XMLHttpRequest', ok: typeof window.XMLHttpRequest !== 'undefined' },
      { tier: 'Tier 1: Core Web & JS', name: 'CORS XHR', ok: hasCorsXhr },
      { tier: 'Tier 1: Core Web & JS', name: 'XDomainRequest (IE8-9)', ok: typeof window.XDomainRequest !== 'undefined' },
      { tier: 'Tier 1: Core Web & JS', name: 'JSON (Native)', ok: Boolean(window.JSON && window.JSON.parse) },
      { tier: 'Tier 1: Core Web & JS', name: 'Cookies', ok: hw.cookieWrite },
      { tier: 'Tier 1: Core Web & JS', name: 'localStorage', ok: hw.localStore.ok },
      { tier: 'Tier 1: Core Web & JS', name: 'sessionStorage', ok: hw.sessionStore.ok },
      { tier: 'Tier 1: Core Web & JS', name: 'ES5 (forEach/JSON)', ok: br.jsEra.es5 },
      { tier: 'Tier 1: Core Web & JS', name: 'ES6 (let / =>)', ok: br.jsEra.es6 },
      { tier: 'Tier 1: Core Web & JS', name: 'Promise', ok: typeof window.Promise === 'function' },
      { tier: 'Tier 1: Core Web & JS', name: 'Fetch API', ok: typeof window.fetch === 'function' },
      { tier: 'Tier 1: Core Web & JS', name: 'async / await', ok: br.jsEra.es2017 },
      { tier: 'Tier 1: Core Web & JS', name: 'Optional Chaining (?.)', ok: br.jsEra.es2020 },

      /* Tier 2: Layout, Graphics & Media */
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'Canvas 2D', ok: hasCanvas },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'Inline SVG', ok: hasSvg },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'CSS3 border-radius', ok: br.cssEra.borderRadius },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'Flexbox', ok: br.cssEra.flexbox },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'CSS Variables', ok: br.cssEra.cssVars },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'CSS Grid', ok: br.cssEra.cssGrid },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'WebGL 1', ok: hw.webgl.supported },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'WebGL 2', ok: hw.webgl.webgl2 },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'HTML5 Video', ok: safeCall(function () { return Boolean(document.createElement('video').canPlayType); }, false) },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'HTML5 Audio', ok: safeCall(function () { return Boolean(document.createElement('audio').canPlayType); }, false) },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'H.264 / MP4', ok: canPlayMedia('video', 'video/mp4; codecs="avc1.42E01E"') },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'WebM / VP8', ok: canPlayMedia('video', 'video/webm; codecs="vp8"') },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'MP3 Audio', ok: canPlayMedia('audio', 'audio/mpeg') },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'Ogg Vorbis', ok: canPlayMedia('audio', 'audio/ogg; codecs="vorbis"') },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'Touch Events', ok: ('ontouchstart' in window) || hw.touchPoints > 0 },
      { tier: 'Tier 2: Layout, Graphics & Media', name: 'Pointer Events', ok: 'PointerEvent' in window },

      /* Tier 3: Modern & Embedded Hardware */
      { tier: 'Tier 3: Modern & Embedded', name: 'WebSockets', ok: typeof window.WebSocket === 'function' },
      { tier: 'Tier 3: Modern & Embedded', name: 'WebRTC', ok: Boolean(window.RTCPeerConnection || window.webkitRTCPeerConnection) },
      { tier: 'Tier 3: Modern & Embedded', name: 'Web Workers', ok: typeof window.Worker === 'function' },
      { tier: 'Tier 3: Modern & Embedded', name: 'Service Worker', ok: hw.serviceWorker },
      { tier: 'Tier 3: Modern & Embedded', name: 'IndexedDB', ok: hw.indexedDb },
      { tier: 'Tier 3: Modern & Embedded', name: 'WebSQL (Legacy)', ok: hw.webSql },
      { tier: 'Tier 3: Modern & Embedded', name: 'AppCache (Legacy)', ok: hw.appCache },
      { tier: 'Tier 3: Modern & Embedded', name: 'Geolocation', ok: Boolean(navigator.geolocation) },
      { tier: 'Tier 3: Modern & Embedded', name: 'DeviceOrientation', ok: 'DeviceOrientationEvent' in window },
      { tier: 'Tier 3: Modern & Embedded', name: 'Battery API', ok: Boolean(navigator.getBattery || navigator.battery || navigator.mozBattery) },
      { tier: 'Tier 3: Modern & Embedded', name: 'Vibration API', ok: typeof navigator.vibrate === 'function' },
      { tier: 'Tier 3: Modern & Embedded', name: 'Web Audio', ok: Boolean(window.AudioContext || window.webkitAudioContext) },
      { tier: 'Tier 3: Modern & Embedded', name: 'WebAssembly', ok: typeof window.WebAssembly === 'object' },
      { tier: 'Tier 3: Modern & Embedded', name: 'Web Crypto (Subtle)', ok: Boolean(window.crypto && window.crypto.subtle) },
      { tier: 'Tier 3: Modern & Embedded', name: 'Gamepad API', ok: typeof navigator.getGamepads === 'function' }
    ];
  }

  /* ---- Multi-Provider IP Lookup (with JSONP Fallback for Pre-CORS Browsers) ---- */
  function parseIpSb(d) {
    if (!d || !d.ip) { return null; }
    var loc = [];
    if (d.city) { loc.push(d.city); }
    if (d.region) { loc.push(d.region); }
    if (d.country_code || d.country) { loc.push(d.country_code || d.country); }
    return {
      ip: d.ip,
      type: detectIpType(d.ip),
      city: d.city || null,
      region: d.region || null,
      country: d.country || null,
      countryCode: d.country_code || null,
      locLabel: loc.length ? loc.join(', ') : null,
      asn: formatAsn(d.asn),
      isp: d.isp || d.asn_organization || null,
      org: d.asn_organization || d.isp || null,
      timezone: d.timezone || null,
      tzOffsetSec: typeof d.offset === 'number' ? d.offset : null,
      risk: null,
      edge: null
    };
  }

  function parseIpQuery(d) {
    if (!d || !d.ip) { return null; }
    var l = d.location || {};
    var i = d.isp || {};
    var r = d.risk || null;
    var loc = [];
    if (l.city) { loc.push(l.city); }
    if (l.state) { loc.push(l.state); }
    if (l.country_code || l.country) { loc.push(l.country_code || l.country); }
    return {
      ip: d.ip,
      type: detectIpType(d.ip),
      city: l.city || null,
      region: l.state || null,
      country: l.country || null,
      countryCode: l.country_code || null,
      locLabel: loc.length ? loc.join(', ') : null,
      asn: formatAsn(i.asn),
      isp: i.isp || i.org || null,
      org: i.org || i.isp || null,
      timezone: l.timezone || null,
      tzOffsetSec: null,
      risk: r ? {
        isProxy: typeof r.is_proxy === 'boolean' ? r.is_proxy : null,
        isVpn: typeof r.is_vpn === 'boolean' ? r.is_vpn : null,
        isTor: typeof r.is_tor === 'boolean' ? r.is_tor : null,
        isDatacenter: typeof r.is_datacenter === 'boolean' ? r.is_datacenter : null,
        riskScore: typeof r.risk_score === 'number' ? r.risk_score : null
      } : null,
      edge: null
    };
  }

  function parseFreeIpApi(d) {
    if (!d || !d.ipAddress) { return null; }
    var loc = [];
    if (d.cityName) { loc.push(d.cityName); }
    if (d.regionName) { loc.push(d.regionName); }
    if (d.countryCode || d.countryName) { loc.push(d.countryCode || d.countryName); }
    var tz = (d.timeZones && d.timeZones.length) ? d.timeZones[0] : (d.timeZone || null);
    return {
      ip: d.ipAddress,
      type: d.ipVersion ? ('IPv' + d.ipVersion) : detectIpType(d.ipAddress),
      city: d.cityName || null,
      region: d.regionName || null,
      country: d.countryName || null,
      countryCode: d.countryCode || null,
      locLabel: loc.length ? loc.join(', ') : null,
      asn: formatAsn(d.asn),
      isp: d.asnOrganization || null,
      org: d.asnOrganization || null,
      timezone: tz,
      tzOffsetSec: null,
      risk: typeof d.isProxy === 'boolean' ? {
        isProxy: d.isProxy,
        isVpn: null,
        isTor: null,
        isDatacenter: null,
        riskScore: null
      } : null,
      edge: null
    };
  }

  function parseGeoJs(d) {
    if (!d || !d.ip) { return null; }
    var loc = [];
    if (d.city) { loc.push(d.city); }
    if (d.region) { loc.push(d.region); }
    if (d.country_code || d.country) { loc.push(d.country_code || d.country); }
    return {
      ip: d.ip,
      type: detectIpType(d.ip),
      city: d.city || null,
      region: d.region || null,
      country: d.country || null,
      countryCode: d.country_code || null,
      locLabel: loc.length ? loc.join(', ') : null,
      asn: formatAsn(d.asn),
      isp: d.organization_name || d.organization || null,
      org: d.organization_name || d.organization || null,
      timezone: d.timezone || null,
      tzOffsetSec: null,
      risk: null,
      edge: null
    };
  }

  function parseCfTrace(text) {
    var lines = String(text || '').split(/\r?\n/);
    var map = {};
    var i, idx, k, v;
    for (i = 0; i < lines.length; i++) {
      idx = lines[i].indexOf('=');
      if (idx > 0) {
        k = trimStr(lines[i].substring(0, idx));
        v = trimStr(lines[i].substring(idx + 1));
        if (k) { map[k] = v; }
      }
    }
    if (!map.ip) { return null; }
    return {
      ip: map.ip,
      type: detectIpType(map.ip),
      city: null,
      region: null,
      country: null,
      countryCode: map.loc || null,
      locLabel: map.loc || null,
      asn: null,
      isp: null,
      org: null,
      timezone: null,
      tzOffsetSec: null,
      risk: null,
      edge: {
        colo: map.colo || null,
        http: map.http || null,
        tls: map.tls || null,
        warp: map.warp || null
      }
    };
  }

  function parseIpApiCo(d) {
    if (!d || d.error || !d.ip) { return null; }
    var loc = [];
    if (d.city) { loc.push(d.city); }
    if (d.region) { loc.push(d.region); }
    if (d.country_code || d.country_name) { loc.push(d.country_code || d.country_name); }
    return {
      ip: d.ip,
      type: d.version || detectIpType(d.ip),
      city: d.city || null,
      region: d.region || null,
      country: d.country_name || null,
      countryCode: d.country_code || null,
      locLabel: loc.length ? loc.join(', ') : null,
      asn: formatAsn(d.asn),
      isp: d.org || null,
      org: d.org || null,
      timezone: d.timezone || null,
      tzOffsetSec: null,
      risk: null,
      edge: null
    };
  }

  function parseIpify(d) {
    if (!d || !d.ip) { return null; }
    return {
      ip: d.ip,
      type: detectIpType(d.ip),
      city: null,
      region: null,
      country: null,
      countryCode: null,
      locLabel: null,
      asn: null,
      isp: null,
      org: null,
      timezone: null,
      tzOffsetSec: null,
      risk: null,
      edge: null
    };
  }

  var PRIMARY_PROVIDERS = [
    { name: 'ip.sb', url: 'https://api.ip.sb/geoip', mode: 'json', jsonp: 'https://api.ip.sb/geoip', parse: parseIpSb },
    { name: 'ipquery.io', url: 'https://api.ipquery.io/?format=json', mode: 'json', jsonp: null, parse: parseIpQuery },
    { name: 'freeipapi.com', url: 'https://free.freeipapi.com/api/v1/json/', mode: 'json', jsonp: null, parse: parseFreeIpApi },
    { name: 'geojs.io', url: 'https://get.geojs.io/v1/ip/geo.json', mode: 'json', jsonp: 'https://get.geojs.io/v1/ip/geo.json', parse: parseGeoJs },
    { name: 'cloudflare', url: 'https://www.cloudflare.com/cdn-cgi/trace', mode: 'text', jsonp: null, parse: parseCfTrace }
  ];

  var EXTENDED_PROVIDERS = [
    { name: 'ipapi.co', url: 'https://ipapi.co/json/', mode: 'json', jsonp: null, parse: parseIpApiCo },
    { name: 'ipify', url: 'https://api64.ipify.org?format=json', mode: 'json', jsonp: null, parse: parseIpify }
  ];

  var PRIORITY = ['ip.sb', 'ipquery.io', 'freeipapi.com', 'geojs.io', 'ipapi.co', 'cloudflare', 'ipify'];

  function makeErrResult(name, err, ms, via) {
    return {
      name: name,
      status: 'error',
      ip: null,
      type: null,
      locLabel: null,
      asn: null,
      isp: null,
      org: null,
      timezone: null,
      tzOffsetSec: null,
      risk: null,
      edge: null,
      via: via || 'XHR',
      ms: ms || 0,
      error: err || 'failed'
    };
  }

  function queryProvider(spec, cb) {
    var canJson = Boolean(window.JSON && window.JSON.parse);
    if (spec.mode === 'json' && !canJson && spec.jsonp) {
      jsonpGet(spec.jsonp, 5500, function (jErr, data, jMs) {
        if (jErr) { cb(makeErrResult(spec.name, jErr, jMs, 'JSONP')); return; }
        var p = spec.parse(data);
        if (!p) { cb(makeErrResult(spec.name, 'empty payload', jMs, 'JSONP')); return; }
        p.name = spec.name; p.status = 'ok'; p.via = 'JSONP'; p.ms = jMs; p.error = null;
        cb(p);
      });
      return;
    }

    httpGet(spec.url, 5500, false, function (err, text, status, ms, transport) {
      if (err) {
        if (spec.jsonp) {
          jsonpGet(spec.jsonp, 5500, function (jErr, data, jMs) {
            if (jErr) { cb(makeErrResult(spec.name, err + ' / ' + jErr, ms + jMs, 'JSONP')); return; }
            var jp = spec.parse(data);
            if (!jp) { cb(makeErrResult(spec.name, 'empty payload', jMs, 'JSONP')); return; }
            jp.name = spec.name; jp.status = 'ok'; jp.via = 'JSONP'; jp.ms = jMs; jp.error = null;
            cb(jp);
          });
        } else {
          cb(makeErrResult(spec.name, err, ms, transport));
        }
        return;
      }
      var parsed = null;
      if (spec.mode === 'text') {
        parsed = spec.parse(text);
      } else {
        var json = safeJsonParse(text);
        parsed = json ? spec.parse(json) : null;
      }
      if (!parsed) {
        cb(makeErrResult(spec.name, 'parse error', ms, transport));
        return;
      }
      parsed.name = spec.name;
      parsed.status = 'ok';
      parsed.via = transport;
      parsed.ms = ms;
      parsed.error = null;
      cb(parsed);
    });
  }

  function mergeProviders(list) {
    var ok = [];
    var i, j, item;
    for (i = 0; i < list.length; i++) {
      if (list[i] && list[i].status === 'ok' && list[i].ip) { ok.push(list[i]); }
    }
    if (!ok.length) {
      return { status: 'unavailable', provider: 'none', ip: null, type: null, edge: null, risk: null };
    }
    ok.sort(function (a, b) {
      var ia = indexOfArr(PRIORITY, a.name);
      var ib = indexOfArr(PRIORITY, b.name);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    function pick(k) {
      var x;
      for (x = 0; x < ok.length; x++) {
        if (ok[x][k] !== null && ok[x][k] !== undefined && ok[x][k] !== '') { return ok[x][k]; }
      }
      return null;
    }
    var edge = null;
    for (j = 0; j < ok.length; j++) {
      if (ok[j].edge) { edge = ok[j].edge; break; }
    }
    var names = [];
    for (j = 0; j < ok.length; j++) { names.push(ok[j].name); }

    return {
      status: 'ok',
      provider: ok[0].name,
      sources: names,
      ms: ok[0].ms,
      ip: pick('ip'),
      type: pick('type'),
      locLabel: pick('locLabel'),
      asn: pick('asn'),
      isp: pick('isp'),
      org: pick('org'),
      timezone: pick('timezone'),
      tzOffsetSec: pick('tzOffsetSec'),
      edge: edge
    };
  }

  /* ---- Proxy, VPN & Tor Evaluation (ES3) ---- */
  var HOST_KEYWORDS = [
    'amazon', 'aws', 'google cloud', 'microsoft', 'azure', 'digitalocean',
    'hetzner', 'ovh', 'linode', 'vultr', 'choopa', 'm247', 'datacamp',
    'leaseweb', 'contabo', 'kamatera', 'oracle cloud', 'scaleway', 'ionos',
    'mullvad', 'nordvpn', 'proton', 'expressvpn', 'surfshark', 'cyberghost',
    'windscribe', 'ipvanish', 'torguard', 'packethub', 'tzulo', 'datapacket',
    'cloudflare', 'fastly', 'tor exit', 'tor-exit', 'tor relay', 'torproject'
  ];

  var TOR_SOURCES = [
    { name: 'SecOps-Institute/Tor-IP-Addresses', url: 'https://raw.githubusercontent.com/SecOps-Institute/Tor-IP-Addresses/master/tor-exit-nodes.lst' },
    { name: 'maycon/tor-nodes-list', url: 'https://raw.githubusercontent.com/maycon/tor-nodes-list/main/exit-nodes.txt' }
  ];

  function getOffsetMinViaIntl(tz) {
    if (!tz || !window.Intl || !window.Intl.DateTimeFormat) { return null; }
    return safeCall(function () {
      var fmt = new window.Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' });
      var parts = fmt.formatToParts(new Date());
      var i, p, v, m, sign;
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (p.type === 'timeZoneName') {
          v = trimStr(p.value);
          if (v === 'GMT' || v === 'UTC') { return 0; }
          m = v.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/i);
          if (!m) { return null; }
          sign = m[1] === '+' ? -1 : 1;
          return sign * (Number(m[2]) * 60 + Number(m[3] || 0));
        }
      }
      return null;
    }, null);
  }

  function evaluateProxyTor(state) {
    var localOnly = state.localOnly;
    var providers = state.providers || [];
    var ds = state.dualStack;
    var pub = state.publicIp || {};
    var br = state.browser;
    var hw = state.hardware;
    var torFeed = state.torFeed;
    var webrtc = state.webrtc;

    var ipMap = {};
    var uniqueIps = [];
    var v4Map = {};
    var v4List = [];
    var v6Map = {};
    var v6List = [];
    var i, k, p, ipLow, t;

    function addIp(ipStr, ipType) {
      if (!ipStr) { return; }
      var key = trimStr(ipStr).toLowerCase();
      if (!ipMap[key]) {
        ipMap[key] = true;
        uniqueIps.push(trimStr(ipStr));
      }
      if (ipType === 'IPv6') {
        if (!v6Map[key]) { v6Map[key] = true; v6List.push(trimStr(ipStr)); }
      } else {
        if (!v4Map[key]) { v4Map[key] = true; v4List.push(trimStr(ipStr)); }
      }
    }

    for (i = 0; i < providers.length; i++) {
      p = providers[i];
      if (p && p.status === 'ok' && p.ip) { addIp(p.ip, p.type || detectIpType(p.ip)); }
    }
    if (ds && ds.checked) {
      if (ds.ipv4 && ds.ipv4.status === 'ok') { addIp(ds.ipv4.ip, 'IPv4'); }
      if (ds.ipv6 && ds.ipv6.status === 'ok') { addIp(ds.ipv6.ip, 'IPv6'); }
    }

    var checks = [];
    var risk = 0;
    var torFlag = false;
    var torLikely = false;
    var proxyFlag = false;
    var proxyLikely = false;
    var proxyPossible = false;
    var dcStatus = 'unknown';

    /* 1. Tor Exit Node List */
    if (localOnly) {
      checks.push({ name: 'Tor Exit Node Feed', badge: 'Skipped', cls: 'info', detail: 'Skipped in Local-Only Mode.' });
    } else if (!torFeed) {
      checks.push({ name: 'Tor Exit Node Feed', badge: 'Opt-in', cls: 'info', detail: 'Click "Check Live Tor Exit List" (~40 KB) to avoid extra bandwidth on slow links.' });
    } else if (torFeed.status === 'ok') {
      var hits = [];
      for (i = 0; i < uniqueIps.length; i++) {
        ipLow = uniqueIps[i].toLowerCase();
        if (torFeed.map[ipLow]) { hits.push(uniqueIps[i]); }
      }
      if (hits.length) {
        torFlag = true;
        risk += 85;
        checks.push({ name: 'Tor Exit Node Feed', badge: 'Tor Exit Match', cls: 'bad', detail: 'Matched ' + hits.join(', ') + ' in ' + torFeed.count + ' exit nodes (' + torFeed.source + ', ' + torFeed.ms + ' ms).' });
      } else {
        checks.push({ name: 'Tor Exit Node Feed', badge: 'Not Listed', cls: 'ok', detail: 'Checked ' + uniqueIps.length + ' IP(s) against ' + torFeed.count + ' exit nodes (' + torFeed.source + ', ' + torFeed.ms + ' ms).' });
      }
    } else {
      checks.push({ name: 'Tor Exit Node Feed', badge: 'Unavailable', cls: 'dim', detail: 'Could not download feed: ' + (torFeed.error || 'failed') });
    }

    /* 2. Provider Tor / Proxy / VPN flags */
    var torProv = [];
    var torChecked = [];
    var proxyHits = [];
    var vpnHits = [];
    var riskChecked = [];
    var maxProvScore = -1;
    var dcFromProv = false;
    var orgParts = [];

    for (i = 0; i < providers.length; i++) {
      p = providers[i];
      if (!p || p.status !== 'ok') { continue; }
      if (p.isp) { orgParts.push(p.isp); }
      if (p.org) { orgParts.push(p.org); }
      if (p.risk) {
        if (typeof p.risk.isTor === 'boolean') {
          torChecked.push(p.name);
          if (p.risk.isTor) { torProv.push(p.name); }
        }
        if (typeof p.risk.isProxy === 'boolean' || typeof p.risk.isVpn === 'boolean') {
          riskChecked.push(p.name);
          if (p.risk.isProxy) { proxyHits.push(p.name); }
          if (p.risk.isVpn) { vpnHits.push(p.name); }
        }
        if (p.risk.isDatacenter === true) { dcFromProv = true; }
        if (typeof p.risk.riskScore === 'number' && p.risk.riskScore > maxProvScore) {
          maxProvScore = p.risk.riskScore;
        }
      }
    }

    if (localOnly || !torChecked.length) {
      checks.push({ name: 'Provider Tor Flag', badge: localOnly ? 'Skipped' : 'Unavailable', cls: localOnly ? 'info' : 'dim', detail: localOnly ? 'Local-Only Mode.' : 'No provider returned is_tor.' });
    } else if (torProv.length) {
      torFlag = true;
      risk += 80;
      checks.push({ name: 'Provider Tor Flag', badge: 'Tor Flagged', cls: 'bad', detail: 'Flagged by: ' + torProv.join(', ') });
    } else {
      checks.push({ name: 'Provider Tor Flag', badge: 'Clean', cls: 'ok', detail: 'Reported false by: ' + torChecked.join(', ') });
    }

    if (localOnly || !riskChecked.length) {
      checks.push({ name: 'Provider Proxy / VPN Flags', badge: localOnly ? 'Skipped' : 'Unavailable', cls: localOnly ? 'info' : 'dim', detail: localOnly ? 'Local-Only Mode.' : 'No provider returned proxy/VPN flags.' });
    } else if (proxyHits.length || vpnHits.length) {
      proxyFlag = true;
      risk += (proxyHits.length && vpnHits.length) ? 65 : 55;
      var flagMsg = [];
      if (proxyHits.length) { flagMsg.push('Proxy: ' + proxyHits.join(', ')); }
      if (vpnHits.length) { flagMsg.push('VPN: ' + vpnHits.join(', ')); }
      if (maxProvScore >= 0) { flagMsg.push('risk_score ' + maxProvScore + '/100'); }
      checks.push({ name: 'Provider Proxy / VPN Flags', badge: vpnHits.length ? 'VPN Flagged' : 'Proxy Flagged', cls: 'bad', detail: flagMsg.join(' | ') });
    } else {
      if (maxProvScore >= 50) { proxyPossible = true; risk += 25; }
      checks.push({
        name: 'Provider Proxy / VPN Flags',
        badge: maxProvScore >= 50 ? 'Score ' + maxProvScore : 'Clean',
        cls: maxProvScore >= 50 ? 'warn' : 'ok',
        detail: 'Checked ' + riskChecked.join(', ') + (maxProvScore >= 0 ? ' (max risk_score: ' + maxProvScore + '/100).' : '.')
      });
    }

    /* 3. Cloudflare WARP */
    var warp = pub.edge && pub.edge.warp ? String(pub.edge.warp).toLowerCase() : null;
    if (localOnly || !warp) {
      checks.push({ name: 'Cloudflare WARP', badge: localOnly ? 'Skipped' : 'Unavailable', cls: localOnly ? 'info' : 'dim', detail: localOnly ? 'Local-Only Mode.' : 'No WARP status returned.' });
    } else if (warp === 'on' || warp === 'plus') {
      proxyFlag = true;
      risk += 40;
      checks.push({ name: 'Cloudflare WARP', badge: 'WARP ' + warp.toUpperCase(), cls: 'warn', detail: 'Traffic routed via Cloudflare WARP (POP ' + (pub.edge.colo || 'N/A') + ').' });
    } else {
      checks.push({ name: 'Cloudflare WARP', badge: 'Off', cls: 'ok', detail: 'warp=' + warp + (pub.edge.colo ? ' (POP ' + pub.edge.colo + ')' : '') + '.' });
    }

    /* 4. Hosting / VPN ASN Keyword Check */
    var blob = orgParts.join(' | ').toLowerCase();
    var kwHits = [];
    for (i = 0; i < HOST_KEYWORDS.length; i++) {
      if (containsStr(blob, HOST_KEYWORDS[i])) { kwHits.push(HOST_KEYWORDS[i]); }
    }
    if (localOnly || !uniqueIps.length) {
      checks.push({ name: 'Hosting / VPN ASN', badge: localOnly ? 'Skipped' : 'No Data', cls: 'info', detail: localOnly ? 'Local-Only Mode.' : 'No ASN/ISP data yet.' });
    } else if (dcFromProv || kwHits.length) {
      dcStatus = 'yes';
      proxyPossible = true;
      risk += dcFromProv ? 30 : 20;
      checks.push({ name: 'Hosting / VPN ASN', badge: 'Hosting / DC', cls: 'warn', detail: (dcFromProv ? 'is_datacenter=true. ' : '') + (kwHits.length ? 'Matched: ' + kwHits.slice(0, 4).join(', ') : '') });
    } else {
      dcStatus = 'no';
      checks.push({ name: 'Hosting / VPN ASN', badge: 'Residential / ISP', cls: 'ok', detail: 'No hosting/VPN match for ' + (pub.isp || pub.org || 'current ISP') + '.' });
    }

    /* 5. Multi-Provider IP Consistency */
    if (localOnly || !uniqueIps.length) {
      checks.push({ name: 'Exit IP Consistency', badge: localOnly ? 'Skipped' : 'No Data', cls: 'info', detail: localOnly ? 'Local-Only Mode.' : 'Waiting for IP providers.' });
    } else if (v4List.length > 1 || v6List.length > 1) {
      proxyLikely = true;
      risk += 35;
      checks.push({ name: 'Exit IP Consistency', badge: 'Split / Rotating', cls: 'warn', detail: 'Different exits observed (IPv4: ' + v4List.join(', ') + (v6List.length ? '; IPv6: ' + v6List.join(', ') : '') + ').' });
    } else if (v4List.length === 1 && v6List.length === 1) {
      checks.push({ name: 'Exit IP Consistency', badge: 'Dual-Stack OK', cls: 'ok', detail: 'IPv4 ' + v4List[0] + ' and IPv6 ' + v6List[0] + '.' });
    } else {
      checks.push({ name: 'Exit IP Consistency', badge: 'Consistent', cls: 'ok', detail: 'All responding providers report ' + (v4List[0] || v6List[0]) + '.' });
    }

    /* 6. ES3-Safe Timezone Offset Comparison (ip.sb numeric offset -> Intl fallback) */
    var ipOffsetMin = null;
    var tzSource = '';
    if (typeof pub.tzOffsetSec === 'number') {
      ipOffsetMin = -Math.round(pub.tzOffsetSec / 60);
      tzSource = 'ip.sb numeric offset';
    } else if (pub.timezone) {
      ipOffsetMin = getOffsetMinViaIntl(pub.timezone);
      tzSource = 'Intl offset';
    }
    if (localOnly || ipOffsetMin === null) {
      checks.push({ name: 'Timezone vs. IP Offset', badge: localOnly ? 'Skipped' : 'Unavailable', cls: 'info', detail: localOnly ? 'Local-Only Mode.' : 'Needs ip.sb offset or Intl support.' });
    } else {
      var delta = Math.abs(br.tzOffsetMin - ipOffsetMin);
      if (delta >= 60) {
        proxyPossible = true;
        risk += 20;
        checks.push({
          name: 'Timezone vs. IP Offset',
          badge: 'Mismatch (' + (Math.round((delta / 60) * 10) / 10) + 'h)',
          cls: 'warn',
          detail: 'Device ' + br.tzOffsetStr + ' vs. IP ' + fmtUtcOffset(ipOffsetMin) + ' (' + (pub.timezone || tzSource) + ', delta ' + delta + ' min).'
        });
      } else {
        checks.push({
          name: 'Timezone vs. IP Offset',
          badge: 'Matches',
          cls: 'ok',
          detail: 'Device ' + br.tzOffsetStr + ' matches IP ' + fmtUtcOffset(ipOffsetMin) + ' (' + tzSource + ').'
        });
      }
    }

    /* 7. Tor Browser / RFP Heuristics */
    var rfp = [];
    var isFf = containsStr(br.ua, 'Firefox/');
    var isUtc = br.tzOffsetMin === 0;
    if (isFf && isUtc) { rfp.push('Firefox + UTC timezone'); }
    if (isFf && containsStr(br.ua, 'Windows NT 10.0') && !containsStr(br.ua, 'Win64')) { rfp.push('Masked Firefox/Win UA'); }
    if (isUtc && hw.cores !== null && hw.cores <= 2) { rfp.push('Low CPU cores (<=2) + UTC'); }
    if (isFf && hw.vpW > 0 && hw.vpH > 0 && (hw.vpW % 200 === 0) && (hw.vpH % 100 === 0)) { rfp.push('Letterboxed viewport'); }
    if (isFf && !hw.webgl.supported) { rfp.push('WebGL disabled'); }

    if (rfp.length >= 3) {
      torLikely = true;
      risk += 40;
      checks.push({ name: 'Tor Browser Heuristics', badge: 'Likely Tor Browser', cls: 'warn', detail: rfp.join(' | ') });
    } else if (rfp.length >= 1) {
      checks.push({ name: 'Tor Browser Heuristics', badge: 'RFP Traits', cls: 'info', detail: rfp.join(' | ') });
    } else {
      checks.push({ name: 'Tor Browser Heuristics', badge: 'Not Detected', cls: 'ok', detail: 'No Tor Browser RFP traits seen.' });
    }

    /* 8. WebRTC Cross-Check */
    if (!webrtc) {
      checks.push({ name: 'WebRTC Leak Cross-Check', badge: 'Opt-in', cls: 'info', detail: 'Click "WebRTC Cross-Check" to test STUN srflx IPs (skipped if unsupported).' });
    } else if (!webrtc.supported) {
      checks.push({ name: 'WebRTC Leak Cross-Check', badge: 'Unsupported', cls: 'dim', detail: 'Browser does not support RTCPeerConnection (no WebRTC leak vector).' });
    } else if (!webrtc.srflx.length) {
      checks.push({ name: 'WebRTC Leak Cross-Check', badge: 'No srflx Exposed', cls: 'ok', detail: 'No unmasked public IP candidate exposed.' });
    } else {
      var leaks = [];
      for (i = 0; i < webrtc.srflx.length; i++) {
        if (!ipMap[webrtc.srflx[i].toLowerCase()]) { leaks.push(webrtc.srflx[i]); }
      }
      if (leaks.length && uniqueIps.length) {
        proxyLikely = true;
        risk += 35;
        checks.push({ name: 'WebRTC Leak Cross-Check', badge: 'Mismatch / Leak', cls: 'bad', detail: 'WebRTC srflx ' + leaks.join(', ') + ' differs from HTTP exit IP(s).' });
      } else {
        checks.push({ name: 'WebRTC Leak Cross-Check', badge: 'Consistent', cls: 'ok', detail: 'WebRTC srflx ' + webrtc.srflx.join(', ') + ' matches HTTP exit IP.' });
      }
    }

    if (risk > 100) { risk = 100; }
    var torStatus = localOnly ? 'Local-Only' : (torFlag ? 'Tor Detected' : (torLikely ? 'Likely Tor Browser' : 'Not Detected'));
    var proxyStatus = localOnly ? 'Local-Only' : ((proxyFlag || torFlag) ? 'Proxy / VPN Detected' : (proxyLikely ? 'Likely Proxy / VPN' : (proxyPossible ? 'Possible Proxy / VPN' : 'Not Detected')));
    var riskLevel = risk >= 60 ? 'High' : (risk >= 25 ? 'Moderate' : 'Low');

    return {
      torStatus: torStatus,
      torCls: localOnly ? 'dim' : (torFlag ? 'bad' : (torLikely ? 'warn' : 'ok')),
      proxyStatus: proxyStatus,
      proxyCls: localOnly ? 'dim' : ((proxyFlag || torFlag) ? 'bad' : ((proxyLikely || proxyPossible) ? 'warn' : 'ok')),
      dcStatus: dcStatus === 'yes' ? 'Hosting / DC' : (dcStatus === 'no' ? 'Residential / ISP' : 'Unknown'),
      dcCls: dcStatus === 'yes' ? 'warn' : (dcStatus === 'no' ? 'ok' : 'dim'),
      risk: risk,
      riskLevel: riskLevel,
      riskCls: risk >= 60 ? 'bad' : (risk >= 25 ? 'warn' : 'ok'),
      checks: checks
    };
  }

  function fetchTorFeed(cb) {
    function tryIdx(idx, errs) {
      if (idx >= TOR_SOURCES.length) {
        cb({ status: 'unavailable', error: errs.join('; '), count: 0, map: {} });
        return;
      }
      var src = TOR_SOURCES[idx];
      httpGet(src.url, 6500, false, function (err, text, status, ms) {
        if (err || !text) {
          errs.push(src.name + ': ' + (err || 'empty'));
          tryIdx(idx + 1, errs);
          return;
        }
        var lines = text.split(/\r?\n/);
        var map = {};
        var count = 0;
        var i, line;
        for (i = 0; i < lines.length; i++) {
          line = trimStr(lines[i]).toLowerCase();
          if (line && !startsWithStr(line, '#')) {
            if (!map[line]) {
              map[line] = true;
              count++;
            }
          }
        }
        if (count > 0) {
          cb({ status: 'ok', source: src.name, count: count, ms: ms, map: map });
        } else {
          errs.push(src.name + ': empty');
          tryIdx(idx + 1, errs);
        }
      });
    }
    tryIdx(0, []);
  }

  function runWebRtcCheck(cb) {
    var RTC = window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection;
    if (!RTC) {
      cb({ supported: false, srflx: [], total: 0 });
      return;
    }
    var done = false;
    var srflxMap = {};
    var srflx = [];
    var total = 0;
    var pc = null;
    var timer = null;

    function finish() {
      if (done) { return; }
      done = true;
      if (timer) { clearTimeout(timer); }
      if (pc) { safeCall(function () { pc.close(); }, null); }
      cb({ supported: true, srflx: srflx, total: total });
    }

    timer = setTimeout(finish, 3200);
    try {
      pc = new RTC({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      if (pc.createDataChannel) { pc.createDataChannel('cilite'); }
      pc.onicecandidate = function (evt) {
        if (!evt || !evt.candidate) { finish(); return; }
        var cand = evt.candidate.candidate || '';
        var parts = trimStr(cand).split(/\s+/);
        if (parts.length >= 8) {
          total++;
          var addr = parts[4];
          var ti = indexOfArr(parts, 'typ');
          var typ = (ti !== -1 && parts[ti + 1]) ? parts[ti + 1] : '';
          if (typ === 'srflx' && addr && !/\.local$/i.test(addr)) {
            if (!srflxMap[addr]) { srflxMap[addr] = true; srflx.push(addr); }
          }
        }
      };
      var offerP = pc.createOffer(
        function (offer) {
          safeCall(function () {
            pc.setLocalDescription(offer, function () {}, function () {});
          }, null);
        },
        function () { finish(); }
      );
      if (offerP && typeof offerP.then === 'function') {
        offerP.then(function (offer) {
          safeCall(function () { pc.setLocalDescription(offer); }, null);
        }, function () { finish(); });
      }
    } catch (e) {
      finish();
    }
  }

  function runPingTest(cb) {
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
      cb('Ping test requires http:// or https:// (currently ' + window.location.protocol + ').');
      return;
    }
    var samples = [];
    var errs = 0;
    function step(n) {
      if (n >= 3) {
        if (!samples.length) { cb('All 3 ping requests failed.'); return; }
        var min = samples[0], max = samples[0], sum = 0, i;
        for (i = 0; i < samples.length; i++) {
          if (samples[i] < min) { min = samples[i]; }
          if (samples[i] > max) { max = samples[i]; }
          sum += samples[i];
        }
        cb('Origin ping (' + samples.length + '/3 ok): avg ' + fmtMs(sum / samples.length) + ' | min ' + fmtMs(min) + ' | max ' + fmtMs(max) + (errs ? ' (' + errs + ' failed)' : ''));
        return;
      }
      var sep = containsStr(window.location.pathname, '?') ? '&' : '?';
      var url = window.location.pathname + sep + '_cip=' + new Date().getTime() + '_' + n;
      httpGet(url, 4000, true, function (err, text, status, ms) {
        if (err) { errs++; } else { samples.push(ms); }
        step(n + 1);
      });
    }
    step(0);
  }

  function runMiniBenchmark() {
    var t0 = nowMs();
    var ops = 0;
    var acc = 0;
    var i;
    while ((nowMs() - t0) < 200) {
      for (i = 0; i < 2000; i++) {
        acc = (acc + Math.sin(i * 0.01) * 1.001) % 1000;
        ops++;
      }
    }
    var elapsed = nowMs() - t0;
    if (elapsed < 1) { elapsed = 1; }
    var opsPerMs = Math.round(ops / elapsed);
    var tier = 'Vintage / Slow Embedded';
    if (opsPerMs >= 8000) { tier = 'Modern Fast CPU'; }
    else if (opsPerMs >= 2000) { tier = 'Mid-Range / Older Desktop'; }
    else if (opsPerMs >= 500) { tier = 'Older Smartphone / Netbook'; }

    var d0 = nowMs();
    var box = document.createElement('div');
    var k, child;
    for (k = 0; k < 150; k++) {
      child = document.createElement('span');
      child.appendChild(document.createTextNode('x'));
      box.appendChild(child);
    }
    var domMs = fmtMs(nowMs() - d0);

    return 'Math/Trig loop: ' + ops + ' ops in ' + fmtMs(elapsed) + ' (~' + opsPerMs + ' ops/ms)\n' +
      'DOM 150 nodes:  ' + domMs + '\n' +
      'Speed class:    ' + tier;
  }

  /* ---- Application State & Renderers ---- */
  var flags = parseQueryFlags();
  var state = {
    localOnly: flags.local,
    autoTor: flags.tor,
    dark: flags.dark,
    compatFilter: 'all',
    browser: null,
    hardware: null,
    timing: null,
    caps: [],
    providers: [],
    publicIp: { status: 'pending' },
    extendedDone: false,
    dualStack: { checked: false, ipv4: null, ipv6: null },
    torFeed: null,
    webrtc: null,
    proxy: null,
    pingMsg: ''
  };

  function renderSummary() {
    var pub = state.publicIp;
    var br = state.browser;
    var hw = state.hardware;
    var pt = state.proxy;
    var capOk = 0, i;
    for (i = 0; i < state.caps.length; i++) {
      if (state.caps[i].ok) { capOk++; }
    }
    var capPct = state.caps.length ? Math.round((capOk / state.caps.length) * 100) : 0;

    var ipVal = pub.status === 'ok' ? pub.ip : (pub.status === 'skipped' ? 'Local-Only' : (pub.status === 'unavailable' ? 'Unavailable' : 'Checking...'));
    var ipSub = pub.status === 'ok' ? ((pub.locLabel || pub.type || 'IP') + ' (' + pub.provider + ')') : (pub.status === 'skipped' ? 'External requests off' : 'Querying providers');

    var ptCls = pt ? (pt.torCls === 'bad' || pt.proxyCls === 'bad' ? 'kpi-bad' : (pt.torCls === 'warn' || pt.proxyCls === 'warn' ? 'kpi-warn' : 'kpi-ok')) : '';
    var ptVal = pt ? pt.proxyStatus : 'Pending...';
    var ptSub = pt ? ('Tor: ' + pt.torStatus + ' | Risk ' + pt.risk + '/100') : 'Analyzing signals';

    var tlsStr = (pub.edge && pub.edge.tls) ? (pub.edge.tls + ' / ' + (pub.edge.http || '?')) : br.protocol;

    setHtml('body-summary',
      '<div class="kpi-wrap">' +
        '<div class="kpi">' +
          '<div class="kpi-lbl">Public Exit IP</div>' +
          '<div class="kpi-val mono">' + escapeHtml(ipVal) + '</div>' +
          '<div class="kpi-sub">' + escapeHtml(ipSub) + '</div>' +
        '</div>' +
        '<div class="kpi ' + ptCls + '">' +
          '<div class="kpi-lbl">Proxy / Tor Status</div>' +
          '<div class="kpi-val">' + escapeHtml(ptVal) + '</div>' +
          '<div class="kpi-sub">' + escapeHtml(ptSub) + '</div>' +
        '</div>' +
        '<div class="kpi">' +
          '<div class="kpi-lbl">Browser &amp; JS Era</div>' +
          '<div class="kpi-val">' + escapeHtml(br.parsed.label) + '</div>' +
          '<div class="kpi-sub">' + escapeHtml(br.jsEra.label + ' | ' + tlsStr) + '</div>' +
        '</div>' +
        '<div class="kpi ' + (capPct >= 75 ? 'kpi-ok' : (capPct >= 45 ? 'kpi-warn' : 'kpi-bad')) + '">' +
          '<div class="kpi-lbl">Capabilities &amp; Screen</div>' +
          '<div class="kpi-val mono">' + capOk + '/' + state.caps.length + ' (' + capPct + '%)</div>' +
          '<div class="kpi-sub">' + escapeHtml(hw.vpW + 'x' + hw.vpH + ' vp | ' + br.parsed.device) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderNetwork() {
    var pub = state.publicIp;
    var rows = [];
    if (pub.status === 'skipped') {
      rows.push('<tr><td colspan="6" class="dim">Disabled in Local-Only Mode.</td></tr>');
    } else if (!state.providers.length) {
      rows.push('<tr><td colspan="6" class="dim">Querying ip.sb, ipquery.io, freeipapi.com, geojs.io, cloudflare...</td></tr>');
    } else {
      var i, p, f;
      for (i = 0; i < state.providers.length; i++) {
        p = state.providers[i];
        f = [];
        if (p.risk) {
          if (p.risk.isTor === true) { f.push(badge('Tor', 'bad')); }
          if (p.risk.isProxy === true) { f.push(badge('Proxy', 'bad')); }
          if (p.risk.isVpn === true) { f.push(badge('VPN', 'bad')); }
          if (p.risk.isDatacenter === true) { f.push(badge('DC', 'warn')); }
          if (!f.length && (p.risk.isProxy === false || p.risk.isVpn === false || p.risk.isTor === false)) { f.push(badge('Clean', 'ok')); }
          if (typeof p.risk.riskScore === 'number') { f.push(badge('S:' + p.risk.riskScore, p.risk.riskScore >= 50 ? 'warn' : 'ok')); }
        }
        if (p.edge) {
          if (p.edge.tls) { f.push(badge(p.edge.tls, 'info')); }
          if (p.edge.http) { f.push(badge(p.edge.http, 'dim')); }
          if (p.edge.warp) { f.push(badge('WARP:' + p.edge.warp, p.edge.warp === 'off' ? 'dim' : 'warn')); }
          if (p.edge.colo) { f.push(badge('POP:' + p.edge.colo, 'dim')); }
        }
        rows.push(
          '<tr class="' + (p.status === 'ok' ? 'row-ok' : 'row-bad') + '">' +
            '<td><strong>' + escapeHtml(p.name) + '</strong><br><span class="dim">' + escapeHtml(p.via || '') + '</span></td>' +
            '<td class="mono">' + (p.status === 'ok' ? escapeHtml(p.ip) + ' <span class="dim">' + escapeHtml(p.type || '') + '</span>' : badge(p.error || 'err', 'bad')) + '</td>' +
            '<td>' + escapeHtml(p.locLabel || '-') + '</td>' +
            '<td class="dim">' + escapeHtml((p.asn ? p.asn + ' ' : '') + (p.isp || p.org || '-')) + '</td>' +
            '<td>' + (f.length ? f.join('') : '-') + '</td>' +
            '<td class="mono">' + escapeHtml(p.ms + ' ms') + '</td>' +
          '</tr>'
        );
      }
    }

    var dsHtml = '';
    if (state.dualStack.checked) {
      var v4 = state.dualStack.ipv4;
      var v6 = state.dualStack.ipv6;
      dsHtml = '<div class="note">' +
        '<strong>Dual-Stack IPv4 (api-ipv4.ip.sb):</strong> ' + (v4.status === 'ok' ? '<span class="mono">' + escapeHtml(v4.ip) + '</span> (' + v4.ms + ' ms)' : escapeHtml(v4.error)) +
        '<br><strong>Dual-Stack IPv6 (api-ipv6.ip.sb):</strong> ' + (v6.status === 'ok' ? '<span class="mono">' + escapeHtml(v6.ip) + '</span> (' + v6.ms + ' ms)' : escapeHtml(v6.error)) +
      '</div>';
    }

    var timing = state.timing;
    var tHtml = timing && timing.supported
      ? kvTable([
          kvRow('Timing API', escapeHtml(timing.source)),
          kvRow('Protocol', escapeHtml(timing.proto)),
          kvRow('DNS / Connect / TTFB', escapeHtml(fmtMs(timing.dns) + ' / ' + fmtMs(timing.connect) + ' / ' + fmtMs(timing.ttfb))),
          kvRow('Total Load', escapeHtml(fmtMs(timing.total)) + (timing.bytes !== null ? ' (' + fmtBytes(timing.bytes) + ')' : ''))
        ])
      : '<p class="dim" style="margin:4px 0;">Navigation Timing API not available on this browser.</p>';

    setHtml('body-network',
      '<div class="card">' +
        '<h3 class="card-h">Multi-Provider Exit IP &amp; TLS Matrix</h3>' +
        '<div class="actions">' +
          '<button type="button" class="btn btn-primary" id="btn-all-ip"' + (state.localOnly ? ' disabled' : '') + '>Query All Providers &amp; IPv4/IPv6</button>' +
          '<button type="button" class="btn" id="btn-ping">Ping Origin Latency (3x)</button>' +
        '</div>' +
        (state.pingMsg ? '<div class="out-box" style="margin-bottom:8px;">' + escapeHtml(state.pingMsg) + '</div>' : '') +
        '<div class="table-scroll"><table class="dt"><thead><tr><th>Provider</th><th>IP</th><th>Location</th><th>ASN / ISP</th><th>Flags / TLS</th><th>Time</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' +
        dsHtml +
      '</div>' +
      '<div class="card"><h3 class="card-h">Connection &amp; Page Load Timing</h3>' +
        kvTable([
          kvRow('Online State', boolBadge(state.browser.online, 'Online', 'Offline')),
          kvRow('Network Info API', escapeHtml(state.hardware.netConnText)),
          kvRow('Secure Context', boolBadge(state.browser.secureContext, 'Secure', 'Insecure')),
          kvRow('Origin / Protocol', '<span class="mono">' + escapeHtml(state.browser.origin + ' (' + state.browser.protocol + ')') + '</span>'),
          kvRow('Referrer', escapeHtml(state.browser.referrer))
        ]) +
        tHtml +
      '</div>'
    );
  }

  function renderProxy() {
    var pt = state.proxy;
    if (!pt) {
      setHtml('body-proxy', '<div class="card">Evaluating proxy, VPN, and Tor signals...</div>');
      return;
    }
    var i, c, rRows = [];
    for (i = 0; i < pt.checks.length; i++) {
      c = pt.checks[i];
      rRows.push(
        '<tr class="' + (c.cls === 'ok' ? 'row-ok' : (c.cls === 'warn' ? 'row-warn' : (c.cls === 'bad' ? 'row-bad' : ''))) + '">' +
          '<td><strong>' + escapeHtml(c.name) + '</strong></td>' +
          '<td>' + badge(c.badge, c.cls) + '</td>' +
          '<td class="wrap">' + escapeHtml(c.detail) + '</td>' +
        '</tr>'
      );
    }

    setHtml('body-proxy',
      '<div class="card">' +
        '<div class="actions">' +
          badge('Tor: ' + pt.torStatus, pt.torCls) +
          badge('Proxy/VPN: ' + pt.proxyStatus, pt.proxyCls) +
          badge('Network: ' + pt.dcStatus, pt.dcCls) +
          badge('Risk: ' + pt.risk + '/100 (' + pt.riskLevel + ')', pt.riskCls) +
        '</div>' +
        '<div class="actions">' +
          '<button type="button" class="btn btn-primary" id="btn-tor-list"' + (state.localOnly ? ' disabled' : '') + '>Check Live Tor Exit List (~40 KB)</button>' +
          '<button type="button" class="btn" id="btn-webrtc">WebRTC Cross-Check</button>' +
        '</div>' +
        '<div class="table-scroll"><table class="dt"><thead><tr><th>Check</th><th>Result</th><th>Evidence</th></tr></thead><tbody>' + rRows.join('') + '</tbody></table></div>' +
      '</div>'
    );
  }

  function renderBrowser() {
    var br = state.browser;
    setHtml('body-browser',
      '<div class="card">' +
        kvTable([
          kvRow('Parsed Browser', escapeHtml(br.parsed.label + ' (' + br.parsed.engine + ')')),
          kvRow('OS / Device Class', escapeHtml(br.parsed.os + ' / ' + br.parsed.device)),
          kvRow('JS Engine Era', badge(br.jsEra.label, br.jsEra.es6 ? 'ok' : 'warn')),
          kvRow('CSS Engine Era', badge(br.cssEra.label, br.cssEra.flexbox ? 'ok' : 'warn')),
          kvRow('Raw User-Agent', '<span class="mono wrap">' + escapeHtml(br.ua) + '</span>'),
          kvRow('Vendor / Platform', escapeHtml(br.vendor + ' / ' + br.platform)),
          kvRow('Language / Timezone', escapeHtml(br.language + ' | ' + br.tzName + ' (' + br.tzOffsetStr + ')')),
          kvRow('Cookies Enabled', boolBadge(br.cookieEnabled, 'Yes', 'No')),
          kvRow('DNT / GPC', escapeHtml(br.dnt + ' / ' + br.gpc)),
          kvRow('Document Mode', escapeHtml(br.compatMode + (br.docMode ? ' | IE docMode ' + br.docMode : ''))),
          kvRow('Legacy Runtime', escapeHtml('ActiveX: ' + (br.activeX ? 'Yes' : 'No') + ' | Java: ' + (br.javaEnabled === true ? 'Yes' : (br.javaEnabled === false ? 'No' : 'N/A')) + ' | webdriver: ' + (br.webdriver ? 'Yes' : 'No'))),
          kvRow('Plugins (' + br.plugins.length + ')', escapeHtml(br.plugins.length ? br.plugins.join(', ') : 'None exposed'))
        ]) +
      '</div>'
    );
  }

  function renderCompat() {
    var f = state.compatFilter;
    var okCnt = 0, i, item, rows = [];
    for (i = 0; i < state.caps.length; i++) {
      if (state.caps[i].ok) { okCnt++; }
    }
    var noCnt = state.caps.length - okCnt;

    var curTier = '';
    for (i = 0; i < state.caps.length; i++) {
      item = state.caps[i];
      if (f === 'yes' && !item.ok) { continue; }
      if (f === 'no' && item.ok) { continue; }
      if (item.tier !== curTier) {
        curTier = item.tier;
        rows.push('<tr><th colspan="2">' + escapeHtml(curTier) + '</th></tr>');
      }
      rows.push(
        '<tr class="' + (item.ok ? 'row-ok' : 'row-bad') + '">' +
          '<td>' + escapeHtml(item.name) + '</td>' +
          '<td style="width:90px;">' + boolBadge(item.ok, 'Supported', 'No') + '</td>' +
        '</tr>'
      );
    }

    setHtml('body-compat',
      '<div class="card">' +
        '<div class="actions">' +
          '<button type="button" class="btn' + (f === 'all' ? ' btn-active' : '') + '" id="flt-all">All (' + state.caps.length + ')</button>' +
          '<button type="button" class="btn' + (f === 'yes' ? ' btn-active' : '') + '" id="flt-yes">Supported (' + okCnt + ')</button>' +
          '<button type="button" class="btn' + (f === 'no' ? ' btn-active' : '') + '" id="flt-no">Unsupported (' + noCnt + ')</button>' +
        '</div>' +
        '<div class="table-scroll"><table class="dt"><tbody>' + (rows.length ? rows.join('') : '<tr><td class="dim">No matching entries.</td></tr>') + '</tbody></table></div>' +
      '</div>'
    );
  }

  function renderHardware() {
    var hw = state.hardware;
    setHtml('body-hardware',
      '<div class="card">' +
        kvTable([
          kvRow('Screen Resolution', escapeHtml(hw.screenW + ' x ' + hw.screenH + ' px (avail ' + hw.availW + ' x ' + hw.availH + ')')),
          kvRow('Viewport / DPR', escapeHtml(hw.vpW + ' x ' + hw.vpH + ' px @ ' + hw.dpr + 'x DPR')),
          kvRow('Color Depth / Orientation', escapeHtml(hw.colorDepth + '-bit | ' + hw.orient)),
          kvRow('CPU Cores / Memory', escapeHtml((hw.cores !== null ? hw.cores + ' cores' : 'N/A') + ' | ' + (hw.memory !== null ? '~' + hw.memory + ' GB RAM' : 'N/A'))),
          kvRow('Max Touch Points', escapeHtml(hw.touchPoints)),
          kvRow('Battery Status', escapeHtml(hw.battery.text)),
          kvRow('WebGL', hw.webgl.supported ? escapeHtml((hw.webgl.webgl2 ? 'WebGL 2' : 'WebGL 1') + ' - ' + hw.webgl.vendor + ' / ' + hw.webgl.renderer) : badge('Unavailable', 'dim')),
          kvRow('Storage Write Tests', 'Cookies: ' + boolBadge(hw.cookieWrite, 'OK', 'No') + ' localStorage: ' + boolBadge(hw.localStore.ok, 'OK', 'No') + ' sessionStorage: ' + boolBadge(hw.sessionStore.ok, 'OK', 'No')),
          kvRow('DB &amp; Offline APIs', 'IndexedDB: ' + boolBadge(hw.indexedDb, 'Yes', 'No') + ' WebSQL: ' + boolBadge(hw.webSql, 'Yes', 'No') + ' AppCache: ' + boolBadge(hw.appCache, 'Yes', 'No') + ' SW: ' + boolBadge(hw.serviceWorker, 'Yes', 'No'))
        ]) +
      '</div>'
    );
  }

  function buildPlainReport() {
    var br = state.browser;
    var hw = state.hardware;
    var pub = state.publicIp;
    var pt = state.proxy;
    var okCnt = 0, i;
    for (i = 0; i < state.caps.length; i++) {
      if (state.caps[i].ok) { okCnt++; }
    }
    var lines = [
      '=== Connection Inspector Lite Report ===',
      'Time:       ' + new Date().toString(),
      'Local-Only: ' + (state.localOnly ? 'Yes' : 'No'),
      '',
      '[Network & IP]',
      'Public IP:  ' + (pub.status === 'ok' ? (pub.ip + ' (' + (pub.type || '') + ', via ' + pub.provider + ')') : pub.status),
      'Location:   ' + (pub.locLabel || 'N/A'),
      'ASN / ISP:  ' + ((pub.asn ? pub.asn + ' ' : '') + (pub.isp || pub.org || 'N/A')),
      'Edge/TLS:   ' + (pub.edge ? ((pub.edge.tls || '') + ' ' + (pub.edge.http || '') + ' POP:' + (pub.edge.colo || '') + ' WARP:' + (pub.edge.warp || '')) : 'N/A'),
      'Providers:  ' + state.providers.length + ' checked',
      '',
      '[Proxy / VPN / Tor]',
      'Tor:        ' + (pt ? pt.torStatus : 'pending'),
      'Proxy/VPN:  ' + (pt ? pt.proxyStatus : 'pending'),
      'Network:    ' + (pt ? pt.dcStatus : 'pending'),
      'Risk Score: ' + (pt ? (pt.risk + '/100 (' + pt.riskLevel + ')') : 'pending'),
      '',
      '[Browser & Device]',
      'Browser:    ' + br.parsed.label + ' (' + br.parsed.engine + ')',
      'OS/Device:  ' + br.parsed.os + ' / ' + br.parsed.device,
      'JS Era:     ' + br.jsEra.label,
      'CSS Era:    ' + br.cssEra.label,
      'Screen/VP:  ' + hw.screenW + 'x' + hw.screenH + ' (vp ' + hw.vpW + 'x' + hw.vpH + ', ' + hw.dpr + 'x DPR)',
      'Timezone:   ' + br.tzName + ' (' + br.tzOffsetStr + ')',
      'Compat:     ' + okCnt + '/' + state.caps.length,
      'User-Agent: ' + br.ua
    ];
    return lines.join('\n');
  }

  function renderReport() {
    var area = getEl('txt-report');
    if (area) { area.value = buildPlainReport(); }
  }

  function updateStatusBadge(text, cls) {
    var el = getEl('status-badge');
    if (!el) { return; }
    el.className = 'b b-' + (cls || 'info');
    setText('status-badge', text);
  }

  function renderAll() {
    renderSummary();
    renderNetwork();
    renderProxy();
    renderBrowser();
    renderCompat();
    renderHardware();
    renderReport();
  }

  function runProviders(includeExtended) {
    if (state.localOnly) {
      state.providers = [];
      state.publicIp = { status: 'skipped', provider: 'Local-Only', ip: null };
      state.proxy = evaluateProxyTor(state);
      updateStatusBadge('Local-Only', 'dim');
      renderSummary();
      renderNetwork();
      renderProxy();
      renderReport();
      return;
    }

    var specs = PRIMARY_PROVIDERS.slice(0);
    if (includeExtended) {
      var k;
      for (k = 0; k < EXTENDED_PROVIDERS.length; k++) {
        specs.push(EXTENDED_PROVIDERS[k]);
      }
      state.extendedDone = true;
    }

    var results = [];
    var remaining = specs.length;
    updateStatusBadge('Checking IP...', 'info');

    var i;
    for (i = 0; i < specs.length; i++) {
      (function (spec) {
        queryProvider(spec, function (res) {
          results.push(res);
          remaining--;
          state.providers = results.slice(0);
          state.publicIp = mergeProviders(state.providers);
          state.proxy = evaluateProxyTor(state);
          renderSummary();
          renderNetwork();
          renderProxy();
          renderReport();
          if (remaining === 0) {
            updateStatusBadge(state.publicIp.status === 'ok' ? 'Ready' : 'Offline/Blocked', state.publicIp.status === 'ok' ? 'ok' : 'warn');
            if (state.autoTor && !state.torFeed) {
              triggerTorList();
            }
          }
        });
      })(specs[i]);
    }

    if (includeExtended) {
      var dsDone = 0;
      var dsObj = { checked: true, ipv4: null, ipv6: null };
      function doneDs() {
        dsDone++;
        if (dsDone === 2) {
          state.dualStack = dsObj;
          state.proxy = evaluateProxyTor(state);
          renderNetwork();
          renderProxy();
          renderReport();
        }
      }
      httpGet('https://api-ipv4.ip.sb/ip', 4500, false, function (err, txt, st, ms) {
        dsObj.ipv4 = err ? { status: 'error', error: err, ms: ms } : { status: 'ok', ip: trimStr(txt), ms: ms };
        doneDs();
      });
      httpGet('https://api-ipv6.ip.sb/ip', 4500, false, function (err, txt, st, ms) {
        dsObj.ipv6 = err ? { status: 'error', error: err, ms: ms } : { status: 'ok', ip: trimStr(txt), ms: ms };
        doneDs();
      });
    }
  }

  function triggerTorList() {
    if (state.localOnly) { return; }
    updateStatusBadge('Checking Tor...', 'info');
    fetchTorFeed(function (feed) {
      state.torFeed = feed;
      state.proxy = evaluateProxyTor(state);
      updateStatusBadge('Ready', 'ok');
      renderSummary();
      renderProxy();
      renderReport();
    });
  }

  function runAll() {
    state.browser = collectBrowserInfo();
    state.hardware = collectHardwareInfo();
    state.timing = collectTiming();
    state.caps = collectCapabilities(state.browser, state.hardware);
    state.providers = [];
    state.publicIp = state.localOnly ? { status: 'skipped' } : { status: 'pending' };
    state.dualStack = { checked: false, ipv4: null, ipv6: null };
    state.proxy = evaluateProxyTor(state);
    renderAll();

    fetchModernBattery(function (bat) {
      state.hardware.battery = bat;
      renderHardware();
    });
    runProviders(false);
  }

  /* ---- Controls & Event Binding ---- */
  function applyTheme(dark) {
    state.dark = Boolean(dark);
    if (state.dark) { addClass(document.body, 'dark'); }
    else { removeClass(document.body, 'dark'); }
    setText('btn-theme', state.dark ? 'Light Mode' : 'Dark Mode');
    safeCall(function () {
      if (window.localStorage) { window.localStorage.setItem('ci_lite_theme', state.dark ? 'dark' : 'light'); }
    }, null);
  }

  function downloadBlob(name, content, mime) {
    if (typeof window.Blob === 'undefined' || !window.URL || !window.URL.createObjectURL) {
      setText('export-msg', 'Download unsupported on this browser - use Select All.');
      return;
    }
    safeCall(function () {
      var blob = new window.Blob([content], { type: mime });
      var url = window.URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { window.URL.revokeObjectURL(url); }, 1000);
      setText('export-msg', 'Downloaded ' + name);
    }, null);
  }

  function bindUi() {
    var chkLocal = getEl('chk-local');
    if (chkLocal) {
      chkLocal.checked = state.localOnly;
      addEvt(chkLocal, 'click', function () {
        state.localOnly = Boolean(chkLocal.checked);
        runAll();
      });
    }

    addEvt(getEl('btn-refresh'), 'click', function () {
      state.torFeed = null;
      state.pingMsg = '';
      runAll();
    });

    addEvt(getEl('btn-theme'), 'click', function () {
      applyTheme(!state.dark);
    });

    /* Delegated clicks for dynamically re-rendered buttons */
    addEvt(document, 'click', function (e) {
      var t = getTarget(e);
      if (!t) { return; }
      var id = t.id;
      if (id === 'flt-all') { state.compatFilter = 'all'; renderCompat(); }
      else if (id === 'flt-yes') { state.compatFilter = 'yes'; renderCompat(); }
      else if (id === 'flt-no') { state.compatFilter = 'no'; renderCompat(); }
      else if (id === 'btn-all-ip') {
        t.disabled = true;
        t.innerHTML = 'Querying...';
        runProviders(true);
      } else if (id === 'btn-ping') {
        t.disabled = true;
        state.pingMsg = 'Pinging current origin...';
        renderNetwork();
        runPingTest(function (msg) {
          state.pingMsg = msg;
          renderNetwork();
        });
      } else if (id === 'btn-tor-list') {
        t.disabled = true;
        t.innerHTML = 'Checking...';
        triggerTorList();
      } else if (id === 'btn-webrtc') {
        t.disabled = true;
        t.innerHTML = 'Probing...';
        runWebRtcCheck(function (res) {
          state.webrtc = res;
          state.proxy = evaluateProxyTor(state);
          renderSummary();
          renderProxy();
          renderReport();
        });
      }
    });

    /* Input / Touch tester */
    function showInput(msg) { setText('input-out', msg); }
    addEvt(getEl('key-input'), 'keydown', function (e) {
      e = e || window.event;
      showInput('Event: keydown | keyCode: ' + (e.keyCode || 0) + ' | which: ' + (e.which || 0) + ' | key: ' + (e.key || 'N/A'));
    });
    addEvt(getEl('key-input'), 'keypress', function (e) {
      e = e || window.event;
      showInput('Event: keypress | charCode: ' + (e.charCode || 0) + ' | keyCode: ' + (e.keyCode || 0) + ' | key: ' + (e.key || 'N/A'));
    });
    var pad = getEl('touch-pad');
    addEvt(pad, 'mousedown', function (e) {
      e = e || window.event;
      showInput('Event: mousedown | button: ' + (e.button !== undefined ? e.button : 'N/A') + ' | x: ' + (e.clientX || 0) + ', y: ' + (e.clientY || 0));
    });
    addEvt(pad, 'touchstart', function (e) {
      e = e || window.event;
      var cnt = e.touches ? e.touches.length : 0;
      var x = (e.touches && e.touches[0]) ? Math.round(e.touches[0].clientX) : 0;
      var y = (e.touches && e.touches[0]) ? Math.round(e.touches[0].clientY) : 0;
      showInput('Event: touchstart | touches: ' + cnt + ' | x: ' + x + ', y: ' + y);
    });

    /* Mini benchmark */
    addEvt(getEl('btn-bench'), 'click', function () {
      setText('bench-out', 'Running benchmark...');
      setTimeout(function () {
        setText('bench-out', runMiniBenchmark());
      }, 20);
    });

    /* Export buttons */
    addEvt(getEl('btn-select-report'), 'click', function () {
      var area = getEl('txt-report');
      if (area) { area.focus(); area.select(); setText('export-msg', 'Selected - press Ctrl+C / Cmd+C to copy.'); }
    });
    addEvt(getEl('btn-copy-report'), 'click', function () {
      var area = getEl('txt-report');
      if (!area) { return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(area.value).then(
          function () { setText('export-msg', 'Copied to clipboard.'); },
          function () { area.select(); setText('export-msg', 'Selected (copy manually).'); }
        );
      } else {
        area.focus();
        area.select();
        var ok = safeCall(function () { return document.execCommand('copy'); }, false);
        setText('export-msg', ok ? 'Copied to clipboard.' : 'Selected (copy manually).');
      }
    });
    addEvt(getEl('btn-dl-txt'), 'click', function () {
      downloadBlob('connection-lite-report.txt', buildPlainReport(), 'text/plain;charset=utf-8');
    });
    addEvt(getEl('btn-dl-json'), 'click', function () {
      if (!window.JSON || !window.JSON.stringify) {
        setText('export-msg', 'JSON.stringify unavailable on this browser.');
        return;
      }
      var payload = {
        time: new Date().toString(),
        publicIp: state.publicIp,
        providers: state.providers,
        dualStack: state.dualStack,
        proxy: state.proxy,
        browser: state.browser,
        hardware: state.hardware,
        timing: state.timing,
        capabilities: state.caps
      };
      downloadBlob('connection-lite-report.json', window.JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    });

    /* Live clock & resize */
    setInterval(function () {
      setText('clock-text', 'Local: ' + fmtTimeStr(new Date()));
    }, 1000);
    setText('clock-text', 'Local: ' + fmtTimeStr(new Date()));

    var resizeTimer = null;
    addEvt(window, 'resize', function () {
      if (resizeTimer) { clearTimeout(resizeTimer); }
      resizeTimer = setTimeout(function () {
        var vp = getViewport();
        state.hardware.vpW = vp.w;
        state.hardware.vpH = vp.h;
        renderSummary();
        renderHardware();
      }, 250);
    });
  }

  /* ---- Init ---- */
  var savedTheme = safeCall(function () {
    return window.localStorage ? window.localStorage.getItem('ci_lite_theme') : null;
  }, null);
  if (flags.dark || savedTheme === 'dark') { applyTheme(true); }
  else { applyTheme(false); }

  bindUi();
  runAll();

  CI.getState = function () { return state; };
  CI.evaluateProxyTor = evaluateProxyTor;
  CI.runMiniBenchmark = runMiniBenchmark;
  CI.buildPlainReport = buildPlainReport;
})();
