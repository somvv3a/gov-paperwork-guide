/* ورقي — تطبيق الأوراق والمكاتب الحكومية */
(function () {
  'use strict';

  var CATALOG = JSON.parse(document.getElementById('data-catalog').textContent);
  var OFFICES = JSON.parse(document.getElementById('data-offices').textContent).offices;

  var GOVS = [
    { n: 'القاهرة', lat: 30.0444, lon: 31.2357 },
    { n: 'الجيزة', lat: 30.0131, lon: 31.2089 },
    { n: 'القليوبية', lat: 30.4659, lon: 31.1848 },
    { n: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
    { n: 'الشرقية', lat: 30.5877, lon: 31.5020 },
    { n: 'الدقهلية', lat: 31.0409, lon: 31.3785 },
    { n: 'البحيرة', lat: 30.8480, lon: 30.3436 },
    { n: 'المنوفية', lat: 30.5972, lon: 30.9876 },
    { n: 'الغربية', lat: 30.8754, lon: 31.0335 },
    { n: 'كفر الشيخ', lat: 31.1107, lon: 30.9388 },
    { n: 'دمياط', lat: 31.4165, lon: 31.8133 },
    { n: 'بورسعيد', lat: 31.2653, lon: 32.3019 },
    { n: 'الإسماعيلية', lat: 30.5965, lon: 32.2715 },
    { n: 'السويس', lat: 29.9668, lon: 32.5498 },
    { n: 'شمال سيناء', lat: 31.1320, lon: 33.7985 },
    { n: 'جنوب سيناء', lat: 28.5800, lon: 33.9300 },
    { n: 'البحر الأحمر', lat: 26.0000, lon: 33.8000 },
    { n: 'الوادي الجديد', lat: 25.4400, lon: 30.5500 },
    { n: 'مطروح', lat: 31.3543, lon: 27.2373 },
    { n: 'الفيوم', lat: 29.3084, lon: 30.8428 },
    { n: 'بني سويف', lat: 29.0661, lon: 31.0994 },
    { n: 'المنيا', lat: 28.1099, lon: 30.7503 },
    { n: 'أسيوط', lat: 27.1809, lon: 31.1837 },
    { n: 'سوهاج', lat: 26.5591, lon: 31.6957 },
    { n: 'قنا', lat: 26.1551, lon: 32.7160 },
    { n: 'الأقصر', lat: 25.6872, lon: 32.6396 },
    { n: 'أسوان', lat: 24.0889, lon: 32.8998 }
  ];

  var TYPE_LABEL = {
    civil: 'سجل مدني', traffic: 'وحدة مرور', court: 'محكمة', notary: 'شهر عقاري وتوثيق',
    insurance: 'مكتب تأمينات', ration: 'إدارة تموين', military: 'منطقة تجنيد',
    hospital: 'مستشفى حكومي', labor: 'مكتب عمل', passport: 'جوازات', police: 'قسم شرطة'
  };

  var SRC_LABEL = {
    official: 'مصدر رسمي',
    directory: 'دليل تجاري — محتاج تأكيد',
    osm: 'خريطة OpenStreetMap — محتاج تأكيد'
  };

  var GOV_KEY = 'waraqy.gov.v1';
  var state = {
    gov: null,
    q: '',
    cat: 'all',
    pos: null,
    route: { name: 'home' }
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function govOf(name) {
    for (var i = 0; i < GOVS.length; i++) if (GOVS[i].n === name) return GOVS[i];
    return null;
  }
  function dist(a, b) {
    var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    var la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function km(d) {
    if (d == null) return '';
    if (d < 1) return Math.round(d * 1000) + ' متر';
    return (d < 10 ? d.toFixed(1) : Math.round(d)) + ' كم';
  }
  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('on'); }, ms || 3200);
  }
  function nearestGov(lat, lon) {
    var best = null, bd = 1e9;
    GOVS.forEach(function (g) {
      var d = dist({ lat: lat, lon: lon }, g);
      if (d < bd) { bd = d; best = g; }
    });
    return { gov: best, km: bd };
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return esc(iso);
    return '<span class="dt">' + p[2] + '/' + p[1] + '/' + p[0] + '</span>';
  }
  var ICO = {
    pin: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };
  function gmaps(lat, lon, label) {
    return 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lon +
      (label ? '&query_place_id=' : '');
  }
  function gmapsSearch(q) {
    return 'https://www.google.com/maps/search/' + encodeURIComponent(q);
  }

  /* ---------- state persistence ---------- */
  function loadGov() {
    try {
      var v = localStorage.getItem(GOV_KEY);
      if (v && govOf(v)) return v;
    } catch (e) { }
    return null;
  }
  function saveGov(n) {
    state.gov = n;
    try { localStorage.setItem(GOV_KEY, n); } catch (e) { }
  }
  /* ---------- home ---------- */
  function verifiedCount() {
    return CATALOG.services.filter(function (s) { return s.verified === 'verified'; }).length;
  }

  function renderHome() {
    var app = $('#app');
    var vc = verifiedCount();
    var govName = state.gov || 'اختار محافظتك';
    var html = '' +
      '<header class="appbar">' +
      '  <div class="toprow">' +
      '    <div class="brand">ورقي<small>اعرف الورق والرسوم والخطوات وأقرب مكتب قبل ما تروح</small></div>' +
      '    <div class="pill-date">آخر مراجعة ' + fmtDate(CATALOG.reviewedAt) + '</div>' +
      '  </div>' +
      '  <div class="stats">' +
      '    <span><b>' + CATALOG.services.length + '</b> خدمة</span>' +
      '    <span><b>' + vc + '</b> اتأكدنا منها من مصدر رسمي</span>' +
      '    <span><b>' + OFFICES.length + '</b> مكتب</span>' +
      '  </div>' +
      '</header>' +
      '<div class="wrap"><div class="searchcard">' +
      '  <div class="searchrow"><span style="color:#93a09d">' + ICO.search + '</span><input id="q" type="search" placeholder="دور على خدمة… (جواز، تموين، محكمة، تأمينات)" value="' + esc(state.q) + '"></div>' +
      '  <div class="govrow">' +
      '    <button class="govbtn" id="govbtn">' + ICO.pin + ' محافظتك: ' + esc(govName) + ' <span class="chev">▼</span></button>' +
      '    <span class="govhint">بترتب المكاتب على محافظتك الأول</span>' +
      '  </div>' +
      '</div></div>' +
      '<div class="chips" id="chips"></div>' +
      '<div class="list" id="svclist"></div>' +
      '<div class="disc">' + esc(CATALOG.disclaimer) + '</div>';

    app.innerHTML = html;

    var chips = $('#chips');
    var cats = [{ id: 'all', name: 'الكل' }].concat(CATALOG.categories);
    cats.forEach(function (c) {
      var b = el('<button class="chip' + (state.cat === c.id ? ' on' : '') + '">' + esc(c.name) + '</button>');
      b.addEventListener('click', function () {
        state.cat = c.id;
        chips.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        renderList();
      });
      chips.appendChild(b);
    });

    $('#q').addEventListener('input', function (e) { state.q = e.target.value; renderList(); });
    $('#govbtn').addEventListener('click', openGovSheet);
    renderList();
    window.scrollTo(0, 0);
  }

  function matches(s, q) {
    if (!q) return true;
    var hay = [s.title, s.summary, s.authority, s.id].join(' ');
    (s.docs || []).forEach(function (d) { hay += ' ' + d.t; });
    return hay.toLowerCase().indexOf(q.toLowerCase()) !== -1;
  }

  function renderList() {
    var list = $('#svclist');
    if (!list) return;
    var q = state.q.trim();
    var items = CATALOG.services.filter(function (s) {
      return (state.cat === 'all' || s.cat === state.cat) && matches(s, q);
    });
    list.innerHTML = '';
    if (!items.length) {
      list.appendChild(el('<div class="empty"><h3>مفيش خدمة بالاسم ده</h3><p>جرّب كلمة تانية زي «جواز» أو «تموين» أو «محكمة».</p></div>'));
      return;
    }
    items.forEach(function (s) {
      var cat = CATALOG.categories.filter(function (c) { return c.id === s.cat; })[0];
      var card = el(
        '<button class="svc">' +
        '<span class="txt"><h3>' + esc(s.title) + '</h3>' +
        '<p>' + esc(cat ? cat.name : '') + ' · ' + esc(s.authority) + '</p></span>' +
        '<span class="badge ' + (s.verified === 'verified' ? 'ok' : 'warn') + '">' +
        (s.verified === 'verified' ? 'اتأكدنا منه' : 'لسه ما اتأكدش') + '</span>' +
        '<span class="arrow">‹</span></button>');
      card.addEventListener('click', function () { location.hash = '#/s/' + s.id; });
      list.appendChild(card);
    });
  }

  /* ---------- governorate sheet ---------- */
  function openGovSheet() {
    var bg = el('<div class="sheet-bg"><div class="sheet">' +
      '<div class="handle"></div>' +
      '<h2>محافظتك</h2>' +
      '<p>المكاتب بتترتب على محافظتك الأول، وبعدها المحافظات اللي جنبها.</p>' +
      '<div class="govgrid" id="govgrid"></div>' +
      '<div class="autolocate"><button class="locate" id="autogov">' + ICO.pin + ' حدد محافظتي من موقعي</button></div>' +
      '</div></div>');
    document.body.appendChild(bg);
    var grid = $('#govgrid', bg);
    GOVS.forEach(function (g) {
      var b = el('<button class="govitem' + (state.gov === g.n ? ' on' : '') + '">' + esc(g.n) + '</button>');
      b.addEventListener('click', function () {
        saveGov(g.n);
        bg.remove();
        toast('محافظتك اتظبطت على ' + g.n);
        route();
      });
      grid.appendChild(b);
    });
    $('#autogov', bg).addEventListener('click', function () {
      toast('بندور على موقعك…', 8000);
      navigator.geolocation.getCurrentPosition(function (p) {
        var r = nearestGov(p.coords.latitude, p.coords.longitude);
        state.pos = { lat: p.coords.latitude, lon: p.coords.longitude };
        saveGov(r.gov.n);
        bg.remove();
        toast('موقعك أقرب لـ ' + r.gov.n + ' — ظبطناها');
        route();
      }, function () {
        toast('مش قادرين نعرف موقعك. اختار محافظتك من القايمة.');
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    });
    bg.addEventListener('click', function (e) { if (e.target === bg) bg.remove(); });
  }
  /* ---------- service page ---------- */
  function findService(id) {
    for (var i = 0; i < CATALOG.services.length; i++) if (CATALOG.services[i].id === id) return CATALOG.services[i];
    return null;
  }

  function renderService(s) {
    var app = $('#app');
    var cat = CATALOG.categories.filter(function (c) { return c.id === s.cat; })[0];
    var typeName = TYPE_LABEL[s.office] || 'مكتب';
    var h = '' +
      '<div class="backbar"><button class="back" id="back">› رجوع</button></div>' +
      '<div class="svc-head">' +
      '  <h1>' + esc(s.title) + '</h1>' +
      '  <div class="auth">' + esc(s.authority) + '</div>' +
      '  <div class="metarow">' +
      '    <span class="badge ' + (s.verified === 'verified' ? 'ok' : 'warn') + '">' +
      (s.verified === 'verified' ? 'اتأكدنا منه' : 'لسه ما اتأكدش') + '</span>' +
      '    <span class="badge ghost">آخر مراجعة ' + fmtDate(s.reviewed) + '</span>' +
      '    <span class="badge ghost">' + esc(cat ? cat.name : '') + '</span>' +
      '  </div>' +
      '  <button class="cta" id="nearest"><span>' + ICO.pin + ' أقرب مكتب من اللي عندنا<small>' + esc(typeName) + '</small></span></button>' +
      '</div>';

    if (s.summary) h += '<div class="block"><div class="summary">' + esc(s.summary) + '</div></div>';

    if (s.docs && s.docs.length) {
      h += '<div class="block"><h2><span class="n">1</span> الورق اللي هتحتاجه</h2>';
      s.docs.forEach(function (d) {
        h += '<div class="item"><span class="dot' + (d.v ? '' : ' q') + '">' + (d.v ? '✓' : '?') + '</span>' +
          '<span class="body">' + esc(d.t) +
          (d.v ? '' : '<span class="flag">لسه ما اتأكدش</span>') +
          (d.src ? '<span class="src">المصدر: ' + esc(d.src) + '</span>' : '') +
          (d.note ? '<span class="src">' + esc(d.note) + '</span>' : '') +
          '</span></div>';
      });
      h += '</div>';
    }

    if (s.fees && s.fees.length) {
      h += '<div class="block"><h2><span class="n">2</span> الرسوم</h2>';
      s.fees.forEach(function (f) {
        var unknown = f.v === false || f.amount === 'لسه ما اتأكدش';
        h += '<div class="fee"><span>' + esc(f.label) + '</span><span class="amt' + (unknown ? ' unk' : '') + '">' + esc(f.amount) + '</span></div>';
        if (f.note) h += '<div class="note">' + esc(f.note) + '</div>';
      });
      h += '</div>';
    }

    if (s.steps && s.steps.length) {
      h += '<div class="block"><h2><span class="n">3</span> الخطوات بالترتيب</h2>';
      s.steps.forEach(function (st, i) {
        h += '<div class="item"><span class="dot' + (st.v ? '' : ' q') + '">' + (i + 1) + '</span>' +
          '<span class="body">' + esc(st.t) + (st.v ? '' : '<span class="flag">لسه ما اتأكدش</span>') +
          (st.src ? '<span class="src">المصدر: ' + esc(st.src) + '</span>' : '') + '</span></div>';
      });
      h += '</div>';
    }

    if (s.duration) {
      h += '<div class="block"><h2><span class="n">4</span> المدة</h2><div class="summary">' + esc(s.duration) + '</div></div>';
    }

    if (s.notes && s.notes.length) {
      h += '<div class="block"><h2>ملاحظات</h2>';
      s.notes.forEach(function (n) {
        h += '<div class="item"><span class="dot q">•</span><span class="body">' + esc(n) + '</span></div>';
      });
      h += '</div>';
    }

    var links = [];
    if (s.source && s.source.url) links.push(s.source);
    (s.extra || []).forEach(function (x) { if (x && x.url) links.push(x); });
    if (links.length) {
      h += '<div class="block"><h2>المصادر الرسمية</h2>';
      links.forEach(function (l) {
        h += '<a class="src-link" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
          '<span>' + esc(l.label || l.url) + '</span><span class="ext">↗</span></a>';
      });
      h += '</div>';
    }

    h += '<div class="disc">' + esc(CATALOG.disclaimer) + '</div>';
    app.innerHTML = h;
    $('#back').addEventListener('click', function () { history.length > 1 ? history.back() : (location.hash = '#/'); });
    $('#nearest').addEventListener('click', function () { location.hash = '#/n/' + s.id; });
    window.scrollTo(0, 0);
  }
  /* ---------- nearest page ---------- */
  var map = null, userMarker = null, markers = [];

  function killMap() {
    if (map) { try { map.remove(); } catch (e) { } map = null; userMarker = null; markers = []; }
  }

  function officeDistance(o, origin) {
    if (!origin) return null;
    return dist({ lat: origin.lat, lon: origin.lon }, { lat: o.lat, lon: o.lon });
  }

  function renderNearest(s) {
    var app = $('#app');
    var typeName = TYPE_LABEL[s.office] || 'مكتب';
    var govName = state.gov || 'القليوبية';
    var all = OFFICES.filter(function (o) { return o.type === s.office; });
    var origin = state.pos || govOf(govName);
    var inGov = all.filter(function (o) { return o.gov === govName; });
    var outGov = all.filter(function (o) { return o.gov !== govName; });
    var byDist = function (a, b) {
      var da = officeDistance(a, origin), db = officeDistance(b, origin);
      return (da == null ? 9e9 : da) - (db == null ? 9e9 : db);
    };
    inGov.sort(byDist);
    outGov.sort(byDist);

    var h = '' +
      '<div class="backbar"><button class="back" id="back">› رجوع</button>' +
      '<span style="font-size:13px;color:#697976">' + esc(s.title) + '</span></div>' +
      '<div class="mapbox">' +
      '  <div id="map"></div>' +
      '  <div class="maptools">' +
      '    <button class="mbtn" id="zin" aria-label="تكبير">+</button>' +
      '    <button class="mbtn" id="zout" aria-label="تصغير">−</button>' +
      '    <button class="mbtn" id="zrec" aria-label="رجّع للمكان">⌖</button>' +
      '  </div>' +
      '</div>' +
      '<div class="locatebar"><button class="locate" id="locate">' + ICO.pin + ' أقرب مكان ليا</button></div>' +
      '<div id="locnote"></div>' +
      '<div class="maplabel" id="maplabel">' + (state.pos ? 'الخريطة على موقعك' : 'الخريطة على ' + esc(govName) + ' — دوس «أقرب مكان ليا» يستخدم موقعك') + '</div>';

    if (inGov.length) {
      h += '<div class="sechead">أقرب ' + esc(typeName) + ' من اللي عندنا في ' + esc(govName) + ' <span class="cnt">' + inGov.length + '</span></div>' +
        '<div class="covline">القايمة دي من المكاتب اللي عندنا في التطبيق — مش كل مكاتب مصر. المصدر مكتوب تحت كل مكتب.</div>' +
        '<div class="list" id="ingov"></div>';
    } else {
      h += '<div class="empty" style="margin-top:12px">' +
        '<h3>مفيش ' + esc(typeName) + ' متأكدين منه في ' + esc(govName) + ' لسه</h3>' +
        '<p>ما بنحطش عنوان من دماغنا. دوّر على الخريطة أو شوف أقرب محافظة فيها مكتب متأكد منه.</p>' +
        '<a class="cta" href="' + esc(gmapsSearch(typeName + ' ' + govName)) + '" target="_blank" rel="noopener">' + ICO.pin + ' دوّر على خرائط جوجل</a>' +
        '</div>';
    }

    if (outGov.length) {
      h += '<div class="sechead">' + (inGov.length ? 'مكاتب في محافظات تانية' : 'أقرب مكاتب في محافظات تانية') +
        ' <span class="cnt">' + outGov.length + '</span></div>' +
        '<div class="list" id="outgov"></div>';
    }

    h += '<div class="disc">العناوين والمواعيد محتاجة تأكيد بالتليفون قبل ما تروح. ' +
      'المصدر مكتوب تحت كل مكتب، واللي من OpenStreetMap أو من دليل تجاري دبوسه تقريبي.</div>';

    app.innerHTML = h;
    $('#back').addEventListener('click', function () { location.hash = '#/s/' + s.id; });

    if (inGov.length) $('#ingov').appendChild(officeList(inGov, origin, govName, false));
    if (outGov.length) $('#outgov').appendChild(officeList(outGov.slice(0, 12), origin, govName, true));

    initMap(inGov, outGov, origin, s);

    $('#locate').addEventListener('click', function () { locateUser(s); });
    $('#zin').addEventListener('click', function () { if (map) map.zoomIn(); });
    $('#zout').addEventListener('click', function () { if (map) map.zoomOut(); });
    $('#zrec').addEventListener('click', function () { recentre(inGov, outGov, origin); });
    window.scrollTo(0, 0);
  }

  function showLocProblem(err, s) {
    var box = $('#locnote');
    if (!box) return;
    var denied = err && err.code === 1;
    var title = denied ? 'مش عارفين موقعك — انت رافض إذن الموقع' : 'مش قادرين نحدد موقعك دلوقتي';
    var body = denied
      ? 'الخريطة والقايمة على ' + esc(state.gov || 'القليوبية') + ' لأن ده اللي انت مختاره. لو عايز تغيّرها، اختار محافظتك بإيدك.'
      : 'يمكن الشبكة أو الـ GPS مش متاحين. الخريطة والقايمة على ' + esc(state.gov || 'القليوبية') + '، وتقدر تختار محافظتك بإيدك.';
    box.innerHTML = '<div class="notice"><b>' + title + '</b>' + body +
      '<button id="pickgov">اختار محافظتك</button></div>';
    var b = $('#pickgov');
    if (b) b.addEventListener('click', function () { openGovSheet(); });
  }

  function officeList(items, origin, govName, isOther) {
    var frag = document.createDocumentFragment();
    items.forEach(function (o) {
      var d = officeDistance(o, origin);
      var card = el('<div class="off">' +
        '<h3>' + esc(o.name) + '</h3>' +
        '<div class="meta">' + esc(o.area || '') + (o.hours ? ' · ' + esc(o.hours) : '') + '</div>' +
        '<div class="row">' +
        (d != null ? '<span class="dist">' + km(d) + '</span>' : '') +
        (isOther ? '<span class="badge ghost">' + esc(o.gov) + '</span>' : '') +
        '<a class="gmaps" href="' + esc(gmaps(o.lat, o.lon, o.name)) + '" target="_blank" rel="noopener">افتح في خرائط جوجل ↗</a>' +
        '</div>' +
        '<div class="srcline">' + esc(o.src || SRC_LABEL[o.srcKind] || '') + '</div>' +
        '</div>');
      frag.appendChild(card);
    });
    return frag;
  }

  function initMap(inGov, outGov, origin, s) {
    killMap();
    var box = $('#map');
    if (!box) return;
    map = L.map(box, {
      zoomControl: false, attributionControl: true,
      minZoom: 12, maxZoom: 18, zoom: 16,
      dragging: true, touchZoom: true, doubleClickZoom: true, scrollWheelZoom: false,
      tap: true
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap'
    }).addTo(map);

    window.__map = map;
    var inPts = [], outPts = [];
    inGov.forEach(function (o) { inPts.push(addMarker(o, false)); });
    outGov.forEach(function (o) { outPts.push(addMarker(o, true)); });

    if (state.pos) {
      map.setView([state.pos.lat, state.pos.lon], 15);
      addUser(state.pos);
    } else {
      var fp = inPts.length ? inPts : outPts.slice(0, 6);
      try {
        if (fp.length === 1) map.setView(fp[0].getLatLng(), 15);
        else if (fp.length) map.fitBounds(L.latLngBounds(fp).pad(0.35), { maxZoom: 15 });
        else if (origin) map.setView([origin.lat, origin.lon], 13);
      } catch (e) { if (origin) map.setView([origin.lat, origin.lon], 13); }
    }
  }

  function addMarker(o, isOther) {
    var m = L.circleMarker([o.lat, o.lon], {
      radius: isOther ? 6 : 8,
      color: '#fff', weight: 2,
      fillColor: isOther ? '#94a3a0' : '#10695f', fillOpacity: 1
    }).addTo(map);
    m.bindPopup('<b>' + esc(o.name) + '</b><br>' + esc(o.area || ''));
    m.on('click', function () { m.openPopup(); });
    markers.push(m);
    return m;
  }

  function addUser(pos) {
    if (!map) return;
    if (userMarker) { try { map.removeLayer(userMarker); } catch (e) { } }
    userMarker = L.circleMarker([pos.lat, pos.lon], {
      radius: 7, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1
    }).addTo(map).bindPopup('موقعك');
  }

  function recentre(inGov, outGov, origin) {
    if (!map) return;
    if (state.pos) { map.setView([state.pos.lat, state.pos.lon], 15); return; }
    if (origin) map.setView([origin.lat, origin.lon], 15);
  }

  function locateUser(s) {
    var btn = $('#locate');
    if (!navigator.geolocation) { toast('المتصفح ده مش بيدعم تحديد الموقع'); return; }
    btn.classList.add('busy');
    btn.textContent = 'بندور على موقعك…';
    navigator.geolocation.getCurrentPosition(function (p) {
      state.pos = { lat: p.coords.latitude, lon: p.coords.longitude };
      var r = nearestGov(state.pos.lat, state.pos.lon);
      if (!state.gov) saveGov(r.gov.n);
      btn.classList.remove('busy');
      btn.innerHTML = ICO.pin + ' أقرب مكان ليا';
      toast('لقينا موقعك (±' + Math.round(p.coords.accuracy) + ' متر)');
      renderNearest(s);
      setTimeout(function () {
        if (!map || !state.pos) return;
        map.setView([state.pos.lat, state.pos.lon], 15);
        var near = OFFICES.filter(function (o) {
          return o.type === s.office && officeDistance(o, state.pos) != null && officeDistance(o, state.pos) < 6;
        });
        near.forEach(function (o) {
          L.circleMarker([o.lat, o.lon], {
            radius: 12, color: '#10695f', weight: 2, opacity: .55, fillOpacity: 0
          }).addTo(map);
        });
      }, 80);
    }, function (err) {
      btn.classList.remove('busy');
      btn.innerHTML = ICO.pin + ' أقرب مكان ليا';
      showLocProblem(err, s);
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }
  /* ---------- router ---------- */
  function route() {
    var h = (location.hash || '').replace(/^#/, '') || '/';
    killMap();
    if (h.indexOf('/s/') === 0) {
      var s = findService(h.slice(3));
      if (s) return renderService(s);
    }
    if (h.indexOf('/n/') === 0) {
      var n = findService(h.slice(3));
      if (n) return renderNearest(n);
    }
    renderHome();
  }

  window.addEventListener('hashchange', route);

  /* ---------- boot ---------- */
  state.gov = loadGov();

  function autoGov() {
    if (state.gov || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (p) {
      var r = nearestGov(p.coords.latitude, p.coords.longitude);
      state.pos = { lat: p.coords.latitude, lon: p.coords.longitude };
      saveGov(r.gov.n);
      if (route && (location.hash || '') === '') renderHome();
      toast('ظبطنا محافظتك على ' + r.gov.n + ' من موقعك — تقدر تغيّرها');
    }, function () {
      if (!state.gov) {
        saveGov('القليوبية');
        if ((location.hash || '') === '') renderHome();   // ما نكسرش صفحة اتفتحت من لينك مباشر
      }
    }, { enableHighAccuracy: false, timeout: 6000, maximumAge: 600000 });
  }

  route();
  setTimeout(autoGov, 600);
})();
