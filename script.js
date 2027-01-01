(() => {
  "use strict";

  const config = window.ORIGIN_CONFIG || {};
  const DRAFT_KEY = "origin-application-draft";
  const TIMEOUT_MS = 15000;
  const DRAFT_DELAY_MS = 500;
  const language = "uz";

  const form = document.getElementById("application-form");
  const submit = document.getElementById("submit");
  const status = document.getElementById("form-status");
  const confirmation = document.getElementById("confirmation");
  const saveDraftButton = document.getElementById("save-draft");
  const draftSaved = document.getElementById("draft-saved");
  if (!form || !submit) return;

  const fields = Array.from(form.querySelectorAll("input, textarea"));
  const copy = {
    required: "To'ldirish shart.",
    invalidAge: "Yoshni butun son qilib yozing.",
    answerRequired: "Javob yozish shart.",
    attention: (n) => (n === 1 ? "Bitta javobni tekshiring." : `${n} ta javobni tekshiring.`),
    sendFailed: "Arizangiz yuborilmadi. Qayta urinib ko'ring.",
    draftSaved: "Saqlandi.",
    noEndpoint: "Ariza yuborilmadi. Qabul qiluvchi manzil topilmadi.",
  };

  let sending = false;
  let submitted = false;
  let draftTimer = 0;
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
      return { answers };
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
    error.textContent = key ? copy[key] : "";
    if (key) {
      errors.set(field, key);
      field.setAttribute("aria-invalid", "true");
    } else {
      errors.delete(field);
      field.removeAttribute("aria-invalid");
    }
  }

  function setStatus(text) {
    status.textContent = text || "";
  }

  function answersFromForm() {
    const answers = {};
    fields.forEach((field) => {
      answers[field.name] = field.value;
    });
    return answers;
  }

  function writeDraft() {
    if (submitted || form.hidden) return false;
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
    const draft = readDraft();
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
    confirmation.hidden = false;
    confirmation.focus({ preventScroll: true });
    if (window.ORIGIN_STORY) window.ORIGIN_STORY.markAccepted();
  }

  restoreDraft();

  fields.forEach((field, index) => {
    field.addEventListener("input", () => {
      if (field.hasAttribute("aria-invalid")) setError(field, validate(field));
      if (!sending) setStatus("");
      if (draftSaved) draftSaved.textContent = "";
      clearTimeout(draftTimer);
      draftTimer = setTimeout(writeDraft, DRAFT_DELAY_MS);
      if (window.ORIGIN_STORY) window.ORIGIN_STORY.redraw();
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
      if (writeDraft() && draftSaved) draftSaved.textContent = copy.draftSaved;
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
      setStatus(copy.attention(invalid.length));
      return;
    }

    sending = true;
    submit.disabled = true;
    submit.textContent = "Yuborilmoqda";

    try {
      const endpoint = String(config.formEndpoint || "").trim();
      if (!endpoint) throw new Error("missing-endpoint");
      await send(endpoint, collect());
      submitted = true;
      clearTimeout(draftTimer);
      clearDraft();
      showConfirmation();
    } catch (error) {
      setStatus(error && error.message === "missing-endpoint" ? copy.noEndpoint : copy.sendFailed);
    } finally {
      sending = false;
      submit.disabled = false;
      submit.textContent = "Ariza yuborish";
    }
  });
})();
