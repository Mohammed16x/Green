(function () {
  "use strict";

  const storageKey = "archive-aldawam-yaser-v1";
  const siteTitle = "رحله في حياة موظف الاتش ار";
  const digits = new Intl.NumberFormat("ar-SA-u-nu-arab", {useGrouping: false});
  const number = value => digits.format(value);
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const icon = name => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#${name}"/></svg>`;
  const chapterLabel = index => `الفصل ${story.ordinals[index - 1]}`;
  const art = index => `assets/chapter-${index}.webp`;
  const home = $("#cover-view");
  const reader = $("#reader-view");
  const dialog = $("#details");
  const menuButton = $(".menu-toggle");
  const mobileMenu = $("#mobile-menu");
  let filter = "all";
  let currentPage = "cover";
  let state = loadState();

  function loadState() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
    const isChapter = value => Number.isInteger(value) && value >= 1 && value <= story.chapters.length;
    const ids = (items, test) => Array.isArray(items) ? [...new Set(items.filter(test))] : [];
    const choices = {};
    for (const index of [3, 5]) {
      const id = saved.choices?.[index];
      if (story.chapters[index - 1].choices.some(choice => choice.id === id)) choices[index] = id;
    }
    return {
      last: isChapter(saved.last) ? saved.last : 1,
      visited: ids(saved.visited, isChapter),
      endings: ids(saved.endings, id => typeof id === "string" && Object.hasOwn(story.endings, id)),
      choices
    };
  }

  function remember() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  }

  function startLink() {
    if (!state.visited.length) return {label: "ابدأ الرحلة", link: "#read/1"};
    if (state.last === 6 && state.endings.length) return {label: "اقرأ من البداية", link: "#read/1"};
    return {label: "تابع القراءة", link: `#read/${state.last}`};
  }

  function renderCards() {
    $("#chapter-grid").innerHTML = story.chapters.map((item, i) => {
      const index = i + 1;
      const seen = state.visited.includes(index);
      return `<a class="chapter-card" href="#read/${index}" data-phase="${index <= 3 ? "before" : "work"}" data-seen="${seen}" aria-label="${chapterLabel(index)}، ${item.title}">
        <div class="card-art art-${index}">
          <img src="${art(index)}" width="762" height="334" alt="" loading="${index <= 3 ? "eager" : "lazy"}" decoding="async">
          <span class="chapter-label">${chapterLabel(index)}</span>
        </div>
        <div class="card-body"><div class="card-title"><h3>${item.title}</h3><span class="card-book" aria-label="${seen ? "فصل فتحته" : "فتح الفصل"}">${icon(seen ? "tick" : "book")}</span></div><p>${item.teaser}</p></div>
      </a>`;
    }).join("");
    applyFilter(filter, false);
    const action = startLink();
    const start = $("#start-reading");
    start.href = action.link;
    $("span", start).textContent = action.label;
  }

  function applyFilter(value, announce = true) {
    filter = value;
    let count = 0;
    for (const card of $$(".chapter-card")) {
      card.hidden = value !== "all" && value !== card.dataset.phase;
      if (!card.hidden) count++;
    }
    for (const button of $$("[data-filter]")) button.setAttribute("aria-pressed", String(value === button.dataset.filter));
    if (announce) $("#filter-count").textContent = `الفصول المعروضة ${number(count)}`;
  }

  function closeMenu() {
    mobileMenu.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "فتح القائمة");
    $("use", menuButton).setAttribute("href", "#menu");
  }

  menuButton.addEventListener("click", () => {
    if (!mobileMenu.hidden) return closeMenu();
    mobileMenu.hidden = false;
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "إغلاق القائمة");
    $("use", menuButton).setAttribute("href", "#close");
  });
  window.matchMedia("(min-width:761px)").addEventListener("change", event => { if (event.matches) closeMenu(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !mobileMenu.hidden) {
      closeMenu();
      menuButton.focus();
    }
  });

  function activeNav(page) {
    for (const link of $$("[data-nav]")) {
      if (link.dataset.nav === page) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }

  function tracker(index) {
    const steps = story.chapters.map((chapter, i) => `<a class="track-step" data-visited="${state.visited.includes(i + 1)}"
      href="#read/${i + 1}" ${index === i + 1 ? 'aria-current="step"' : ""}
      aria-label="${chapterLabel(i + 1)}، ${chapter.title}" title="${chapter.title}">${number(i + 1)}</a>`).join("");
    return `<div class="chapter-tracker"><div><span>فصول الملف</span><span>${number(index)} / ٦</span></div><nav aria-label="التنقّل بين الفصول">${steps}</nav></div>`;
  }

  function choicesMarkup(index, chapter) {
    if (!chapter.choices) return "";
    const chosen = chapter.choices.find(choice => choice.id === state.choices[index]);
    return `<fieldset class="decision"><legend>${icon("fork")}${chapter.decision}</legend>
      <div class="choice-list">${chapter.choices.map(choice =>
        `<button class="choice" type="button" aria-pressed="${chosen?.id === choice.id}" data-choice="${choice.id}" data-chapter="${index}"><span class="choice-dot" aria-hidden="true"></span><span>${choice.label}</span></button>`
      ).join("")}</div>
      <p class="choice-response" role="status" aria-live="polite" aria-atomic="true">${chosen?.response || ""}</p>
    </fieldset>`;
  }

  function pastDecision(index) {
    if (index !== 5 || !state.choices[3]) return "";
    const message = state.choices[3] === "seat"
      ? "مدّ ياسر يده لجوّاله. رقم «أبو مشعل راعي الفزعة» باقي محفوظ من يوم جرّب كرسي المرشّح."
      : "طالع ياسر الطاولات. كل شعارات المويه في الاتجاه الصح، مثل الصورة اللي جابت له الوظيفة. يا ليته صوّر الزاوية اللي فيها الكراسي بعد.";
    return `<p class="callback">${message}</p>`;
  }

  function nextActions(index, locked) {
    if (locked) return `<div class="reader-buttons"><a class="btn btn-primary" href="#read/5">${icon("fork")}اختر تصرّف ياسر</a><a class="text-link" href="#chapters">${icon("grid")}فهرس الفصول</a></div>`;
    if (index === 6) return `<div class="reader-buttons"><a class="btn btn-primary" href="#read/5">${icon("redo")}جرّب نهاية ثانية</a><a class="btn btn-outline" href="#cover">${icon("homeico")}العودة للغلاف</a></div>`;
    const chapter = story.chapters[index - 1];
    const needsChoice = chapter.choices && !state.choices[index];
    const previous = index > 1 ? `<a class="text-link" href="#read/${index - 1}">${icon("pages")}الفصل السابق</a>` : "";
    return `<div class="reader-buttons"><a class="btn btn-primary" id="next-chapter" href="#read/${index + 1}" ${needsChoice ? 'aria-disabled="true" aria-describedby="decision-hint"' : ""}>${icon("book")}${index === 5 ? "اكتشف النهاية" : "الفصل التالي"}</a>${previous}</div>
      ${chapter.choices ? '<span id="decision-hint" class="sr-only">اختر تصرّف ياسر عشان تكمل القصة.</span>' : ""}`;
  }

  function renderReader(index) {
    const chapter = story.chapters[index - 1];
    const ending = index === 6 ? story.endings[state.choices[5]] : null;
    const locked = index === 6 && !ending;
    if (!locked && !state.visited.includes(index)) state.visited.push(index);
    if (ending && !state.endings.includes(state.choices[5])) state.endings.push(state.choices[5]);
    state.last = locked ? 5 : index;
    remember();
    const title = ending?.title || chapter.title;
    const tag = ending?.tag || chapterLabel(index);
    const prose = (ending?.paragraphs || chapter.paragraphs).map(p => `<p>${p}</p>`).join("");
    const lockedMessage = locked ? `<p class="locked-ending">آخر ورقة في ملف ياسر يكتبها قرارك. مديره توّه وصل حفل الشركة، والقاعة ما فيها كراسي. افتح الفصل الخامس واختر وش يسوي.</p>` : "";
    const figure = layoutClass => `<figure class="reader-figure ${layoutClass}"><div class="scene-art art-${index}"><img src="${art(index)}" width="762" height="334" alt="${chapter.alt}"></div><figcaption>${chapter.caption}</figcaption></figure>`;
    reader.innerHTML = `<div class="wrap">
      <div class="reader-top"><a class="text-link" href="#cover">${icon("homeico")}العودة للغلاف</a><span class="reading-context">${icon("pages")}${chapterLabel(index)} من ٦</span></div>
      <div class="reader-layout"><article class="reader-main">
        <span class="reader-tag">${tag}</span><h1 id="reader-title" tabindex="-1">${title}</h1>
        ${figure("inline-scene")}<div class="reader-prose">${prose}</div>${lockedMessage}${pastDecision(index)}${choicesMarkup(index, chapter)}${nextActions(index, locked)}
      </article><aside class="reader-side" aria-label="من ملف ياسر">
        ${figure("side-scene")}
        <blockquote class="quote-note">${ending?.quote || chapter.quote}</blockquote>${tracker(index)}
      </aside></div></div>`;
    document.title = `${title} | ${siteTitle}`;
  }

  function choose(button) {
    const index = Number(button.dataset.chapter);
    const chapter = story.chapters[index - 1];
    const option = chapter?.choices?.find(choice => choice.id === button.dataset.choice);
    if (!option) return;
    state.choices[index] = option.id;
    remember();
    for (const choice of $$(".choice", reader)) choice.setAttribute("aria-pressed", String(choice.dataset.choice === option.id));
    $(".choice-response", reader).textContent = option.response;
    $("#next-chapter", reader)?.removeAttribute("aria-disabled");
    $("#next-chapter", reader)?.removeAttribute("aria-describedby");
  }

  function openDetails(which) {
    const action = startLink();
    if (which === "employee") {
      $("#dialog-content").innerHTML = `<span class="dialog-kicker">${icon("idcard")}أرشيف الدوام</span><h2 id="dialog-title">بطاقة الموظف</h2>
        <div class="id-panel"><div><strong>ياسر</strong><span>أخصائي منسّق حفلات (اتش ار)</span></div><img src="assets/cover.webp" alt="صورة ياسر الوظيفية"></div>
        <dl class="id-lines"><div><dt>المؤهل</dt><dd>بكالوريوس لغة إنجليزية</dd></div><div><dt>المعدّل</dt><dd>٢ من ٥</dd></div><div><dt>الدورة</dt><dd>موارد بشرية، ٣ شهور</dd></div><div><dt>الخبرة</dt><dd>تنسيق الطاولات والحفلات</dd></div><div><dt>فتحت من الملف</dt><dd>${number(state.visited.length)} من ٦ فصول</dd></div><div><dt>النهايات اللي اكتشفتها</dt><dd>${number(state.endings.length)} من ٣</dd></div></dl>
        <a class="btn btn-primary dialog-action" href="${action.link}">${icon("book")}${action.label}</a>`;
    } else {
      $("#dialog-content").innerHTML = `<span class="dialog-kicker">${icon("book")}أرشيف الدوام</span><h2 id="dialog-title">عن القصة</h2>
        <p>«رحله في حياة موظف الاتش ار» كوميديا مكتبية خيالية عن ياسر. تبدأ من المهد، وتوصل لحفل الشركة اللي نسي يطلب له كراسي.</p>
        <p>تقدر تقرأ الفصول بالترتيب أو تفتح أي فصل من الفهرس. في فصل الطاولات وفصل الحفل، أنت تختار تصرّفه. وإذا خلصت، تقدر ترجع للحفل وتجرّب نهاية ثانية.</p>
        <p>المواقف والشخصيات من الخيال. وللقراءة عن عمل الموارد البشرية في الواقع، فيه دليل مهني من معهد CIPD.</p><a class="external" href="https://www.cipd.org/en/the-people-profession/the-profession-map/" target="_blank" rel="noopener noreferrer">خريطة مهنة الموارد البشرية من CIPD</a>`;
    }
    if (!dialog.open) dialog.showModal();
    document.body.classList.add("has-dialog");
    $(".dialog-close", dialog).focus({preventScroll:true});
  }

  dialog.addEventListener("close", () => document.body.classList.remove("has-dialog"));
  $(".dialog-close", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  function route(focus = true) {
    const hash = location.hash.slice(1);
    const match = /^read\/([1-6])$/.exec(hash);
    closeMenu();
    if (dialog.open) dialog.close();
    if (match) {
      currentPage = "reader";
      home.hidden = true;
      reader.hidden = false;
      activeNav("");
      renderReader(Number(match[1]));
      window.scrollTo({top:0,behavior:"instant"});
      if (focus) $("#reader-title").focus({preventScroll:true});
      return;
    }
    currentPage = hash === "chapters" ? "chapters" : "cover";
    home.hidden = false;
    reader.hidden = true;
    renderCards();
    activeNav(currentPage);
    document.title = siteTitle;
    if (currentPage === "chapters") {
      requestAnimationFrame(() => {
        $("#chapters").scrollIntoView({block:"start",behavior:"instant"});
        if (focus) $("#chapters-title").focus({preventScroll:true});
      });
    } else {
      window.scrollTo({top:0,behavior:"instant"});
      if (focus) $("#main-focus").focus({preventScroll:true});
    }
  }

  document.addEventListener("click", event => {
    const control = event.target.closest("button,a");
    if (!control) return;
    if (control.dataset.modal) {
      closeMenu();
      openDetails(control.dataset.modal);
      return;
    }
    if (control.dataset.filter) { applyFilter(control.dataset.filter); return; }
    if (control.dataset.choice) { choose(control); return; }
    if (control.id === "next-chapter" && control.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      $(".choice", reader)?.focus();
      return;
    }
    const href = control.getAttribute("href") || "";
    if (!href.startsWith("#") || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (href === "#main-focus") {
      event.preventDefault();
      $("#main-focus").focus();
      return;
    }
    if (href === location.hash) {
      event.preventDefault();
      route();
    } else if (dialog.open) dialog.close();
  });

  window.addEventListener("hashchange", () => route());
  window.addEventListener("pageshow", event => { if (event.persisted) { state = loadState(); route(false); } });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  route(false);
})();
