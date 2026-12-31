(() => {
  "use strict";

  const config = window.ORIGIN_CONFIG || {};
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /* ---------- Language ---------- */

  const STORAGE_KEY = "origin-language";
  const DRAFT_KEY = "origin-application-draft";
  const dictionaries = window.ORIGIN_I18N || {};
  const LANGUAGES = ["ru", "en", "uz"].filter((code) => dictionaries[code]);
  const isLanguage = (code) => LANGUAGES.includes(code);

  function readLanguage() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return isLanguage(saved) ? saved : null;
    } catch (_) {
      return null;
    }
  }

  function saveLanguage(code) {
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch (_) {
      /* Storage is unavailable. The choice holds for this visit only. */
    }
  }

  function readDraft() {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return null;
      if (!data.answers || typeof data.answers !== "object" || Array.isArray(data.answers)) return null;
      if (data.language != null && !isLanguage(data.language)) return null;
      const answers = {};
      Object.keys(data.answers).forEach((key) => {
        if (typeof data.answers[key] === "string") answers[key] = data.answers[key];
      });
      return {
        answers,
        language: isLanguage(data.language) ? data.language : null,
      };
    } catch (_) {
      return null;
    }
  }

  const pendingDraft = readDraft();
  const savedLanguage = readLanguage() || (pendingDraft && pendingDraft.language) || null;
  let language = savedLanguage || "en";
  let choosing = !savedLanguage && LANGUAGES.length > 0;
  const t = (key, arg) => {
    const entry = (dictionaries[language] || {})[key];
    return typeof entry === "function" ? entry(arg) : entry || "";
  };

  const description = document.querySelector('meta[name="description"]');
  const translated = document.querySelectorAll("[data-i18n]");
  const labelled = document.querySelectorAll("[data-i18n-label]");
  const switches = Array.from(document.querySelectorAll(".switch"));

  function applyLanguage(code) {
    if (!isLanguage(code)) return;
    language = code;
    root.lang = code;
    document.title = t("title");
    if (description) description.setAttribute("content", t("description"));
    translated.forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    labelled.forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nLabel)));
    switches.forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.lang === code)));
  }

  /* ---------- Wordmark ---------- */

  const wordmark = document.getElementById("wordmark");
  const opening = document.getElementById("opening");
  const band = document.getElementById("masthead-band");
  const tagline = document.getElementById("tagline");
  const track = document.getElementById("tagline-track");
  const page = document.querySelector(".page");
  const backdrop = document.getElementById("backdrop");
  // Share of the first screen scrolled before the wordmark is fully docked.
  const DOCK_DISTANCE = 0.75;
  // Opacity of the black layer over the background, at the top and over content.
  const DIM_OPENING = 0.45;
  const DIM_CONTENT = 0.7;
  const chooser = document.getElementById("chooser");
  const switcher = document.getElementById("switcher");
  let geometry = null;
  // How far the wordmark sits above centre to make room for the language choice.
  let lift = 0;

  function measureLift(rect) {
    const gap = track.offsetTop - rect.bottom + 8;
    const height = chooser.offsetHeight;
    const below = window.innerHeight - rect.bottom;
    const needed = gap + height + 32;
    // Balance the group a little, and always keep the last option on screen.
    const balance = (gap + height) * 0.3;
    return Math.max(0, Math.min(rect.top - 16, Math.max(balance, needed - below)));
  }

  function measure() {
    wordmark.style.transform = "none";
    const rect = wordmark.getBoundingClientRect();
    const fontSize = parseFloat(getComputedStyle(wordmark).fontSize);
    const rootStyles = getComputedStyle(root);
    const dockSize = parseFloat(rootStyles.getPropertyValue("--dock-size"));
    const dockTop = parseFloat(rootStyles.getPropertyValue("--dock-top"));
    const fade = parseFloat(rootStyles.getPropertyValue("--fade"));

    geometry = {
      dx: opening.getBoundingClientRect().left - rect.left,
      dy: dockTop - rect.top,
      width: rect.width,
      height: rect.height,
      scale: dockSize / fontSize,
      distance: opening.offsetHeight * DOCK_DISTANCE,
      // Content is fully hidden behind the wordmark and fades in below it.
      cut: band.offsetHeight - fade / 2,
      // Switch the mask on well before the content reaches that line.
      overAt: opening.offsetHeight - band.offsetHeight - 200,
      // Without motion, switch before the content reaches the tagline.
      stillAt: Math.max(1, opening.offsetHeight - (track.offsetTop + track.offsetHeight) - 24),
    };
    if (choosing) {
      lift = measureLift(rect);
      chooser.style.top = `${track.offsetTop + 8 - lift}px`;
    }
    render();
  }

  function render() {
    if (!geometry) return;
    const { dx, dy, width, height, scale, distance, cut, overAt, stillAt } = geometry;
    const raw = clamp(window.scrollY / distance, 0, 1);
    const still = reduceMotion.matches;
    const t = still ? (window.scrollY < stillAt ? 0 : 1) : easeInOut(raw);

    const under = window.scrollY > overAt;
    page.classList.toggle("is-under", under);
    if (under) {
      const maskAt = `0 ${window.scrollY + cut}px`;
      page.style.webkitMaskPosition = maskAt;
      page.style.maskPosition = maskAt;
    }
    const dim = lerp(DIM_OPENING, DIM_CONTENT, t).toFixed(3);
    if (backdrop.style.getPropertyValue("--dim") !== dim) backdrop.style.setProperty("--dim", dim);
    const x = dx * t;
    const y = dy * t - lift * (1 - t);
    const s = lerp(1, scale, t);
    wordmark.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;

    // The tagline stays just below the wordmark and clears early in the scroll.
    if (still) {
      track.style.transform = "none";
      track.style.opacity = t ? "0" : "1";
    } else {
      const tx = x - (width * (1 - s)) / 2;
      const ty = y - height * (1 - s);
      track.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      track.style.opacity = String(1 - clamp((raw - 0.15) / 0.25, 0, 1));
    }
  }

  let revealTimer = 0;
  let opened = false;

  function reveal(scrolled) {
    clearTimeout(revealTimer);
    [tagline, switcher].forEach((el) => {
      el.classList.add("is-visible");
      if (scrolled) el.classList.add("is-scrolled");
    });
  }

  function open(delay = 1200) {
    opened = true;
    if (window.scrollY > 0) reveal(true);
    else revealTimer = setTimeout(() => reveal(false), delay);
  }

  window.addEventListener(
    "scroll",
    () => {
      if (opened && window.scrollY > 0 && !tagline.classList.contains("is-visible")) reveal(true);
      render();
    },
    { passive: true }
  );
  window.addEventListener("resize", measure);
  window.addEventListener("pageshow", measure);
  reduceMotion.addEventListener("change", render);
  if (document.fonts) {
    document.fonts.ready.then(measure);
    document.fonts.addEventListener("loadingdone", measure);
  }
  if (choosing) {
    root.classList.add("is-choosing");
    window.scrollTo(0, 0);
  } else {
    root.classList.remove("is-choosing");
    chooser.remove();
    if (LANGUAGES.length) applyLanguage(language);
    else switcher.remove();
    open();
  }
  measure();

  /* ---------- Smooth, deliberate wheel scrolling ---------- */

  const SPEED = 0.85; // share of each wheel movement that is applied
  const EASE = 0.085; // share of the remaining distance covered per 60 Hz frame
  let target = window.scrollY;
  let current = target;
  let frame = 0;
  let lastTime = 0;

  const maxScroll = () => root.scrollHeight - window.innerHeight;

  function stopScroll() {
    cancelAnimationFrame(frame);
    frame = 0;
    target = current = window.scrollY;
  }

  function jumpTo(y) {
    stopScroll();
    window.scrollTo({ top: clamp(y, 0, maxScroll()), behavior: "instant" });
    target = current = window.scrollY;
  }

  function step(now) {
    const dt = lastTime ? Math.min(now - lastTime, 64) : 16.7;
    lastTime = now;
    target = clamp(target, 0, maxScroll());
    current += (target - current) * (1 - Math.pow(1 - EASE, dt / 16.7));
    if (Math.abs(target - current) < 0.5) current = target;
    window.scrollTo({ top: current, behavior: "instant" });
    render();
    frame = current === target ? 0 : requestAnimationFrame(step);
  }

  window.addEventListener(
    "wheel",
    (event) => {
      if (choosing || reduceMotion.matches || event.ctrlKey || event.defaultPrevented) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (window.visualViewport && window.visualViewport.scale > 1.01) return;

      event.preventDefault();
      const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
      if (!frame) {
        target = current = window.scrollY;
        lastTime = 0;
        frame = requestAnimationFrame(step);
      }
      target = clamp(target + event.deltaY * unit * SPEED, 0, maxScroll());
    },
    { passive: false }
  );

  // Any other way of moving through the page takes over immediately.
  ["keydown", "pointerdown", "touchstart", "focusin"].forEach((type) =>
    window.addEventListener(type, stopScroll, { passive: true })
  );

  /* ---------- Application form ---------- */

  const container = document.getElementById("application");
  const form = document.getElementById("application-form");
  const submit = document.getElementById("submit");
  const status = document.getElementById("form-status");
  const confirmation = document.getElementById("confirmation");
  const fields = Array.from(form.querySelectorAll("input, textarea"));
  const textareas = fields.filter((f) => f.tagName === "TEXTAREA");
  const saveDraftButton = document.getElementById("save-draft");
  const draftSaved = document.getElementById("draft-saved");
  const TIMEOUT_MS = 15000;
  const DRAFT_DELAY_MS = 500;
  let sending = false;
  let submitted = false;
  let draftRestored = false;
  let draftSavedVisible = false;
  let draftTimer = 0;
  // Messages are kept as translation keys, so they follow a change of language.
  const errors = new Map();
  let statusKey = "";
  let statusCount = 0;

  function validate(field) {
    const value = field.value.trim();
    if (!field.required) return "";
    if (field.name === "age") {
      if (!value) return "required";
      const age = Number(value);
      if (!/^\d{1,3}$/.test(value) || age < 10 || age > 99) return "invalidAge";
      return "";
    }
    if (!value) return field.name === "name" ? "required" : "answerRequired";
    return "";
  }

  function setError(field, key) {
    const error = document.getElementById(`${field.id}-error`);
    if (!error) return;
    error.textContent = key ? t(key) : "";
    if (key) {
      errors.set(field, key);
      field.setAttribute("aria-invalid", "true");
    } else {
      errors.delete(field);
      field.removeAttribute("aria-invalid");
    }
  }

  function setStatus(key, count = 0) {
    statusKey = key;
    statusCount = count;
    status.textContent = key ? t(key, count) : "";
  }

  function setSending(value) {
    sending = value;
    if (value) submit.setAttribute("aria-disabled", "true");
    else submit.removeAttribute("aria-disabled");
    submit.dataset.i18n = value ? "submitting" : "submit";
    submit.textContent = t(submit.dataset.i18n);
  }

  function grow(textarea) {
    if (form.hidden) return;
    const y = window.scrollY;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight + 2}px`;
    if (window.scrollY !== y) window.scrollTo(0, y);
  }

  function answersFromForm() {
    const answers = {};
    fields.forEach((field) => {
      answers[field.name] = field.value;
    });
    return answers;
  }

  function writeDraft() {
    if (submitted || form.hidden || choosing) return false;
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          answers: answersFromForm(),
          language,
          savedAt: new Date().toISOString(),
        })
      );
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch (_) {
      /* Storage is unavailable. There is nothing to clear. */
    }
  }

  function hideDraftSaved() {
    draftSavedVisible = false;
    if (draftSaved) draftSaved.textContent = "";
  }

  function showDraftSaved() {
    if (!draftSaved) return;
    draftSavedVisible = true;
    draftSaved.textContent = t("draftSaved");
  }

  function scheduleDraftSave() {
    if (submitted || form.hidden || choosing) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(writeDraft, DRAFT_DELAY_MS);
  }

  function restoreDraft() {
    if (submitted || !confirmation.hidden || !pendingDraft) return;
    let filled = false;
    fields.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(pendingDraft.answers, field.name)) return;
      const value = pendingDraft.answers[field.name];
      if (typeof value !== "string") return;
      const limit = field.maxLength > 0 ? field.maxLength : value.length;
      field.value = value.slice(0, limit);
      if (field.value.trim()) filled = true;
    });
    draftRestored = filled;
  }

  function isFreshVisit() {
    try {
      const entry = performance.getEntriesByType("navigation")[0];
      return !entry || entry.type === "navigate";
    } catch (_) {
      return true;
    }
  }

  function scrollFormIntoView() {
    const section = container.closest(".section");
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const clear = band.offsetHeight + 24;
    jumpTo(top - Math.max(clear, window.innerHeight * 0.2));
    render();
  }

  function resumeDraft(force) {
    if (!draftRestored || choosing || submitted || !confirmation.hidden) return;
    if (!force && !isFreshVisit()) return;
    const go = () => {
      if (choosing || submitted || !confirmation.hidden) return;
      if (!opened || (window.scrollY === 0 && !tagline.classList.contains("is-visible"))) {
        setTimeout(go, 50);
        return;
      }
      measure();
      growAll();
      scrollFormIntoView();
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }

  restoreDraft();

  fields.forEach((field, index) => {
    field.addEventListener("input", () => {
      if (field.tagName === "TEXTAREA") grow(field);
      if (field.hasAttribute("aria-invalid")) setError(field, validate(field));
      if (!sending) setStatus("");
      if (draftSavedVisible) hideDraftSaved();
      scheduleDraftSave();
    });

    if (field.tagName === "INPUT") {
      field.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.isComposing) {
          event.preventDefault();
          fields[index + 1].focus();
        }
      });
    }
  });

  const growAll = () => textareas.forEach(grow);
  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    growAll();
  });
  window.addEventListener("pageshow", growAll);
  growAll();
  resumeDraft();

  if (saveDraftButton) {
    saveDraftButton.addEventListener("click", () => {
      clearTimeout(draftTimer);
      if (writeDraft()) showDraftSaved();
    });
  }

  window.addEventListener("pagehide", () => {
    clearTimeout(draftTimer);
    writeDraft();
  });

  function collect() {
    const data = {};
    fields.forEach((field) => {
      data[field.name] = field.value.trim();
    });
    data.language = language;
    return data;
  }

  async function send(endpoint, data) {
    const asForm = config.formFormat === "form";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": asForm ? "application/x-www-form-urlencoded" : "application/json",
        },
        body: asForm
          ? new URLSearchParams(data).toString()
          : JSON.stringify({ ...data, age: Number(data.age) }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Request failed with status ${response.status}`);

      const text = await response.text();
      let result = null;
      try {
        result = JSON.parse(text);
      } catch (_) {
        /* Non-JSON response is not a clear success. */
      }
      // Only treat as success if Make.com returns { ok: true }
      if (!result || result.ok !== true) {
        throw new Error("Endpoint did not confirm success");
      }
    } finally {
      clearTimeout(timer);
    }
  }

  function showConfirmation() {
    form.hidden = true;
    confirmation.hidden = false;

    // Bring the confirmation into view if the top of the form was off screen.
    const section = container.closest(".section");
    const top = section.getBoundingClientRect().top;
    const clear = band.offsetHeight + 24;
    if (top < clear || top > window.innerHeight * 0.6) {
      jumpTo(top + window.scrollY - Math.max(clear, window.innerHeight * 0.2));
    }
    confirmation.focus({ preventScroll: true });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    setStatus("");

    const invalid = fields.filter((field) => {
      const message = validate(field);
      setError(field, message);
      return message;
    });

    if (invalid.length) {
      const first = invalid[0];
      const group = first.closest(".field").getBoundingClientRect();
      const clear = band.offsetHeight + 24;
      if (group.top < clear || group.bottom > window.innerHeight - 24) {
        jumpTo(group.top + window.scrollY - Math.max(clear, window.innerHeight * 0.3));
      }
      first.focus({ preventScroll: true });
      setStatus("attention", invalid.length);
      return;
    }

    setSending(true);

    try {
      const endpoint = String(config.formEndpoint || "").trim();
      if (endpoint) await send(endpoint, collect());
      submitted = true;
      clearTimeout(draftTimer);
      clearDraft();
      hideDraftSaved();
      showConfirmation();
    } catch (error) {
      setStatus("sendFailed");
      const bottom = status.getBoundingClientRect().bottom;
      if (bottom > window.innerHeight - 24) jumpTo(window.scrollY + bottom - window.innerHeight + 48);
    } finally {
      setSending(false);
    }
  });

  /* ---------- Entering the site and switching language ---------- */

  const LEAVE_MS = 600;
  const SETTLE_MS = 1200;

  // Let the wordmark glide back to the centre of the screen.
  function settle() {
    const from = lift;
    if (!from || reduceMotion.matches) {
      lift = 0;
      render();
      return;
    }
    const start = performance.now();
    const glide = (now) => {
      const progress = clamp((now - start) / SETTLE_MS, 0, 1);
      lift = from * (1 - easeInOut(progress));
      render();
      if (progress < 1) requestAnimationFrame(glide);
    };
    requestAnimationFrame(glide);
  }

  function enter(choice) {
    if (!choosing) return;
    choosing = false;
    const code = choice.dataset.lang;
    saveLanguage(code);
    applyLanguage(code);

    // The options are about to go, so hand focus to the heading above them.
    wordmark.focus({ preventScroll: true });
    choice.classList.add("is-chosen");
    chooser.classList.add("is-leaving");
    chooser.inert = true;
    settle();

    const wait = reduceMotion.matches ? 0 : LEAVE_MS;
    setTimeout(() => {
      chooser.remove();
      root.classList.remove("is-choosing");
      if ("scrollRestoration" in history) history.scrollRestoration = "auto";
      growAll();
      measure();
      open(1200 - wait);
      resumeDraft(true);
    }, wait);
  }

  chooser.querySelectorAll(".choice").forEach((choice) => {
    choice.addEventListener("click", () => enter(choice));
  });

  // Keep the passage being read in place when the text above it reflows.
  const anchors = Array.from(
    page.querySelectorAll(".principles li, h2, .traits div, .criteria, .operation, .field, .actions, .confirmation, .footer")
  );

  function findAnchor() {
    if (window.scrollY <= 0) return null;
    const line = band.offsetHeight;
    let best = null;
    let bestTop = Infinity;
    anchors.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.height && rect.bottom > line && rect.top < bestTop) {
        best = el;
        bestTop = rect.top;
      }
    });
    return best && { el: best, top: bestTop };
  }

  function fadeIn(el) {
    if (reduceMotion.matches || !el.animate) return;
    el.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
  }

  function switchLanguage(code) {
    if (code === language || !isLanguage(code)) return;
    const anchor = findAnchor();
    saveLanguage(code);
    applyLanguage(code);
    errors.forEach((key, field) => setError(field, key));
    if (statusKey) setStatus(statusKey, statusCount);
    if (draftSavedVisible) showDraftSaved();
    growAll();
    measure();
    if (anchor) jumpTo(window.scrollY + anchor.el.getBoundingClientRect().top - anchor.top);
    render();
    fadeIn(page.querySelector("main"));
    fadeIn(page.querySelector(".footer"));
    if (tagline.classList.contains("is-visible")) fadeIn(tagline);
  }

  switches.forEach((el) => el.addEventListener("click", () => switchLanguage(el.dataset.lang)));

  root.classList.remove("is-translating");
})();
