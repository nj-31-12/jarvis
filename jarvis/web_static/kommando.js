/* JARVIS Kommandozentrale (Version 5.3)
   - Projekt-Galaxie, Quest-Log, Missionsplan, Logbuch – alles aus config/projekte.json (nur lesen)
   - Neues Sprachmodul: Vorlesen über die Systemstimmen des Browsers (offline), Spracheingabe nur auf Knopfdruck
   - Antworten kommen lokal vom JARVIS-Server (/kommando/frage), ohne KI und ohne Kosten
   Kein Framework, keine Einbindungen aus dem Internet. Läuft auch ohne Effekte. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var raw = document.getElementById("pnj-daten");
  var hq = document.getElementById("hq");
  if (!raw || !hq) return;
  var P = JSON.parse(raw.textContent);
  var D = P.daten, V = P.stimme;
  var COLORS = { pflicht: "#ffc66b", aufbau: "#9d7bff", aktiv: "#5fe3ff", idee: "#6ff2b0" };
  var LABELS = { pflicht: "Vorrang", aufbau: "Im Aufbau", aktiv: "Aktiv", idee: "Idee" };
  var byId = {};
  D.projekte.forEach(function (p) { byId[p.id] = p; });

  // ---------------------------------------------------------------- Hilfen
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem("jarvis." + key); localStorage.setItem("jarvis." + key, val); }
    catch (e) { return null; }
  }
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------- Effekte-Schalter
  var fxBtn = document.getElementById("fx");
  function setFx(on) {
    document.documentElement.classList.toggle("fx", on);
    fxBtn.setAttribute("aria-pressed", on ? "true" : "false");
    store("fx", on ? "1" : "0");
  }
  setFx(store("fx") !== "0");
  fxBtn.addEventListener("click", function () { setFx(!document.documentElement.classList.contains("fx")); });

  var clock = document.getElementById("clock");
  function tick() {
    var d = new Date();
    clock.textContent = d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) + " · " +
      d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  }
  tick(); setInterval(tick, 30000);

  // ---------------------------------------------------------------- Spieler & Kennzahlen
  var G = D.gesamt;
  var player = document.getElementById("player");
  var av = el("div", { "class": "avatar" }, (D.spieler && D.spieler.name || "N").charAt(0));
  var info = el("div");
  info.appendChild(el("div", { "class": "who" }, (D.spieler && D.spieler.name || "") + " · " + (D.spieler && D.spieler.rolle || "")));
  info.appendChild(el("div", { "class": "rank" }, "Level " + G.level + " · " + G.rang));
  var bar = el("div", { "class": "xpbar" }); var fill = el("i"); bar.appendChild(fill); info.appendChild(bar);
  info.appendChild(el("div", { "class": "xptext" }, G.xp + " / " + G.bis + " XP bis Level " + (G.level + 1)));
  player.appendChild(av); player.appendChild(info);
  setTimeout(function () { fill.style.width = Math.round(G.anteil * 100) + "%"; }, 120);

  var stats = document.getElementById("stats");
  [[G.aktiv, "Laufende Projekte"], [G.ideen, "Ideen in Reserve"],
   [G.meilensteine_erledigt + "/" + G.meilensteine_gesamt, "Meilensteine"], [G.quests_offen, "Offene Quests"],
   [(D.erfahrungen || []).length, "Logbuch-Einträge"]].forEach(function (s) {
    var c = el("div", { "class": "glass stat reveal" }); c.appendChild(el("b", null, String(s[0]))); c.appendChild(el("span", null, s[1]));
    stats.appendChild(c);
  });

  // ---------------------------------------------------------------- Projekt-Galaxie
  var map = document.getElementById("map");
  var CX = 400, CY = 280;
  var RINGS = { pflicht: 112, aufbau: 112, aktiv: 192, idee: 258 };
  var legend = document.getElementById("legend");
  Object.keys(LABELS).forEach(function (k) {
    var s = el("span"); var i = el("i"); i.style.background = COLORS[k]; s.appendChild(i); s.appendChild(document.createTextNode(LABELS[k]));
    legend.appendChild(s);
  });
  // Sterne (fester Zufall, damit die Karte immer gleich aussieht)
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var stars = svg("g", { opacity: "0.7" });
  for (var s = 0; s < 90; s++) stars.appendChild(svg("circle", { cx: (rnd() * 800).toFixed(1), cy: (rnd() * 560).toFixed(1), r: (rnd() * 1.2 + .2).toFixed(2), fill: "#cfe6ff", opacity: (rnd() * .6 + .2).toFixed(2) }));
  map.appendChild(stars);
  var defs = svg("defs");
  defs.innerHTML = '<radialGradient id="gcore" cx="35%" cy="30%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#5fe3ff"/><stop offset=".8" stop-color="#1a4bd6"/><stop offset="1" stop-color="#0a1a50" stop-opacity="0"/></radialGradient>' +
    Object.keys(COLORS).map(function (k) { return '<radialGradient id="g' + k + '" cx="35%" cy="30%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".4" stop-color="' + COLORS[k] + '"/><stop offset="1" stop-color="#050a18"/></radialGradient>'; }).join("");
  map.appendChild(defs);
  [112, 192, 258].forEach(function (r, i) {
    map.appendChild(svg("circle", { "class": "orbit spin" + (i % 2 ? " rev" : ""), cx: CX, cy: CY, r: r }));
  });
  var sweep = svg("path", { d: "M" + CX + " " + CY + " L" + (CX + 270) + " " + CY + " A270 270 0 0 0 " + (CX + 270 * Math.cos(-0.5)) + " " + (CY + 270 * Math.sin(-0.5)) + " Z", fill: "rgba(95,227,255,.05)", "class": "spin" });
  map.appendChild(sweep);

  // Positionen: Ringe von innen nach außen; äußere Planeten sitzen in den Lücken der inneren (keine Überlappung)
  var order = [112, 192, 258], prev = null;
  var pos = { pnj: { x: CX, y: CY } };
  order.forEach(function (r, gi) {
    var list = D.projekte.filter(function (p) { return p.id !== "pnj" && RINGS[p.art] === r; });
    var n = list.length; if (!n) return;
    list.forEach(function (p, i) {
      var a;
      if (prev && prev.n > n) {   // in die Lücken des vorigen Rings setzen, gleichmäßig verteilt
        var k = Math.round(i * prev.n / n);
        a = prev.off + (k + 0.5) * 2 * Math.PI / prev.n;
      } else {
        a = (gi === 0 ? Math.PI : -Math.PI / 2 + gi * 0.7) + i * 2 * Math.PI / n;
      }
      pos[p.id] = { x: CX + Math.cos(a) * r * 1.18, y: CY + Math.sin(a) * r * 0.9 };
    });
    prev = { n: n, off: prev && prev.n > n ? prev.off : -Math.PI / 2 + gi * 0.7 };
  });
  // Synergie-Linien
  var links = svg("g"); map.appendChild(links);
  var linkEls = [];
  D.projekte.forEach(function (p) {
    (p.synergien || []).forEach(function (o) {
      if (!pos[p.id] || !pos[o] || p.id > o && (byId[o].synergien || []).indexOf(p.id) >= 0) return;
      var a = pos[p.id], b = pos[o];
      var mx = (a.x + b.x) / 2 + (CY - (a.y + b.y) / 2) * 0.15, my = (a.y + b.y) / 2 + ((a.x + b.x) / 2 - CX) * 0.15;
      var l = svg("path", { "class": "link", d: "M" + a.x + " " + a.y + " Q" + mx + " " + my + " " + b.x + " " + b.y });
      l.dataset.a = p.id; l.dataset.b = o; links.appendChild(l); linkEls.push(l);
    });
  });
  // Planeten
  var planetEls = {};
  D.projekte.forEach(function (p) {
    var c = pos[p.id], core = p.id === "pnj";
    var R = core ? 46 : 13 + p.fortschritt * 0.2;
    var g = svg("g", { "class": "planet" + (core ? " core" : ""), tabindex: "0", role: "button", "aria-label": p.name + ", " + p.art_label + ", " + p.fortschritt + " Prozent" });
    g.style.color = COLORS[p.art];
    if (core) g.appendChild(svg("circle", { cx: c.x, cy: c.y, r: R + 18, fill: "rgba(95,227,255,.08)", "class": "pulse" }));
    g.appendChild(svg("circle", { "class": "body", cx: c.x, cy: c.y, r: R, fill: core ? "url(#gcore)" : "url(#g" + p.art + ")" }));
    var circ = 2 * Math.PI * (R + 7);
    g.appendChild(svg("circle", { "class": "track", cx: c.x, cy: c.y, r: R + 7 }));
    g.appendChild(svg("circle", { "class": "ring", cx: c.x, cy: c.y, r: R + 7, stroke: COLORS[p.art], "stroke-dasharray": (circ * p.fortschritt / 100).toFixed(1) + " " + circ.toFixed(1), transform: "rotate(-90 " + c.x + " " + c.y + ")" }));
    if (core) {
      g.appendChild(svg("text", { x: c.x, y: c.y + 8 }, D.firma.name));
    } else {
      g.appendChild(svg("text", { x: c.x, y: c.y + R + 24 }, p.name));
      g.appendChild(svg("text", { "class": "lv", x: c.x, y: c.y + R + 38 }, "LV " + p.lvl.level + " · " + p.fortschritt + "%"));
    }
    g.addEventListener("click", function () { select(p.id, true); });
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(p.id, true); } });
    map.appendChild(g); planetEls[p.id] = g;
  });

  // ---------------------------------------------------------------- Dossier
  var detail = document.getElementById("detail");
  function select(id, scroll) {
    var p = byId[id]; if (!p) return;
    Object.keys(planetEls).forEach(function (k) { planetEls[k].classList.toggle("sel", k === id); });
    linkEls.forEach(function (l) { l.classList.toggle("hot", l.dataset.a === id || l.dataset.b === id); });
    detail.innerHTML = "";
    var head = el("div", { "class": "card-head" }); head.appendChild(el("h2", null, "Projekt-Dossier"));
    var tag = el("span", { "class": "tag" }, p.art_label + " · " + p.bereich); tag.style.color = COLORS[p.art]; head.appendChild(tag);
    detail.appendChild(head);
    detail.appendChild(el("h3", null, p.name));
    detail.appendChild(el("p", { "class": "hint" }, p.kurz + " · Level " + p.lvl.level + " (" + p.lvl.rang + ") · " + p.xp + " XP"));
    var b = el("div", { "class": "bar" }); var bi = el("i"); bi.style.background = "linear-gradient(90deg," + COLORS[p.art] + ",#fff)"; b.appendChild(bi); detail.appendChild(b);
    detail.appendChild(el("p", { "class": "hint" }, "Fortschritt " + p.fortschritt + " % (deine Einschätzung)"));
    setTimeout(function () { bi.style.width = p.fortschritt + "%"; }, 30);
    detail.appendChild(el("p", null, p.beschreibung));
    function list(title, items, cls, fn) {
      if (!items || !items.length) return;
      detail.appendChild(el("h4", null, title));
      var ul = el("ul", cls ? { "class": cls } : null);
      items.forEach(function (it) { ul.appendChild(fn(it)); }); detail.appendChild(ul);
    }
    list("Nächste Schritte", p.schritte, "ms", function (s) { return el("li", s.erledigt ? { "class": "done" } : null, s.text); });
    list("Meilensteine", p.meilensteine, "ms", function (m) { return el("li", m.erledigt ? { "class": "done" } : null, m.datum + " · " + m.titel); });
    list("Fakten & Annahmen", p.fakten, null, function (f) { return el("li", null, f); });
    if (p.synergien && p.synergien.length) detail.appendChild(el("p", { "class": "hint" }, "Synergien: " + p.synergien.map(function (s) { return byId[s] ? byId[s].name : s; }).join(", ")));
    var row = el("div", { "class": "voice-btns" });
    var sp = el("button", { type: "button", "class": "ghost-btn" }, "Vorlesen");
    sp.addEventListener("click", function () { ask("Wie läuft " + p.name + "?"); });
    row.appendChild(sp); detail.appendChild(row);
    if (scroll && window.innerWidth < 980) detail.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  // ---------------------------------------------------------------- Quests, Realitätscheck, Logbuch
  var ql = document.getElementById("quests");
  document.getElementById("quest-count").textContent = G.quests_offen + " offen";
  D.quests.forEach(function (q, i) {
    var li = el("li", { tabindex: "0" });
    var d = el("span", { "class": "dot2" }); d.style.background = COLORS[q.art]; d.style.boxShadow = "0 0 10px " + COLORS[q.art];
    var t = el("div"); t.appendChild(el("span", null, q.text)); t.appendChild(el("small", null, (i === 0 ? "HAUPTQUEST · " : "") + q.name));
    li.appendChild(d); li.appendChild(t); li.appendChild(el("span", { "class": "xp" }, "+" + q.xp + " XP"));
    li.addEventListener("click", function () { select(q.projekt, true); });
    li.addEventListener("keydown", function (e) { if (e.key === "Enter") select(q.projekt, true); });
    ql.appendChild(li);
  });
  var wl = document.getElementById("warns");
  (D.warnungen.length ? D.warnungen : ["Keine Warnungen. Weiter so."]).forEach(function (w) { wl.appendChild(el("li", null, w)); });
  var al = document.getElementById("achievements");
  (D.erfahrungen || []).slice().reverse().forEach(function (e, i) {
    var li = el("li", { "class": "reveal" });
    li.appendChild(el("span", { "class": "badge" }, String((D.erfahrungen.length - i))));
    li.appendChild(el("b", null, e.titel));
    li.appendChild(el("p", null, e.text));
    li.appendChild(el("small", null, e.datum + " · " + (byId[e.projekt] ? byId[e.projekt].name : e.projekt) + " · +80 XP"));
    al.appendChild(li);
  });

  // ---------------------------------------------------------------- Missionsplan (Zeitleiste)
  (function timeline() {
    var plan = D.planung || []; if (!plan.length) return;
    function mi(s) { return (+s.slice(0, 4)) * 12 + ((s.length >= 7 ? +s.slice(5, 7) : 1) - 1); }
    var lo = Infinity, hi = -Infinity;
    plan.forEach(function (x) { lo = Math.min(lo, mi(x.start)); hi = Math.max(hi, mi(x.ende)); });
    var rows = []; plan.forEach(function (x) { if (rows.indexOf(x.projekt) < 0) rows.push(x.projekt); });
    var M = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
    var LW = 170, W = 1000, RH = 34, TOP = 30, n = hi - lo + 1, cw = (W - LW - 10) / n;
    var t = document.getElementById("timeline");
    t.setAttribute("viewBox", "0 0 " + W + " " + (TOP + rows.length * RH + 10));
    document.getElementById("plan-range").textContent = M[lo % 12] + " " + Math.floor(lo / 12) + " – " + M[hi % 12] + " " + Math.floor(hi / 12);
    for (var m = 0; m <= n; m++) {
      var x = LW + m * cw;
      t.appendChild(svg("line", { "class": "grid", x1: x, x2: x, y1: TOP - 8, y2: TOP + rows.length * RH }));
      if (m < n) t.appendChild(svg("text", { x: x + 6, y: TOP - 12 }, M[(lo + m) % 12] + " " + String(Math.floor((lo + m) / 12)).slice(2)));
    }
    rows.forEach(function (id, r) {
      var y = TOP + r * RH;
      t.appendChild(svg("text", { "class": "row", x: 0, y: y + 21 }, byId[id] ? byId[id].name : id));
      t.appendChild(svg("line", { "class": "grid", x1: 0, x2: W, y1: y + RH, y2: y + RH }));
    });
    plan.forEach(function (x) {
      var r = rows.indexOf(x.projekt), a = mi(x.start) - lo, b = mi(x.ende) - lo + 1;
      var art = byId[x.projekt] ? byId[x.projekt].art : "aktiv";
      var g = svg("g", { "class": "task" });
      var bx = LW + a * cw + 3, bw = (b - a) * cw - 6, by = TOP + r * RH + 6;
      g.appendChild(svg("rect", { x: bx, y: by, width: bw, height: RH - 12, rx: 8, fill: COLORS[art], opacity: art === "idee" ? ".55" : ".85" }));
      var label = x.titel, maxc = Math.floor(bw / 6.4); if (label.length > maxc) label = label.slice(0, Math.max(0, maxc - 1)) + "…";
      g.appendChild(svg("text", { x: bx + 8, y: by + 15 }, label));
      g.appendChild(svg("title", null, x.titel + " (" + x.start + " – " + x.ende + ")"));
      g.addEventListener("click", function () { select(x.projekt, true); });
      t.appendChild(g);
    });
    var now = new Date(), nm = now.getFullYear() * 12 + now.getMonth();
    if (nm >= lo && nm <= hi) {
      var nx = LW + (nm - lo + (now.getDate() - 1) / 31) * cw;
      t.appendChild(svg("line", { "class": "now", x1: nx, x2: nx, y1: TOP - 8, y2: TOP + rows.length * RH }));
      t.appendChild(svg("text", { x: nx + 4, y: TOP + rows.length * RH + 2, fill: "#ff7a90" }, "heute"));
    }
  })();

  // ---------------------------------------------------------------- Einblenden
  var reveals = document.querySelectorAll(".reveal");
  setTimeout(function () { Array.prototype.forEach.call(reveals, function (r, i) { setTimeout(function () { r.classList.add("in"); }, i * 60); }); }, 60);

  // ================================================================ SPRACHMODUL
  var stateEl = document.getElementById("voice-state");
  var logEl = document.getElementById("log");
  var micBtn = document.getElementById("mic");
  var pick = document.getElementById("voice-pick"), rateIn = document.getElementById("voice-rate"), pitchIn = document.getElementById("voice-pitch");
  var autoIn = document.getElementById("auto-speak");
  var synth = window.speechSynthesis || null;
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var mode = "idle", level = 0, target = 0;

  function setMode(m, label) { mode = m; stateEl.textContent = label || { idle: "bereit", listen: "höre zu", think: "denke", speak: "spricht" }[m]; }
  function say(who, text) {
    var p = el("p", who === "du" ? { "class": "du" } : null);
    p.appendChild(el("b", null, who === "du" ? "DU" : "JARVIS")); p.appendChild(document.createTextNode(text));
    logEl.appendChild(p); logEl.scrollTop = logEl.scrollHeight;
    while (logEl.children.length > 20) logEl.removeChild(logEl.firstChild);
  }

  // Einstellungen (pro Browser gemerkt)
  rateIn.value = store("rate") || V.rate; pitchIn.value = store("pitch") || V.pitch;
  autoIn.checked = store("auto") !== "0";
  rateIn.addEventListener("change", function () { store("rate", rateIn.value); speak("So klinge ich jetzt."); });
  pitchIn.addEventListener("change", function () { store("pitch", pitchIn.value); speak("So klinge ich jetzt."); });
  autoIn.addEventListener("change", function () { store("auto", autoIn.checked ? "1" : "0"); });

  var voices = [];
  function loadVoices() {
    if (!synth) return;
    var all = synth.getVoices();
    voices = all.filter(function (v) { return /^de/i.test(v.lang); });
    if (!voices.length) voices = all;
    pick.innerHTML = "";
    voices.forEach(function (v, i) { pick.appendChild(el("option", { value: String(i) }, v.name + " (" + v.lang + ")" + (v.localService ? "" : " · online"))); });
    var saved = store("voice"), idx = -1;
    voices.forEach(function (v, i) { if (v.name === saved) idx = i; });
    if (idx < 0) V.stimmen.some(function (name) {
      for (var i = 0; i < voices.length; i++) if (voices[i].name.indexOf(name) === 0) { idx = i; return true; }
      return false;
    });
    if (idx >= 0) pick.value = String(idx);
  }
  if (synth) {
    loadVoices();
    if (typeof synth.onvoiceschanged !== "undefined") synth.onvoiceschanged = loadVoices;
    pick.addEventListener("change", function () { var v = voices[+pick.value]; if (v) store("voice", v.name); speak("Guten Tag, Noah. Diese Stimme gehört jetzt mir."); });
  } else {
    pick.appendChild(el("option", null, "Vorlesen wird von diesem Browser nicht unterstützt"));
  }

  // Sätze einzeln sprechen – mit kurzer Pause dazwischen, wie ein Erzähler
  var queue = [], speakingTimer = null;
  function speak(text) {
    if (!synth) { say("jarvis", "Dieser Browser kann nicht vorlesen. Probier Safari oder Chrome."); return; }
    if (!text) return;
    synth.cancel(); queue = []; clearTimeout(speakingTimer);
    queue = String(text).slice(0, V.max_zeichen).replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || [text];
    next();
  }
  function next() {
    var part = queue.shift();
    if (!part) { setMode("idle"); return; }
    var u = new SpeechSynthesisUtterance(part.trim());
    var v = voices[+pick.value]; if (v) u.voice = v;
    u.lang = (v && v.lang) || V.lang; u.rate = +rateIn.value || V.rate; u.pitch = +pitchIn.value || V.pitch;
    u.onstart = function () { setMode("speak"); target = .7; };
    u.onboundary = function () { target = .55 + Math.random() * .45; };
    u.onend = function () { target = .15; speakingTimer = setTimeout(next, V.satzpause_ms); };
    u.onerror = function () { setMode("idle"); };
    synth.speak(u);
  }
  function hush() { if (synth) synth.cancel(); queue = []; clearTimeout(speakingTimer); stopListening(); setMode("idle"); }
  document.getElementById("hush").addEventListener("click", hush);
  document.getElementById("speak").addEventListener("click", function () { say("jarvis", P.begruessung); speak(P.begruessung); });

  // Frage an den JARVIS-Server (lokal, nur diese Seite)
  var csrf = hq.getAttribute("data-csrf");
  function ask(text) {
    text = String(text || "").trim().slice(0, 300); if (!text) return;
    say("du", text); setMode("think");
    var body = "csrf=" + encodeURIComponent(csrf) + "&frage=" + encodeURIComponent(text);
    fetch("/kommando/frage", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body })
      .then(function (r) { if (r.status === 401) throw new Error("Sitzung abgelaufen – bitte neu anmelden."); if (!r.ok) throw new Error("Fehler " + r.status); return r.json(); })
      .then(function (a) {
        say("jarvis", a.text);
        if (a.projekt) select(a.projekt, false);
        if (autoIn.checked) speak(a.sprechen || a.text); else setMode("idle");
      })
      .catch(function (e) { say("jarvis", e.message); setMode("idle"); });
  }
  var form = document.getElementById("ask"), input = document.getElementById("frage");
  form.addEventListener("submit", function (e) { e.preventDefault(); var t = input.value; input.value = ""; ask(t); });

  // Spracheingabe: nur auf Knopfdruck, endet nach einem Satz
  var rec = null, micStream = null, analyser = null, buf = null;
  var NO_MIC = "Dieser Browser kann keine Spracheingabe (Firefox kann das grundsätzlich nicht). Öffne die Seite in Safari " +
    "oder Chrome, um zu sprechen – oder tippe deine Frage unten ein. Vorlesen funktioniert trotzdem: Drück auf „Lagebericht“.";
  if (!Rec) { micBtn.title = NO_MIC; micBtn.classList.add("off"); }
  function stopListening() {
    if (rec) { try { rec.abort(); } catch (e) { /* schon beendet */ } rec = null; }
    if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; analyser = null; }
    micBtn.classList.remove("live"); micBtn.textContent = "Sprechen";
  }
  function listen() {
    if (!Rec) { say("jarvis", NO_MIC); speak("Spracheingabe geht in diesem Browser nicht. Bitte tippe deine Frage, oder nutze Safari."); input.focus(); return; }
    if (rec) { stopListening(); setMode("idle"); return; }
    if (synth) synth.cancel();
    rec = new Rec(); rec.lang = V.lang; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    var finalText = "";
    rec.onstart = function () { setMode("listen"); micBtn.classList.add("live"); micBtn.textContent = "Zuhören …"; };
    rec.onresult = function (e) {
      var interim = "";
      for (var i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
      }
      input.value = finalText || interim;
    };
    rec.onerror = function (e) {
      var msg = { "not-allowed": "Mikrofon ist blockiert. Erlaube es für diese Seite in den Browser-Einstellungen.",
        "no-speech": "Ich habe nichts gehört.", "network": "Spracherkennung braucht in diesem Browser Internet." }[e.error];
      if (msg) say("jarvis", msg);
    };
    rec.onend = function () { stopListening(); input.value = ""; if (finalText.trim()) ask(finalText); else setMode("idle"); };
    try { rec.start(); } catch (e) { stopListening(); return; }
    // Pegel fürs Orb (optional, nur zur Anzeige; nichts wird gespeichert oder gesendet)
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext)) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        if (!rec) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        micStream = s;
        var Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx();
        analyser = ctx.createAnalyser(); analyser.fftSize = 256; buf = new Uint8Array(analyser.frequencyBinCount);
        ctx.createMediaStreamSource(s).connect(analyser);
      }).catch(function () { /* nur Anzeige */ });
    }
  }
  micBtn.addEventListener("click", listen);
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "j" || e.key === "J") { e.preventDefault(); listen(); }
    if (e.key === "Escape") hush();
  });

  // Orb: lebendiger Kern, reagiert auf Zuhören, Denken und Sprechen
  var cv = document.getElementById("orb"), cx2 = cv.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = 220 * dpr; cv.height = 220 * dpr; cx2.scale(dpr, dpr);
  var t0 = performance.now();
  var PAL = { idle: [95, 227, 255], listen: [255, 122, 144], think: [157, 123, 255], speak: [111, 242, 176] };
  var col = PAL.idle.slice();
  function frame(now) {
    var t = (now - t0) / 1000, fx = document.documentElement.classList.contains("fx") && !reduced;
    if (analyser) { analyser.getByteFrequencyData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i]; target = Math.min(1, sum / buf.length / 70); }
    else if (mode === "think") target = .35 + .25 * Math.sin(t * 6);
    else if (mode === "idle") target = .12;
    level += (target - level) * .12;
    var want = PAL[mode] || PAL.idle; for (var c = 0; c < 3; c++) col[c] += (want[c] - col[c]) * .08;
    var rgb = col.map(Math.round).join(",");
    cx2.clearRect(0, 0, 220, 220);
    var R = 58 + level * 18;
    var g = cx2.createRadialGradient(110, 110, 4, 110, 110, R + 46);
    g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.25, "rgba(" + rgb + ",.85)"); g.addColorStop(.6, "rgba(" + rgb + ",.18)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    cx2.fillStyle = g; cx2.beginPath(); cx2.arc(110, 110, R + 46, 0, Math.PI * 2); cx2.fill();
    // Wellenring
    cx2.lineWidth = 2; cx2.strokeStyle = "rgba(" + rgb + ",.9)"; cx2.beginPath();
    for (var k = 0; k <= 120; k++) {
      var a = k / 120 * Math.PI * 2, w = fx ? Math.sin(a * 6 + t * 3) * level * 9 + Math.sin(a * 11 - t * 4) * level * 5 : 0;
      var r = R + 10 + w, x = 110 + Math.cos(a) * r, y = 110 + Math.sin(a) * r;
      if (k) cx2.lineTo(x, y); else cx2.moveTo(x, y);
    }
    cx2.closePath(); cx2.stroke();
    // HUD-Bögen
    cx2.lineWidth = 1.5;
    for (var j = 0; j < 3; j++) {
      cx2.strokeStyle = "rgba(" + rgb + "," + (.5 - j * .13) + ")"; cx2.beginPath();
      var st = (fx ? t * (j % 2 ? -.6 : .4) : 0) + j * 2;
      cx2.arc(110, 110, 92 + j * 6, st, st + Math.PI * (0.5 + j * 0.3)); cx2.stroke();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Start: Begrüßung anzeigen (Vorlesen erst nach einem Klick – Browser erlauben keinen Ton ohne Aktion)
  say("jarvis", P.begruessung);
  select("pnj", false);
  if (!synth) say("jarvis", "Hinweis: Dieser Browser kann nicht vorlesen. Antworten erscheinen hier als Text.");
})();
