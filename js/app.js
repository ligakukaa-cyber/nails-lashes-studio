/* MIRÉ — логика сайта. Данные студии — в data.js. */
(() => {
  "use strict";

  const S = window.MIRE;
  const LIST = window.MIRE_SERVICES;
  const CATS = window.MIRE_CATS;
  const byId = Object.fromEntries(LIST.map((s) => [s.id, s]));
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];

  const rub = (n) => n.toLocaleString("ru-RU").replace(/ /g, " ") + " ₽";
  const dur = (m) => {
    const h = Math.floor(m / 60), r = m % 60;
    return [h ? `${h} ч` : "", r ? `${r} мин` : ""].filter(Boolean).join(" ");
  };
  const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fromIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };

  /* ---------- Расчеты (их же проверяют тесты) ---------- */

  const FIRST_DISCOUNT = 0.15;

  /** Цена и длительность визита из нескольких услуг. */
  function calc(ids, first = false) {
    const items = ids.map((id) => byId[id]).filter(Boolean);
    const price = items.reduce((a, s) => a + s.price, 0);
    const minutes = items.reduce((a, s) => a + s.dur, 0);
    const disc = first ? Math.round((price * FIRST_DISCOUNT) / 10) * 10 : 0;
    return { price, dur: minutes, disc, total: price - disc };
  }

  /** Детерминированный генератор: одна и та же дата — одна и та же занятость. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Занятые интервалы дня [начало, конец) в минутах — блоками записей. */
  function busy(day) {
    const r = rng([...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
    const open = S.open.from * 60, close = S.open.to * 60;
    const out = [];
    const n = 1 + Math.floor(r() * 3); // 1–3 записи в день
    for (let i = 0; i < n * 4 && out.length < n; i++) {
      const len = [60, 90, 120, 150, 180][Math.floor(r() * 5)];
      const start = open + Math.floor(r() * ((close - open - len) / S.step + 1)) * S.step;
      const end = start + len;
      if (out.every(([a, b]) => end <= a || start >= b)) out.push([start, end]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }

  /** Свободные начала визита длительностью minutes в день day ("YYYY-MM-DD"). */
  function slots(day, minutes, now = new Date()) {
    const d = fromIso(day);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((d - today) / 864e5);
    if (diff < 0 || diff >= S.daysAhead || S.dayOff.includes(d.getDay()) || minutes <= 0) return [];
    const open = S.open.from * 60, close = S.open.to * 60;
    const earliest = diff === 0 ? now.getHours() * 60 + now.getMinutes() + S.minLeadHours * 60 : 0;
    const taken = busy(day);
    const out = [];
    for (let t = open; t + minutes <= close; t += S.step) {
      if (t < earliest) continue;
      if (taken.some(([a, b]) => t < b && t + minutes > a)) continue;
      out.push(hhmm(t));
    }
    return out;
  }

  /** Телефон РФ: 11 цифр, начинается с 7 или 8. */
  function phoneOk(v) {
    const d = String(v).replace(/\D/g, "");
    return d.length === 11 && /^[78]9/.test(d);
  }

  function formatPhone(v) {
    let d = String(v).replace(/\D/g, "");
    if (!d) return "";
    if (d[0] === "8") d = "7" + d.slice(1);
    if (d[0] !== "7") d = "7" + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    let s = "+7";
    // разделители ставим только перед следующей группой — иначе стереть номер нельзя
    if (p[0]) s += ` (${p[0]}`;
    if (p[1]) s += `) ${p[1]}`;
    if (p[2]) s += `-${p[2]}`;
    if (p[3]) s += `-${p[3]}`;
    return s;
  }

  function message(b) {
    const c = calc(b.ids, b.first);
    const d = fromIso(b.day);
    const when = d.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    const lines = [
      `Здравствуйте! Хочу записаться в ${S.name}.`,
      "",
      ...b.ids.map((id) => `• ${byId[id].name} — ${rub(byId[id].price)}`),
      "",
      `Когда: ${when}, ${b.time}`,
      `Длительность: ~${dur(c.dur)}`,
      b.first ? `Первый визит, скидка: −${rub(c.disc)}` : "",
      `Итого: ${rub(c.total)}`,
      "",
      `Имя: ${b.name}`,
      `Телефон: ${b.phone}`,
      b.comment ? `Комментарий: ${b.comment}` : "",
    ];
    return lines.filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n").trim();
  }

  window.MIRE_CALC = calc;
  window.MIRE_SLOTS = slots;
  window.MIRE_BUSY = busy;
  window.MIRE_PHONE_OK = phoneOk;
  window.MIRE_FORMAT_PHONE = formatPhone;
  window.MIRE_MESSAGE = message;

  /* ---------- Шапка, меню, появление ---------- */

  const header = $(".header");
  const sticky = $("#stickyCta");
  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 30);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("#burger"), nav = $("#nav");
  const setMenu = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    nav.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
  addEventListener("resize", () => innerWidth > 1000 && nav.classList.contains("is-open") && setMenu(false));

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach((el) => io.observe(el));

    // липкая кнопка не нужна на первом экране и в самой записи
    const hideOn = new Set();
    const io2 = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? hideOn.add(e.target) : hideOn.delete(e.target)));
      sticky.classList.toggle("is-hidden", hideOn.size > 0);
    });
    [$(".hero"), $("#booking"), $(".footer")].forEach((el) => io2.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("is-in"));
  }

  $("#year").textContent = new Date().getFullYear();


  /* ---------- Прайс ---------- */

  const priceTabs = $("#priceTabs"), priceList = $("#priceList");
  let priceCat = "mani";

  function renderTabs(box, current, onPick) {
    box.innerHTML = Object.entries(CATS).map(([k, v]) =>
      `<button class="chip${k === current ? " is-on" : ""}" role="tab" aria-selected="${k === current}" data-cat="${k}">${v}</button>`).join("");
    $$("button", box).forEach((b) => b.addEventListener("click", () => onPick(b.dataset.cat)));
  }

  function renderPrices() {
    renderTabs(priceTabs, priceCat, (c) => { priceCat = c; renderPrices(); });
    priceList.innerHTML = LIST.filter((s) => s.cat === priceCat).map((s) => `
      <button class="prow" data-id="${s.id}" aria-label="Записаться: ${s.name}, ${rub(s.price)}">
        <span class="prow__name">${s.name}${s.hit ? '<span class="hit">хит</span>' : ""}<small>${s.note}</small></span>
        <span class="prow__dur">${dur(s.dur)}</span>
        <span class="prow__price">${rub(s.price)}</span>
      </button>`).join("");
    $$(".prow", priceList).forEach((b) => b.addEventListener("click", () => {
      book.ids = [b.dataset.id];
      book.time = null; // прежнее время могло не подходить под новую длительность
      book.cat = byId[b.dataset.id].cat;
      goStep(1);
      renderPick();
      $("#booking").scrollIntoView({ behavior: "smooth" });
    }));
  }

  $$("[data-tab]").forEach((a) => a.addEventListener("click", () => { priceCat = a.dataset.tab; renderPrices(); }));
  renderPrices();

  /* ---------- Галерея и лайтбокс ---------- */

  const gallery = $("#gallery");
  $$("#filters .chip").forEach((b) => b.addEventListener("click", () => {
    $$("#filters .chip").forEach((x) => x.classList.toggle("is-on", x === b));
    $$(".g", gallery).forEach((g) => {
      const show = b.dataset.f === "all" || g.dataset.cat === b.dataset.f;
      g.classList.toggle("is-hidden", !show);
      if (show) g.classList.add("is-in");
    });
  }));

  const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  let lbIndex = 0;
  const visible = () => $$(".g:not(.is-hidden)", gallery);
  const showLb = (i) => {
    const items = visible();
    lbIndex = (i + items.length) % items.length;
    const img = $("img", items[lbIndex]);
    lbImg.src = img.src; lbImg.alt = img.alt;
    lbCap.textContent = $("figcaption", items[lbIndex]).textContent;
  };
  gallery.addEventListener("click", (e) => {
    const g = e.target.closest(".g");
    if (!g) return;
    if (typeof lb.showModal !== "function") { open($("img", g).src, "_blank"); return; }
    showLb(visible().indexOf(g));
    lb.showModal();
  });
  $("#lbClose").addEventListener("click", () => lb.close());
  $("#lbPrev").addEventListener("click", () => showLb(lbIndex - 1));
  $("#lbNext").addEventListener("click", () => showLb(lbIndex + 1));
  lb.addEventListener("click", (e) => e.target === lb && lb.close());
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showLb(lbIndex - 1);
    if (e.key === "ArrowRight") showLb(lbIndex + 1);
  });

  /* ---------- Сертификат ---------- */

  const gift = { sum: 3000 };
  $("#certNo").textContent = "№ MR-" + String(Math.floor(1000 + Math.random() * 9000));
  const renderGift = () => {
    const to = $("#giftTo").value.trim(), wish = $("#giftWish").value.trim();
    $("#certSum").textContent = gift.sum === 7200 ? "Полный образ" : rub(gift.sum);
    $("#certTo").textContent = to ? `для ${to}` : "для самой красивой";
    $("#certWish").textContent = wish || "с любовью и заботой";
    const text = [
      `Здравствуйте! Хочу подарочный сертификат ${S.name}.`,
      `Номинал: ${gift.sum === 7200 ? "«Полный образ» (7 200 ₽)" : rub(gift.sum)}`,
      to ? `Кому: ${to}` : "",
      wish ? `Пожелание: ${wish}` : "",
    ].filter(Boolean).join("\n");
    $("#giftOrder").href = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;
  };
  $$(".gift__row .chip").forEach((b) => b.addEventListener("click", () => {
    $$(".gift__row .chip").forEach((x) => {
      x.classList.toggle("is-on", x === b);
      x.setAttribute("aria-checked", String(x === b));
    });
    gift.sum = Number(b.dataset.sum);
    renderGift();
  }));
  ["#giftTo", "#giftWish"].forEach((q) => $(q).addEventListener("input", renderGift));
  renderGift();

  /* ---------- Отзывы ---------- */

  const track = $("#reviews-track");
  const step = () => ($(".rev", track)?.getBoundingClientRect().width || 300) + 24;
  $("#revPrev").addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  $("#revNext").addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));

  /* ---------- Карта (грузим по клику — сайт открывается быстрее) ---------- */

  $(".map__load").addEventListener("click", () => {
    const map = $("#map");
    map.innerHTML = `<iframe src="${map.dataset.src}" title="Студия ${S.name} на карте" loading="lazy" allowfullscreen></iframe>`;
  });

  /* ---------- Запись ---------- */

  const book = { step: 1, cat: "mani", ids: [], day: null, time: null, first: false };
  const DOW = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

  function renderPick() {
    renderTabs($("#bookTabs"), book.cat, (c) => { book.cat = c; renderPick(); });
    $("#bookList").innerHTML = LIST.filter((s) => s.cat === book.cat).map((s) => `
      <button type="button" class="opt${book.ids.includes(s.id) ? " is-on" : ""}" data-id="${s.id}" aria-pressed="${book.ids.includes(s.id)}">
        <span class="opt__box"></span>
        <span class="opt__name">${s.name}<small>${dur(s.dur)} · ${s.note}</small></span>
        <span class="opt__price">${rub(s.price)}</span>
      </button>`).join("");
    $$(".opt", $("#bookList")).forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.id;
      book.ids = book.ids.includes(id) ? book.ids.filter((x) => x !== id) : [...book.ids, id];
      book.time = null; // длительность изменилась — время выбираем заново
      renderPick();
    }));
    renderSum();
  }

  function renderDays() {
    const box = $("#days");
    const now = new Date();
    const total = calc(book.ids).dur;
    const html = [];
    for (let i = 0; i < S.daysAhead; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const k = iso(d);
      const free = slots(k, total, now).length > 0;
      const label = i === 0 ? "сегодня" : i === 1 ? "завтра" : DOW[d.getDay()];
      html.push(`<button type="button" class="day${book.day === k ? " is-on" : ""}" data-day="${k}" ${free ? "" : "disabled"} aria-label="${d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}${free ? "" : ", нет мест"}">
        <small>${label}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("ru-RU", { month: "short" }).replace(".", "")}</small></button>`);
    }
    box.innerHTML = html.join("");
    if (!book.day || !slots(book.day, total, now).length) {
      const first = $(".day:not([disabled])", box);
      book.day = first ? first.dataset.day : null;
      first?.classList.add("is-on");
    }
    $$(".day", box).forEach((b) => b.addEventListener("click", () => {
      book.day = b.dataset.day; book.time = null;
      $$(".day", box).forEach((x) => x.classList.toggle("is-on", x === b));
      renderSlots();
    }));
    renderSlots();
  }

  function renderSlots() {
    const total = calc(book.ids).dur;
    const list = book.day ? slots(book.day, total) : [];
    $("#slotHint").textContent = `· визит ~${dur(total)}`;
    $("#slots").innerHTML = list.length
      ? list.map((t) => `<button type="button" class="slot${book.time === t ? " is-on" : ""}" data-t="${t}">${t}</button>`).join("")
      : `<p class="empty">В этот день нет окна под визит такой длины. Выберите другой день или напишите мне — постараюсь найти время.</p>`;
    $$(".slot").forEach((b) => b.addEventListener("click", () => {
      book.time = b.dataset.t;
      $$(".slot").forEach((x) => x.classList.toggle("is-on", x === b));
      renderSum();
    }));
    renderSum();
  }

  function renderSum() {
    const c = calc(book.ids, book.first);
    $("#sumList").innerHTML = book.ids.length
      ? book.ids.map((id) => `<li><span>${byId[id].name}</span><span>${rub(byId[id].price)}</span></li>`).join("")
      : '<li class="muted">Пока ничего не выбрано</li>';
    $("#sumDur").textContent = c.dur ? `~${dur(c.dur)}` : "—";
    const showWhen = book.step >= 2 && book.day && book.time;
    $("#sumWhenRow").hidden = !showWhen;
    if (showWhen) {
      $("#sumWhen").textContent = fromIso(book.day).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) + ", " + book.time;
    }
    $("#sumDiscRow").hidden = !c.disc;
    $("#sumDisc").textContent = "−" + rub(c.disc);
    $("#sumTotal").textContent = rub(c.total);

    const next = $("#bNext");
    next.textContent = book.step === 1 ? "Выбрать время" : book.step === 2 ? "Далее" : "Записаться";
    next.disabled = book.step === 1 ? !book.ids.length : book.step === 2 ? !book.time : false;
    $("#bBack").hidden = book.step === 1;
  }

  function goStep(n) {
    book.step = n;
    $$(".book__pane").forEach((p) => p.classList.toggle("is-on", Number(p.dataset.pane) === n));
    $$(".book__steps li").forEach((li) => {
      const s = Number(li.dataset.s);
      li.classList.toggle("is-on", s === n);
      li.classList.toggle("is-done", s < n);
      s === n ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current");
    });
    if (n === 2) renderDays();
    renderSum();
  }

  const phone = $("#bPhone");
  phone.addEventListener("input", (e) => {
    phone.classList.remove("is-bad");
    // при стирании не переформатируем — иначе разделители «возвращаются» и курсор прыгает
    if (e.inputType && e.inputType.startsWith("delete")) return;
    const pos = phone.selectionStart, atEnd = pos === phone.value.length;
    const digitsBefore = phone.value.slice(0, pos).replace(/\D/g, "").length;
    phone.value = formatPhone(phone.value);
    if (!atEnd) {
      let i = 0, seen = 0;
      while (i < phone.value.length && seen < digitsBefore) { if (/\d/.test(phone.value[i])) seen++; i++; }
      phone.setSelectionRange(i, i);
    }
  });
  phone.addEventListener("blur", () => { phone.value = formatPhone(phone.value); });
  $("#bFirst").addEventListener("change", (e) => { book.first = e.target.checked; renderSum(); });

  $("#bBack").addEventListener("click", () => goStep(book.step - 1));
  $("#bNext").addEventListener("click", () => {
    if (book.step < 3) {
      goStep(book.step + 1);
      if (innerWidth < 1000) $(".book__body").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    submit();
  });
  $("#bookForm").addEventListener("submit", (e) => { e.preventDefault(); submit(); });

  function submit() {
    $("#doneTg").textContent = "Отправить в Telegram";
    const name = $("#bName").value.trim();
    const err = $("#bErr");
    $("#bName").classList.toggle("is-bad", !name);
    phone.classList.toggle("is-bad", !phoneOk(phone.value));
    if (!name) return (err.textContent = "Как к вам обращаться?");
    if (!phoneOk(phone.value)) return (err.textContent = "Проверьте номер телефона — нужно 11 цифр.");
    if (!$("#bAgree").checked) return (err.textContent = "Нужно согласие на обработку данных.");
    err.textContent = "";

    const text = message({ ...book, name, phone: phone.value, comment: $("#bComment").value.trim() });
    $("#doneText").textContent = text;
    $("#doneWa").href = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;
    $("#doneTg").href = `https://t.me/${S.telegram}`;
    const dlg = $("#done");
    typeof dlg.showModal === "function" ? dlg.showModal() : alert(text);
  }

  // В Telegram нельзя передать текст в личку ссылкой — копируем заявку в буфер.
  $("#doneTg").addEventListener("click", () => {
    navigator.clipboard?.writeText($("#doneText").textContent).catch(() => {});
    $("#doneTg").textContent = "Текст скопирован — вставьте в чат";
  });
  $("#doneClose").addEventListener("click", () => $("#done").close());

  renderPick();
})();
