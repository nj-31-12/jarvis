/* ==========================================================================
   AURA – Interaktion
   Module werden nur aktiv, wenn das passende Element auf der Seite existiert.
   ========================================================================== */
(function () {
  "use strict";
  const D = window.AURA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const DAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const DAY_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const euro = (n) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 });
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat / blockiert */ } },
  };

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    let el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 3200);
  }
  window.auraToast = toast;

  /* ---------- Öffnungszeiten / Status ---------- */
  function openState(now = new Date()) {
    const slots = D.hours[now.getDay()] || [];
    const mins = now.getHours() * 60 + now.getMinutes();
    for (const [a, b] of slots) {
      if (mins >= toMin(a) && mins < toMin(b)) return { open: true, until: b };
    }
    // nächste Öffnung suchen
    for (let i = 0; i < 8; i++) {
      const d = new Date(now); d.setDate(now.getDate() + i);
      for (const [a] of D.hours[d.getDay()] || []) {
        if (i > 0 || toMin(a) > mins) {
          return { open: false, next: (i === 0 ? "heute" : i === 1 ? "morgen" : DAY_LONG[d.getDay()]) + " " + a };
        }
      }
    }
    return { open: false };
  }

  const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  function renderStatus() {
    const s = openState();
    $$("[data-hero-live]").forEach((el) => {
      const v = occupancyAt(new Date());
      el.textContent = !s.open ? `Öffnet ${s.next || ""} Uhr` : v < 40 ? `Ruhig · ${v} % Auslastung` : v < 70 ? `Mittel · ${v} % Auslastung` : `Gut besucht · ${v} %`;
    });
    $$("[data-open-status]").forEach((el) => {
      el.innerHTML = s.open
        ? `<span class="dot"></span> Jetzt geöffnet · bis ${s.until} Uhr`
        : `<span class="dot dot--closed"></span> Geschlossen · öffnet ${s.next || ""} Uhr`;
    });
  }

  function renderHours() {
    const today = new Date().getDay();
    $$("[data-hours]").forEach((tbl) => {
      tbl.innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => {
        const v = (D.hours[d] || []).map(([a, b]) => `${a}–${b}`).join(", ") || "geschlossen";
        return `<tr class="${d === today ? "today" : ""}"><td>${DAY_LONG[d]}</td><td>${v}</td></tr>`;
      }).join("");
    });
  }

  /* ---------- Kontakt-Platzhalter ---------- */
  function fillContact() {
    const c = D.contact;
    const map = {
      address: `${c.street}, ${c.zip} ${c.city}`,
      street: c.street,
      city: `${c.zip} ${c.city}`,
      phone: c.phoneDisplay,
      email: c.email,
      year: new Date().getFullYear(),
      legal: D.brand.legal,
    };
    $$("[data-c]").forEach((el) => { const k = el.dataset.c; if (map[k] != null) el.textContent = map[k]; });
    $$("[data-href-phone]").forEach((el) => (el.href = "tel:" + c.phone.replace(/\s/g, "")));
    $$("[data-href-mail]").forEach((el) => (el.href = "mailto:" + c.email));
    $$("[data-href-maps]").forEach((el) => (el.href = c.mapsUrl));
    $$("[data-href-insta]").forEach((el) => (el.href = c.instagram));
  }

  /* ---------- Header / Menü ---------- */
  function initHeader() {
    const header = $(".header");
    const mobileCta = $(".mobile-cta");
    const onScroll = () => {
      const y = window.scrollY;
      header && header.classList.toggle("is-scrolled", y > 10);
      mobileCta && mobileCta.classList.toggle("is-visible", y > 500);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const burger = $(".burger");
    if (burger) {
      burger.addEventListener("click", () => {
        const open = document.body.classList.toggle("menu-open");
        burger.setAttribute("aria-expanded", open);
      });
      $$(".mobile-menu a").forEach((a) => a.addEventListener("click", () => {
        document.body.classList.remove("menu-open");
        burger.setAttribute("aria-expanded", "false");
      }));
    }
    // aktive Seite markieren
    const path = location.pathname.split("/").pop() || "index.html";
    $$(".nav a, .mobile-menu a").forEach((a) => { if (a.getAttribute("href") === path) a.setAttribute("aria-current", "page"); });
  }

  /* ---------- Reveal & Zähler ---------- */
  function initReveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-visible")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach((e) => io.observe(e));

    const counters = $$("[data-count]");
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target, end = +el.dataset.count, suffix = el.dataset.suffix || "";
        const t0 = performance.now(), dur = 1400;
        const tick = (t) => {
          const p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
          el.textContent = v.toLocaleString("de-DE") + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        co.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  }

  /* ---------- Live-Auslastung (Demo-Daten) ---------- */
  function occupancyAt(date) {
    const day = date.getDay();
    const s = openState(date);
    if (!s.open) return 0;
    const prof = day === 0 || day === 6 ? D.occupancyProfile.weekend : D.occupancyProfile.weekday;
    const h = date.getHours();
    const base = prof[h] != null ? prof[h] : 20;
    // leichtes, stabiles Rauschen pro 5-Minuten-Fenster
    const seed = Math.floor(date.getTime() / 300000);
    const noise = ((Math.sin(seed) * 10000) % 1) * 8;
    return Math.max(3, Math.min(98, Math.round(base + noise)));
  }

  function initLive() {
    const root = $("[data-live]");
    if (!root) return;
    const render = () => {
      const now = new Date();
      const v = occupancyAt(now);
      const s = openState(now);
      const cap = D.occupancyProfile.capacity;
      $("[data-live-value]", root).textContent = s.open ? v + " %" : "–";
      $("[data-live-people]", root).textContent = s.open ? `ca. ${Math.round((v / 100) * cap)} Personen im Studio` : "Studio aktuell geschlossen";
      $("[data-live-meter]", root).style.width = v + "%";
      const label = !s.open ? "Geschlossen" : v < 40 ? "Ruhig" : v < 70 ? "Mittel" : "Gut besucht";
      $("[data-live-label]", root).textContent = label;

      const prof = now.getDay() === 0 || now.getDay() === 6 ? D.occupancyProfile.weekend : D.occupancyProfile.weekday;
      const hours = Object.keys(prof).map(Number);
      const best = hours.filter((h) => h > now.getHours() && prof[h] < 45).map((h) => h + ":00");
      $("[data-live-tip]", root).textContent = best.length ? `Tipp: Heute ruhig ab ${best[0]} Uhr.` : "Tipp: Vormittags ist es meist am ruhigsten.";

      $("[data-live-bars]", root).innerHTML = hours.map((h) => {
        const val = prof[h];
        return `<div class="${h === now.getHours() ? "now" : ""}" title="${h}:00 Uhr – ${val} %"><i style="height:${val}%"></i><small>${h}</small></div>`;
      }).join("");
    };
    render();
    setInterval(render, 60000);
  }

  /* ---------- Angebote-Finder ---------- */
  function initFinder() {
    const root = $("[data-finder]");
    if (!root) return;
    const questions = [
      { q: "Was ist dein wichtigstes Ziel?", key: "goal", options: [["🌿", "Rücken & Gelenke entlasten", "back"], ["💪", "Kraft aufbauen & straffen", "strength"], ["🧘", "Stress abbauen", "calm"], ["⚖️", "Gewicht & Stoffwechsel", "weight"]] },
      { q: "Wie viel Zeit hast du pro Woche?", key: "time", options: [["⏱", "1–2 Stunden", "low"], ["🗓", "2–4 Stunden", "mid"], ["🔥", "Mehr als 4 Stunden", "high"]] },
      { q: "Wie trainierst du am liebsten?", key: "style", options: [["👥", "In der Gruppe", "group"], ["🎯", "Allein, mit Plan", "solo"], ["🤝", "Mit persönlicher Betreuung", "pt"]] },
    ];
    const answers = {};
    let i = 0;
    const bar = $(".finder__progress i", root);
    const body = $("[data-finder-body]", root);

    const recommend = () => {
      let plan = "balance", text = "";
      if (answers.style === "pt" || answers.time === "high") plan = "premium";
      else if (answers.style === "solo" && answers.time === "low") plan = "flex";
      const focus = {
        back: "Starte mit „Rücken & Gelenke“ und „Medical Yoga“ und ergänze zweimal pro Woche 35 Minuten Zirkel.",
        strength: "Zweimal Zirkel pro Woche plus „Body Workout“ oder Pilates. Nach 8 Wochen machen wir eine neue Körperanalyse.",
        calm: "„Body & Mind“, „Fascial Stretch“ und Sauna – dazu einmal Zirkel, damit die Kraft nicht zu kurz kommt.",
        weight: "Zirkel 2–3× pro Woche für den Stoffwechsel, dazu „Cardio Dance“ oder „Morning Mix“ und Ernährungs-Coaching.",
      }[answers.goal];
      const p = D.plans.find((x) => x.id === plan);
      text = `<span class="eyebrow">Unsere Empfehlung</span>
        <h3>Tarif ${esc(p.name)} <span class="muted" style="font-size:.6em">ab ${euro(p.price.m24)}/Monat</span></h3>
        <p class="lead">${focus}</p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px">
          <a class="btn btn--primary" href="probetraining.html?ziel=${answers.goal}">Kostenloses Probetraining</a>
          <a class="btn btn--ghost" href="preise.html?tarif=${plan}">Tarif ansehen</a>
          <button class="btn btn--ghost" type="button" data-finder-restart>Neu starten</button>
        </div>`;
      body.innerHTML = `<div class="finder__result">${text}</div>`;
      bar.style.width = "100%";
      $("[data-finder-restart]", body).addEventListener("click", () => { i = 0; render(); });
    };

    const render = () => {
      const q = questions[i];
      bar.style.width = (i / questions.length) * 100 + "%";
      body.innerHTML = `<p class="muted" style="font-size:.85rem;margin-bottom:8px">Frage ${i + 1} von ${questions.length}</p>
        <p class="finder__q">${q.q}</p>
        <div class="finder__options">${q.options.map(([ic, label, v]) => `<button type="button" data-v="${v}"><span aria-hidden="true">${ic}</span>${label}</button>`).join("")}</div>`;
      $$("button[data-v]", body).forEach((b) => b.addEventListener("click", () => {
        answers[q.key] = b.dataset.v;
        i++;
        i < questions.length ? render() : recommend();
      }));
    };
    render();
  }

  /* ---------- Tarife ---------- */
  function planCard(p, term) {
    const price = p.price[term];
    const t = D.terms[term];
    return `<article class="plan ${p.highlight ? "plan--highlight" : ""} reveal is-visible">
      ${p.highlight ? '<span class="plan__flag">Beliebteste Wahl</span>' : ""}
      <div class="plan__name">${esc(p.name)}</div>
      <div class="muted">${esc(p.tagline)}</div>
      <div class="plan__price"><strong>${price}</strong><span>€ / Monat</span></div>
      <div class="muted" style="font-size:.85rem">${t.label} · ${t.note} · zzgl. ${euro(D.starterFee)} Startpaket</div>
      <ul>
        ${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}
        ${p.excluded.map((f) => `<li class="plan__excluded">${esc(f)}</li>`).join("")}
      </ul>
      <a class="btn ${p.highlight ? "btn--gold" : "btn--primary"} btn--block" href="preise.html?tarif=${p.id}&laufzeit=${term}#rechner">Tarif wählen</a>
    </article>`;
  }

  function initPlans() {
    const root = $("[data-plans]");
    if (!root) return;
    const toggle = $("[data-term-toggle]");
    let term = "m12";
    const render = () => {
      root.innerHTML = D.plans.map((p) => planCard(p, term)).join("");
      $$("button", toggle).forEach((b) => b.setAttribute("aria-pressed", b.dataset.term === term));
    };
    toggle && toggle.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-term]");
      if (!b) return;
      term = b.dataset.term;
      render();
    });
    render();
  }

  /* ---------- Tarifrechner ---------- */
  function initCalculator() {
    const root = $("[data-calc]");
    if (!root) return;
    const params = new URLSearchParams(location.search);
    const state = {
      plan: D.plans.some((p) => p.id === params.get("tarif")) ? params.get("tarif") : "balance",
      term: D.terms[params.get("laufzeit")] ? params.get("laufzeit") : "m12",
      addons: new Set(),
    };

    $("[data-calc-plans]", root).innerHTML = D.plans.map((p) => `
      <div class="option"><input type="radio" name="plan" id="plan-${p.id}" value="${p.id}">
      <label for="plan-${p.id}"><strong>${esc(p.name)}</strong><small>${esc(p.tagline)}</small></label></div>`).join("");
    $("[data-calc-terms]", root).innerHTML = Object.entries(D.terms).map(([k, t]) => `
      <div class="option"><input type="radio" name="term" id="term-${k}" value="${k}">
      <label for="term-${k}"><strong>${t.label}</strong><small>${t.note}</small></label></div>`).join("");
    $("[data-calc-addons]", root).innerHTML = D.addons.map((a) => `
      <div class="option"><input type="checkbox" name="addon" id="addon-${a.id}" value="${a.id}">
      <label for="addon-${a.id}"><span><strong>${esc(a.name)}</strong><small>${esc(a.desc)}</small></span><span>+ ${euro(a.price)}</span></label></div>`).join("");

    const render = () => {
      const p = D.plans.find((x) => x.id === state.plan);
      $$('input[name="plan"]', root).forEach((i) => (i.checked = i.value === state.plan));
      $$('input[name="term"]', root).forEach((i) => (i.checked = i.value === state.term));
      $$('input[name="addon"]', root).forEach((i) => {
        const a = D.addons.find((x) => x.id === i.value);
        const included = (a.notIn || []).includes(state.plan);
        i.disabled = included;
        if (included) state.addons.delete(a.id);
        i.checked = state.addons.has(a.id);
        i.nextElementSibling.lastElementChild.textContent = included ? "inklusive" : "+ " + euro(a.price);
      });

      const base = p.price[state.term];
      const addons = D.addons.filter((a) => state.addons.has(a.id));
      const monthly = base + addons.reduce((s, a) => s + a.price, 0);
      const months = Math.max(12, D.terms[state.term].months);
      const flexDiff = (p.price.flex - base) * 12;
      const sum = $("[data-calc-summary]", root);
      sum.innerHTML = `
        <span class="eyebrow">Deine Auswahl</span>
        <div class="summary__row"><span>Tarif ${esc(p.name)} · ${D.terms[state.term].label}</span><span>${euro(base)}</span></div>
        ${addons.map((a) => `<div class="summary__row"><span>${esc(a.name)}</span><span>${euro(a.price)}</span></div>`).join("")}
        <div class="summary__row"><span>Startpaket (einmalig)</span><span>${euro(D.starterFee)}</span></div>
        <div class="summary__total"><span>Monatlich</span><strong>${euro(monthly)}</strong></div>
        <p class="muted" style="font-size:.85rem">Im ersten Jahr: ${euro(monthly * 12 + D.starterFee)} inkl. Startpaket${flexDiff > 0 ? ` · du sparst ${euro(flexDiff)} gegenüber Flex` : ""}.</p>
        <a class="btn btn--gold btn--block" style="margin-top:18px" href="probetraining.html?tarif=${p.id}">Erst kostenlos testen</a>
        <button type="button" class="btn btn--ghost-light btn--block" style="margin-top:10px" data-calc-signup>Online-Mitgliedschaft anfragen</button>
        <p class="muted" style="font-size:.75rem;margin-top:14px">Alle Preise inkl. MwSt. ${months > 12 ? `Mindestlaufzeit ${months} Monate.` : ""} Pausieren bei Krankheit jederzeit möglich.</p>`;
      $("[data-calc-signup]", sum).addEventListener("click", () => openModal("signup-modal", { plan: p, term: state.term, monthly, addons }));
    };

    root.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "plan") state.plan = t.value;
      if (t.name === "term") state.term = t.value;
      if (t.name === "addon") t.checked ? state.addons.add(t.value) : state.addons.delete(t.value);
      render();
    });
    render();
  }

  /* ---------- Modal ---------- */
  function openModal(id, ctx) {
    const m = document.getElementById(id);
    if (!m) return;
    if (ctx && ctx.plan) {
      const s = $("[data-modal-summary]", m);
      if (s) s.textContent = `${ctx.plan.name} · ${D.terms[ctx.term].label} · ${euro(ctx.monthly)}/Monat`;
      const h = $('input[name="auswahl"]', m);
      if (h) h.value = `${ctx.plan.id}|${ctx.term}|${ctx.addons.map((a) => a.id).join(",")}`;
    }
    m.classList.add("is-open");
    m.setAttribute("aria-hidden", "false");
    const f = $("input:not([type=hidden]), button", m);
    f && f.focus();
  }
  function initModals() {
    $$(".modal").forEach((m) => {
      const close = () => { m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true"); };
      m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-close]")) close(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    });
    $$("[data-open-modal]").forEach((b) => b.addEventListener("click", () => openModal(b.dataset.openModal)));
  }

  /* ---------- Kursplan ---------- */
  function initSchedule() {
    const root = $("[data-schedule]");
    if (!root) return;
    const limit = +root.dataset.limit || 0;
    const daysEl = $("[data-schedule-days]", root);
    const listEl = $("[data-schedule-list]", root);
    const filterEl = $("[data-schedule-filter]", root);
    const today = new Date();
    const booked = new Set(store.get("aura-bookings", []));
    let offset = 0;
    const qCat = new URLSearchParams(location.search).get("kategorie");
    let cat = D.categories[qCat] ? qCat : "all";

    if (filterEl) {
      filterEl.innerHTML = `<button type="button" data-cat="all" aria-pressed="${cat === "all"}">Alle</button>` +
        Object.entries(D.categories).map(([k, v]) => `<button type="button" data-cat="${k}" aria-pressed="${cat === k}">${v}</button>`).join("");
      filterEl.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        cat = b.dataset.cat;
        $$("button", filterEl).forEach((x) => x.setAttribute("aria-pressed", x === b));
        renderList();
      });
    }

    daysEl.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today); d.setDate(today.getDate() + i);
      return `<button type="button" role="tab" data-offset="${i}" aria-selected="${i === 0}"><small>${i === 0 ? "Heute" : DAY_SHORT[d.getDay()]}</small><strong>${d.getDate()}.${d.getMonth() + 1}.</strong></button>`;
    }).join("");
    daysEl.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      offset = +b.dataset.offset;
      $$("button", daysEl).forEach((x) => x.setAttribute("aria-selected", x === b));
      renderList();
    });

    // deterministische "belegte Plätze" je Termin
    const taken = (key, spots) => { let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0; return Math.min(spots, Math.round((h % 100) / 100 * spots * 1.05)); };

    function renderList() {
      const d = new Date(today); d.setDate(today.getDate() + offset);
      const dateKey = localDate(d);
      let items = D.schedule.filter((s) => s.day === d.getDay())
        .map((s) => ({ ...s, c: D.courses.find((c) => c.id === s.course) }))
        .filter((s) => cat === "all" || s.c.cat === cat)
        .sort((a, b) => toMin(a.time) - toMin(b.time));
      if (limit) items = items.slice(0, limit);

      if (!items.length) { listEl.innerHTML = `<div class="empty">An diesem Tag gibt es keine Kurse in dieser Kategorie.</div>`; return; }
      const nowMin = today.getHours() * 60 + today.getMinutes();
      listEl.innerHTML = items.map((s) => {
        const key = `${dateKey}-${s.time}-${s.course}`;
        const isBooked = booked.has(key);
        const used = taken(key, s.spots) + (isBooked ? 1 : 0);
        const free = Math.max(0, s.spots - used);
        const past = offset === 0 && toMin(s.time) < nowMin;
        const cls = free === 0 ? "full" : free <= 3 ? "low" : "";
        const end = toMin(s.time) + s.c.duration;
        const endStr = `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
        let btn;
        if (past) btn = `<button class="btn btn--ghost btn--sm" disabled>Vorbei</button>`;
        else if (isBooked) btn = `<button class="btn btn--ghost btn--sm" data-cancel="${key}">Stornieren</button>`;
        else if (free === 0) btn = `<button class="btn btn--ghost btn--sm" data-wait="${key}">Warteliste</button>`;
        else btn = `<button class="btn btn--primary btn--sm" data-book="${key}" data-name="${esc(s.c.name)}">Reservieren</button>`;
        return `<article class="slot ${past ? "is-past" : ""}">
          <div class="slot__time">${s.time}<small>bis ${endStr}</small></div>
          <div>
            <div class="slot__title">${esc(s.c.name)} ${isBooked ? '<span class="chip chip--gold">Reserviert</span>' : ""}</div>
            <div class="slot__meta"><span>${D.categories[s.c.cat]}</span><span>${s.c.level}</span><span>mit ${esc(s.coach)}</span><span>${esc(s.room)}</span></div>
          </div>
          <div class="slot__side">
            <div class="spots ${cls}">${free === 0 ? "Ausgebucht" : `${free} von ${s.spots} frei`}<i><b style="width:${(used / s.spots) * 100}%"></b></i></div>
            ${btn}
          </div>
        </article>`;
      }).join("");
    }

    listEl.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.book) {
        booked.add(b.dataset.book); store.set("aura-bookings", [...booked]);
        toast(`Platz in „${b.dataset.name}“ reserviert. Bestätigung kommt per E-Mail.`);
      } else if (b.dataset.cancel) {
        booked.delete(b.dataset.cancel); store.set("aura-bookings", [...booked]);
        toast("Reservierung storniert.");
      } else if (b.dataset.wait) {
        toast("Du stehst auf der Warteliste. Wir melden uns, sobald ein Platz frei wird.");
      }
      renderList();
    });
    renderList();
  }

  /* ---------- Kurs-Übersicht ---------- */
  function initCourseGrid() {
    const root = $("[data-course-grid]");
    if (!root) return;
    root.innerHTML = D.courses.map((c) => `
      <article class="card reveal is-visible" data-cat="${c.cat}">
        <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:18px"><span class="chip">${D.categories[c.cat]}</span><span class="muted" style="font-size:.85rem">${c.duration} Min.</span></div>
        <h3 style="margin-bottom:10px">${esc(c.name)}</h3>
        <p class="muted" style="margin:0 0 14px">${esc(c.desc)}</p>
        <span style="font-size:.85rem;font-weight:600">${c.level}</span>
      </article>`).join("");
  }

  /* ---------- Testimonials & FAQ ---------- */
  function initContentBlocks() {
    const t = $("[data-testimonials]");
    if (t) t.innerHTML = D.testimonials.map((x) => `
      <figure class="card quote reveal is-visible" style="margin:0">
        <div><div class="stars" aria-label="5 von 5 Sternen">★★★★★</div><blockquote>${esc(x.quote)}</blockquote></div>
        <figcaption><strong>${esc(x.name)}</strong><span class="muted" style="font-size:.85rem">${esc(x.meta)}</span></figcaption>
      </figure>`).join("");
    const f = $("[data-faq]");
    if (f) {
      f.innerHTML = D.faq.map((x) => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join("");
      // FAQ-Schema für Google
      const ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: D.faq.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) });
      document.head.appendChild(ld);
    }
  }

  /* ---------- Probetraining-Wizard ---------- */
  function initWizard() {
    const root = $("[data-wizard]");
    if (!root) return;
    const params = new URLSearchParams(location.search);
    const panels = $$(".wizard__panel", root);
    const stepsEl = $$(".wizard__steps li", root);
    const state = { offer: params.get("angebot") || "probetraining", date: null, time: null };
    let step = 0;

    // Schritt 1: Angebot
    $$('input[name="offer"]', root).forEach((i) => { i.checked = i.value === state.offer; });
    root.addEventListener("change", (e) => { if (e.target.name === "offer") { state.offer = e.target.value; state.time = null; renderTimes(); summary(); } });

    // Schritt 2: Datum & Uhrzeit
    const strip = $("[data-dates]", root);
    const timesEl = $("[data-times]", root);
    const today = new Date();
    const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(today); d.setDate(today.getDate() + i + 1); return d; }).slice(0, 7);
    strip.innerHTML = days.map((d, i) => {
      const closed = !(D.hours[d.getDay()] || []).length;
      return `<button type="button" data-i="${i}" aria-pressed="false" ${closed ? "disabled" : ""}><small>${DAY_SHORT[d.getDay()]}</small><strong>${d.getDate()}.${d.getMonth() + 1}.</strong></button>`;
    }).join("");
    strip.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      state.date = days[+b.dataset.i]; state.time = null;
      $$("button", strip).forEach((x) => x.setAttribute("aria-pressed", x === b));
      renderTimes(); summary();
    });
    function renderTimes() {
      if (!state.date) { timesEl.innerHTML = `<p class="muted">Bitte zuerst einen Tag wählen.</p>`; return; }
      const slots = [];
      const step = state.offer === "reformer" ? 60 : 30;
      for (const [a, b] of D.hours[state.date.getDay()] || []) {
        for (let m = toMin(a); m + 60 <= toMin(b); m += step) slots.push(m);
      }
      const seed = state.date.getDate();
      timesEl.innerHTML = `<div class="time-grid">${slots.map((m, i) => {
        const t = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
        const busy = (i * 7 + seed) % 5 === 0; // Demo: einige Slots belegt
        return `<button type="button" data-t="${t}" aria-pressed="${state.time === t}" ${busy ? "disabled" : ""}>${t}</button>`;
      }).join("")}</div>`;
    }
    timesEl.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-t]"); if (!b || b.disabled) return;
      state.time = b.dataset.t;
      $$("button", timesEl).forEach((x) => x.setAttribute("aria-pressed", x === b));
      summary();
    });
    renderTimes();

    // Zusammenfassung
    const offerNames = { probetraining: "Kostenloses Probetraining (60 Min.)", reformer: "Reformer-Probestunde (10 €)", beratung: "Gesundheitsberatung (30 Min.)" };
    function summary() {
      const s = $("[data-wizard-summary]");
      if (!s) return;
      s.innerHTML = `
        <div class="summary__row"><span>Angebot</span><span>${offerNames[state.offer]}</span></div>
        <div class="summary__row"><span>Termin</span><span>${state.date ? `${DAY_LONG[state.date.getDay()]}, ${state.date.toLocaleDateString("de-DE")}` : "–"}</span></div>
        <div class="summary__row"><span>Uhrzeit</span><span>${state.time ? state.time + " Uhr" : "–"}</span></div>
        <div class="summary__row"><span>Ort</span><span>${esc(D.contact.street)}, ${esc(D.contact.city)}</span></div>`;
    }
    summary();

    // Validierung
    function validate(i) {
      if (i === 1 && (!state.date || !state.time)) { toast("Bitte wähle Tag und Uhrzeit."); return false; }
      if (i === 2) {
        let ok = true;
        $$("[required]", panels[2]).forEach((inp) => {
          const field = inp.closest(".field") || inp.closest(".check");
          const valid = inp.type === "checkbox" ? inp.checked : inp.checkValidity() && inp.value.trim() !== "";
          field.classList.toggle("invalid", !valid);
          const err = field.querySelector(".error");
          if (err) err.textContent = valid ? "" : inp.type === "email" ? "Bitte eine gültige E-Mail angeben." : "Pflichtfeld";
          if (!valid) ok = false;
        });
        if (!ok) toast("Bitte die markierten Felder prüfen.");
        return ok;
      }
      return true;
    }

    function go(n) {
      step = n;
      panels.forEach((p, i) => p.classList.toggle("is-active", i === step));
      stepsEl.forEach((li, i) => { li.classList.toggle("is-active", i === step); li.classList.toggle("is-done", i < step); });
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-next]")) { if (validate(step)) go(step + 1); }
      if (e.target.closest("[data-prev]")) go(step - 1);
    });
    $("form", root).addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate(2)) return;
      const data = Object.fromEntries(new FormData(e.target));
      const booking = { ...data, offer: state.offer, date: localDate(state.date), time: state.time, created: new Date().toISOString() };
      // TODO Backend: hier an API / E-Mail-Service / CRM senden, z. B.
      // fetch("/api/probetraining", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(booking) })
      const all = store.get("aura-trials", []); all.push(booking); store.set("aura-trials", all);
      $("[data-success-text]", root).textContent = `${offerNames[state.offer]} am ${DAY_LONG[state.date.getDay()]}, ${state.date.toLocaleDateString("de-DE")} um ${state.time} Uhr. Wir haben dir eine Bestätigung an ${data.email} geschickt.`;
      go(3);
    });
    if (params.get("ziel")) { const n = $('textarea[name="nachricht"]', root); if (n) n.value = `Mein Ziel laut Angebots-Finder: ${params.get("ziel")}`; }
  }

  /* ---------- Formulare (Newsletter, Mitgliedschaft, Kontakt) ---------- */
  function initForms() {
    $$("form[data-simple-form]").forEach((f) => f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      // TODO Backend: Daten senden
      toast(f.dataset.simpleForm || "Danke! Wir melden uns.");
      f.reset();
      const m = f.closest(".modal"); if (m) m.classList.remove("is-open");
    }));
  }

  /* ---------- Cookie-Hinweis ---------- */
  function initCookie() {
    const c = $(".cookie");
    if (!c) return;
    if (!store.get("aura-consent", null)) c.classList.add("is-visible");
    $$("[data-consent]", c).forEach((b) => b.addEventListener("click", () => {
      store.set("aura-consent", { value: b.dataset.consent, at: Date.now() });
      c.classList.remove("is-visible");
    }));
  }

  /* ---------- Start ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    fillContact();
    renderStatus(); setInterval(renderStatus, 60000);
    renderHours();
    initHeader();
    initContentBlocks();
    initCourseGrid();
    initPlans();
    initCalculator();
    initSchedule();
    initFinder();
    initLive();
    initWizard();
    initModals();
    initForms();
    initCookie();
    initReveal();
  });
})();
