/* لسان — تفاعل الموقع */
(function () {
  "use strict";
  var E = (window.EXAMS || []);
  var BY = {};
  function badge(e) { return '<span class="lb lb-' + e.lang_code + '">' + e.code + "</span>"; }
  E.forEach(function (e) { BY[e.slug] = e; });

  /* ---------- nav ---------- */
  var burger = document.getElementById("burger"), nav = document.getElementById("nav");
  if (burger) burger.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* ---------- search ---------- */
  var panel = document.getElementById("searchPanel");
  var input = document.getElementById("searchInput");
  var out = document.getElementById("searchResults");
  var idx = window.SEARCH_INDEX || [];

  function openSearch(q) {
    if (!panel) return;
    panel.classList.add("open");
    input.value = q || "";
    renderSearch(input.value);
    setTimeout(function () { input.focus(); }, 30);
  }
  function closeSearch() { if (panel) panel.classList.remove("open"); }

  function score(item, q) {
    var s = 0, t = item.t.toLowerCase(), d = (item.d || "").toLowerCase(), k = (item.k || "").toLowerCase();
    if (t.indexOf(q) > -1) s += 6;
    if (k.indexOf(q) > -1) s += 4;
    if (d.indexOf(q) > -1) s += 2;
    if (t.indexOf(q) === 0) s += 4;
    return s;
  }
  function renderSearch(q) {
    if (!out) return;
    q = (q || "").trim().toLowerCase();
    if (q.length < 2) { out.innerHTML = '<div class="sr-empty">اكتب حرفين على الأقل — مثال: آيلتس، رسوم، مواعيد، ديلف.</div>'; return; }
    var hits = idx.map(function (it) { return { it: it, s: score(it, q) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 9);
    if (!hits.length) { out.innerHTML = '<div class="sr-empty">لا نتائج. جرّب كلمة أخرى أو ابدأ من صفحة الامتحانات.</div>'; return; }
    out.innerHTML = hits.map(function (x) {
      return '<a class="sr-item" href="' + x.it.u + '"><b>' + x.it.t + '</b><span>' + (x.it.d || "") + '</span></a>';
    }).join("");
  }
  window.openSearch = openSearch;
  var sb = document.getElementById("searchBtn");
  if (sb) sb.addEventListener("click", function () { openSearch(""); });
  if (input) input.addEventListener("input", function () { renderSearch(input.value); });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeSearch();
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "k") { ev.preventDefault(); openSearch(""); }
  });
  if (panel) panel.addEventListener("click", function (ev) { if (ev.target === panel) closeSearch(); });
  var hs = document.getElementById("heroSearch");
  if (hs) hs.addEventListener("keydown", function (ev) { if (ev.key === "Enter") openSearch(hs.value); });

  /* ---------- language filter ---------- */
  var lf = document.getElementById("langFilter");
  if (lf) {
    var cells = Array.prototype.slice.call(document.querySelectorAll(".exam-cell"));
    var count = document.getElementById("filterCount");
    function apply(lang) {
      var n = 0;
      cells.forEach(function (c) {
        var show = (lang === "all" || c.getAttribute("data-lang") === lang);
        c.style.display = show ? "" : "none";
        if (show) n++;
      });
      if (count) count.textContent = n + " امتحانًا معروضًا.";
    }
    lf.addEventListener("click", function (ev) {
      var b = ev.target.closest(".lang-chip");
      if (!b) return;
      lf.querySelectorAll(".lang-chip").forEach(function (x) { x.classList.remove("is-on"); });
      b.classList.add("is-on");
      apply(b.getAttribute("data-lang"));
    });
    apply("all");
  }

  /* ---------- compare ---------- */
  var picker = document.getElementById("comparePicker");
  var table = document.getElementById("compareTable");
  if (picker && table) {
    function current() {
      return Array.prototype.slice.call(picker.querySelectorAll("input:checked")).map(function (i) { return i.value; }).slice(0, 3);
    }
    function draw() {
      var sel = current();
      var head = table.querySelector("thead tr");
      head.innerHTML = "<th>البند</th>" + sel.map(function (s) {
        var e = BY[s]; return '<th><a href="exams/' + s + '.html">' + badge(e) + " " + e.name_ar + "</a><br><span class=\"muted\" style=\"font-weight:400;font-size:.76rem\">" + e.name_en + "</span></th>";
      }).join("");
      var labels = ["اللغة", "الجهة المنظمة", "صيغة الأداء", "المدة", "مقياس الدرجة", "صلاحية النتيجة", "ظهور النتيجة", "الرسوم (مصر)", "الأغراض", "المستوى التقريبي", "ملاحظة"];
      var get = [
        function (e) { return e.lang; }, function (e) { return e.provider; },
        function (e) { return e.formats.join(" · "); }, function (e) { return e.duration; },
        function (e) { return e.score_scale; }, function (e) { return e.validity; },
        function (e) { return e.results; }, function (e) { return e.fee_eg; },
        function (e) { return e.purposes.join("، "); },
        function (e) { return "★".repeat(e.difficulty) + "☆".repeat(5 - e.difficulty); },
        function (e) { return e.tagline; }
      ];
      var body = table.querySelector("tbody");
      body.innerHTML = labels.map(function (l, i) {
        return "<tr><td>" + l + "</td>" + sel.map(function (s) { return "<td>" + get[i](BY[s]) + "</td>"; }).join("") + "</tr>";
      }).join("");
    }
    picker.addEventListener("change", function (ev) {
      var checked = picker.querySelectorAll("input:checked");
      if (checked.length > 3) { ev.target.checked = false; return; }
      if (checked.length === 0) { ev.target.checked = true; return; }
      draw();
    });
    draw();
  }

  /* ---------- wizard ---------- */
  var wiz = document.getElementById("wizard");
  if (wiz) {
    var ans = {};
    var reason = {
      ielts: "أوسع قبولًا للدراسة والهجرة، ونسخة UKVI للتأشيرات البريطانية.",
      toefl: "الافتراضي للجامعات الأمريكية والكندية، ونتيجته بعد 3 أيام.",
      det: "الأسرع والأرخص، لكن تحقق أن جامعتك تقبله.",
      pte: "سريع وأرخص في مصر، وقوي لأستراليا ونيوزيلندا وبريطانيا (UKVI).",
      cae: "شهادة دائمة تناسب العمل وإثبات المستوى لسنوات.",
      oet: "المصمم للمهن الصحية، بسيناريوهات سريرية.",
      toeic: "الأنسب لسوق العمل والشركات، لا للجامعة أو الهجرة.",
      delf: "الشهادة الفرنسية الرسمية الدائمة، وB2 مطلوب للجامعات.",
      tcf: "قياس سريع للفرنسية، صالح سنتين، مناسب لملفات الهجرة.",
      goethe: "الشهادة الألمانية الأوسع انتشارًا، ودائمة الصلاحية.",
      testdaf: "المخصص للدراسة الجامعية في ألمانيا، ونتيجته دائمة.",
      dele: "الشهادة الإسبانية الرسمية الدائمة.",
      siele: "رقمي سريع للإسبانية، صالح 5 سنوات.",
      cils: "الشهادة الإيطالية الرسمية.",
      jlpt: "الاختبار الياباني الرسمي، دائم الصلاحية.",
      hsk: "البوابة الرسمية للصينية والمنح الدراسية.",
      topik: "الاختبار الكوري الرسمي للجامعة والعمل."
    };
    var score = {};
    function add(slug, n) { score[slug] = (score[slug] || 0) + n; }

    function run() {
      score = {};
      var g = ans.goal, d = ans.dest, t = ans.time;
      if (g === "health") { add("oet", 10); add("ielts", 5); }
      if (g === "study") {
        add("ielts", 4); add("toefl", 4); add("det", 2); add("pte", 2); add("cae", 1);
        if (d === "us") { add("toefl", 6); add("det", 4); }
        if (d === "uk") { add("ielts", 6); add("cae", 3); }
        if (d === "au" || d === "ca") { add("ielts", 5); add("pte", 5); }
        if (d === "eu") { add("ielts", 3); add("delf", 2); add("goethe", 2); add("dele", 2); add("cils", 1); }
      }
      if (g === "work") { add("toeic", 6); add("ielts", 4); add("cae", 4); add("goethe", 1); add("delf", 1); }
      if (g === "migrate") {
        add("ielts", 4); add("pte", 3);
        if (d === "uk") { add("ielts", 6); add("pte", 4); }
        if (d === "au") { add("pte", 6); add("ielts", 5); }
        if (d === "ca") { add("ielts", 6); add("pte", 4); add("tcf", 2); }
        if (d === "eu") { add("delf", 3); add("goethe", 3); add("dele", 3); }
      }
      if (g === "level") { add("det", 6); add("ielts", 3); add("pte", 2); }
      if (t === "fast") { add("det", 4); add("pte", 3); add("toefl", 2); add("ielts", 1); }
      if (t === "long") { add("ielts", 2); add("delf", 1); add("goethe", 1); add("jlpt", 1); add("hsk", 1); add("topik", 1); }

      var top = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })
        .filter(function (s) { return BY[s]; }).slice(0, 3);
      var res = document.getElementById("wizardResult");
      if (!top.length) { res.innerHTML = '<p class="muted">لم نتمكن من الترشيح. جرّب إجابة أخرى.</p>'; return; }
      res.innerHTML = '<h4>الترشيحات المناسبة</h4><p class="small-print">استرشادي — تحقق من قبول الجهة قبل الحجز.</p><div class="picks">' +
        top.map(function (s, i) {
          var e = BY[s];
          return '<div class="card" style="padding:16px"><b>' + (i + 1) + ". " + badge(e) + " " + e.name_ar + "</b> <span class=\"muted\" style=\"font-size:.8rem\">" + e.name_en + "</span><p style=\"margin:6px 0 8px\">" + reason[s] + "</p><a href=\"exams/" + s + ".html\">التفاصيل ←</a></div>";
        }).join("") + "</div>";
    }

    wiz.addEventListener("click", function (ev) {
      var b = ev.target.closest(".opt");
      if (!b) return;
      var q = b.closest(".q").getAttribute("data-q");
      ans[q] = b.getAttribute("data-v");
      b.parentNode.querySelectorAll(".opt").forEach(function (o) { o.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      if (ans.goal && ans.dest && ans.time) run();
    });
  }

  /* ---------- converter ---------- */
  var MAP = [
    { ielts: "9.0", toefl: 120, det: 160, pte: 90 },
    { ielts: "8.5", toefl: 116, det: 152, pte: 87 },
    { ielts: "8.0", toefl: 112, det: 147, pte: 84 },
    { ielts: "7.5", toefl: 105, det: 139, pte: 81 },
    { ielts: "7.0", toefl: 98, det: 130, pte: 77 },
    { ielts: "6.5", toefl: 86, det: 120, pte: 71 },
    { ielts: "6.0", toefl: 69, det: 110, pte: 63 },
    { ielts: "5.5", toefl: 53, det: 100, pte: 54 },
    { ielts: "5.0", toefl: 40, det: 90, pte: 46 },
    { ielts: "4.5", toefl: 33, det: 80, pte: 39 },
    { ielts: "4.0", toefl: 26, det: 70, pte: 33 }
  ];
  var sel = document.getElementById("convIelts");
  if (sel) {
    MAP.forEach(function (r) { var o = document.createElement("option"); o.value = r.ielts; o.textContent = r.ielts; sel.appendChild(o); });
    var t = document.getElementById("convToefl"), d = document.getElementById("convDet"), p = document.getElementById("convPte"), o = document.getElementById("convOut");
    function show(r, src) {
      var txt = "آيلتس " + r.ielts + " ≈ توفل " + r.toefl + " (من 120) ≈ دوولينجو " + r.det + " ≈ PTE " + r.pte;
      o.innerHTML = "<b>" + txt + "</b><br><span class=\"small-print\">تقدير استرشادي من جداول التقارب الرسمية. ليس بديلًا عن درجة الاختبار المطلوب لدى الجهة.</span>";
    }
    sel.addEventListener("change", function () { show(MAP.find(function (r) { return r.ielts === sel.value; }), "ielts"); });
    function nearest(field, val) {
      var best = MAP[0], diff = 1e9;
      MAP.forEach(function (r) { var dd = Math.abs(r[field] - val); if (dd < diff) { diff = dd; best = r; } });
      return best;
    }
    if (t) t.addEventListener("input", function () { if (t.value) show(nearest("toefl", +t.value)); });
    if (d) d.addEventListener("input", function () { if (d.value) show(nearest("det", +d.value)); });
    if (p) p.addEventListener("input", function () { if (p.value) show(nearest("pte", +p.value)); });
    show(MAP[4], "init");
  }

  /* ---------- TOC scrollspy ---------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var secs = tocLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          tocLinks.forEach(function (a) { a.classList.remove("active"); });
          var link = tocLinks.find(function (a) { return a.getAttribute("href") === "#" + en.target.id; });
          if (link) link.classList.add("active");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    secs.forEach(function (s) { io.observe(s); });
  }
})();
