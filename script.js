(() => {
  "use strict";

  const config = window.ORIGIN_CONFIG || {};
  const DRAFT_KEY = "origin-application-draft";
  const LANG_KEY = "origin-language";
  const TIMEOUT_MS = 15000;
  const DRAFT_DELAY_MS = 500;
  const dictionaries = window.ORIGIN_I18N || {};
  const LANGUAGES = ["uz", "en", "ru"].filter((code) => dictionaries[code]);

  const form = document.getElementById("application-form");
  const submit = document.getElementById("submit");
  const status = document.getElementById("form-status");
  const confirmation = document.getElementById("confirmation");
  const saveDraftButton = document.getElementById("save-draft");
  const draftSaved = document.getElementById("draft-saved");
  if (!form || !submit) return;

  const fields = Array.from(form.querySelectorAll("input, textarea"));
  function readLanguage() {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      return LANGUAGES.includes(saved) ? saved : null;
    } catch (_) {
      return null;
    }
  }

  const pendingDraft = readDraft();
  let language = readLanguage() || (pendingDraft && pendingDraft.language) || "uz";
  const t = (key, arg) => {
    const entry = (dictionaries[language] || dictionaries.uz || {})[key];
    return typeof entry === "function" ? entry(arg) : entry || "";
  };

  function applyLanguage(code, persist) {
    if (!LANGUAGES.includes(code)) return;
    language = code;
    document.documentElement.lang = code;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-label]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nLabel));
    });
    document.querySelectorAll(".lang").forEach((el) => {
      el.setAttribute("aria-pressed", String(el.dataset.lang === code));
    });
    errors.forEach((key, field) => setError(field, key));
    if (status && status.dataset.key) setStatus(status.dataset.key, Number(status.dataset.count || 0));
    if (draftSaved && draftSaved.dataset.shown === "1") draftSaved.textContent = t("draftSaved");
    if (!sending && submit) submit.textContent = t("submit");
    if (!persist) return;
    try {
      window.localStorage.setItem(LANG_KEY, code);
    } catch (_) {
      /* Storage is unavailable. */
    }
  }

  let sending = false;
  let submitted = false;
  let draftTimer = 0;
  let edited = false;
  const errors = new Map();

  function readDraft() {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return null;
      if (!data.answers || typeof data.answers !== "object" || Array.isArray(data.answers)) return null;
      const answers = {};
      Object.keys(data.answers).forEach((key) => {
        if (typeof data.answers[key] === "string") answers[key] = data.answers[key];
      });
      return {
        answers,
        language: LANGUAGES.includes(data.language) ? data.language : null,
      };
    } catch (_) {
      return null;
    }
  }

  function validate(field) {
    const value = field.value.trim();
    if (!field.required) return "";
    if (field.name === "age") {
      if (!value) return "required";
      if (!/^\d{1,3}$/.test(value)) return "invalidAge";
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
    if (!status) return;
    status.dataset.key = key || "";
    status.dataset.count = String(count || 0);
    status.textContent = key ? t(key, count) : "";
  }

  function answersFromForm() {
    const answers = {};
    fields.forEach((field) => {
      answers[field.name] = field.value;
    });
    return answers;
  }

  function formHasAnswer() {
    return fields.some((field) => field.value.trim());
  }

  function writeDraft() {
    if (submitted || form.hidden) return false;
    if (!edited && !formHasAnswer()) {
      const existing = readDraft();
      if (existing && Object.values(existing.answers).some((value) => String(value).trim())) return false;
    }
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
      /* Storage is unavailable. */
    }
  }

  function restoreDraft() {
    const draft = pendingDraft || readDraft();
    if (!draft) return;
    fields.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(draft.answers, field.name)) return;
      const value = draft.answers[field.name];
      const limit = field.maxLength > 0 ? field.maxLength : value.length;
      field.value = value.slice(0, limit);
    });
  }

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
        body: asForm ? new URLSearchParams(data).toString() : JSON.stringify({ ...data, age: Number(data.age) }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
      const text = await response.text();
      let result = null;
      try {
        result = JSON.parse(text);
      } catch (_) {
        /* Non-JSON is not a confirmed success. */
      }
      if (!result || result.ok !== true) throw new Error("Endpoint did not confirm success");
    } finally {
      clearTimeout(timer);
    }
  }

  function showConfirmation() {
    form.hidden = true;
    document.getElementById("apply-heading").hidden = true;
    document.querySelector("#seat p").hidden = true;
    confirmation.hidden = false;
    confirmation.focus({ preventScroll: true });
    document.getElementById("ariza").scrollIntoView();
  }

  // The applicant's line in the next open seat grows with each required answer.
  // It stays thinner than a taken seat: applying is not joining.
  const seat = document.querySelector("#seat svg");
  let yours = null;

  function buildSeats() {
    if (!seat) return;
    const total = Number(config.SEAT_COUNT) || 10;
    const taken = Number(config.MEMBER_COUNT) || 0;
    const point = (turn, r) => {
      const a = turn * Math.PI * 2;
      return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
    };
    const add = (index, r, name) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", `M${point((index + 0.035) / total, r)} A${r} ${r} 0 0 1 ${point((index + 0.965) / total, r)}`);
      path.setAttribute("class", name);
      seat.append(path);
      return path;
    };
    for (let i = 0; i < total; i += 1) {
      if (i < taken) add(i, 100, "taken");
      else [93, 100, 107].forEach((r) => add(i, r, "open"));
    }
    if (taken < total) {
      yours = add(taken, 100, "yours");
      yours.setAttribute("pathLength", "1");
      yours.style.strokeDasharray = "1 2";
    }
  }

  function drawSeat() {
    if (!yours) return;
    const required = fields.filter((field) => field.required);
    const done = required.filter((field) => !validate(field)).length;
    yours.style.strokeDashoffset = String(1 - done / required.length);
    yours.style.visibility = done ? "visible" : "hidden";
  }

  restoreDraft();
  buildSeats();
  drawSeat();

  fields.forEach((field, index) => {
    field.addEventListener("input", () => {
      edited = true;
      if (field.hasAttribute("aria-invalid")) setError(field, validate(field));
      if (!sending) setStatus("");
      if (draftSaved) {
        draftSaved.dataset.shown = "";
        draftSaved.textContent = "";
      }
      clearTimeout(draftTimer);
      draftTimer = setTimeout(writeDraft, DRAFT_DELAY_MS);
      drawSeat();
    });
    if (field.tagName === "INPUT") {
      field.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.isComposing) {
          event.preventDefault();
          if (fields[index + 1]) fields[index + 1].focus();
        }
      });
    }
  });

  if (saveDraftButton) {
    saveDraftButton.addEventListener("click", () => {
      clearTimeout(draftTimer);
      edited = true;
      if (writeDraft() && draftSaved) {
        draftSaved.dataset.shown = "1";
        draftSaved.textContent = t("draftSaved");
      }
    });
  }

  window.addEventListener("pagehide", () => {
    clearTimeout(draftTimer);
    writeDraft();
  });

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
      invalid[0].focus({ preventScroll: false });
      setStatus("attention", invalid.length);
      return;
    }

    sending = true;
    submit.disabled = true;
    submit.textContent = t("submitting");

    try {
      const endpoint = String(config.formEndpoint || "").trim();
      if (!endpoint) throw new Error("missing-endpoint");
      await send(endpoint, collect());
      submitted = true;
      clearTimeout(draftTimer);
      clearDraft();
      showConfirmation();
    } catch (error) {
      setStatus(error && error.message === "missing-endpoint" ? "noEndpoint" : "sendFailed");
    } finally {
      sending = false;
      submit.disabled = false;
      submit.textContent = t("submit");
    }
  });

  document.querySelectorAll(".lang").forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.dataset.lang, true));
  });
  applyLanguage(language, false);
})();
