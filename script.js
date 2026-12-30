(() => {
  "use strict";

  const config = window.ORIGIN_CONFIG || {};
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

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
    frame = current === target ? 0 : requestAnimationFrame(step);
  }

  window.addEventListener(
    "wheel",
    (event) => {
      if (reduceMotion.matches || event.ctrlKey || event.defaultPrevented) return;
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
  const TIMEOUT_MS = 15000;
  let sending = false;

  function validate(field) {
    const value = field.value.trim();
    if (!field.required) return "";
    if (field.name === "age") {
      if (!value) return "Required.";
      const age = Number(value);
      if (!/^\d{1,3}$/.test(value) || age < 10 || age > 99) return "Enter a valid age.";
      return "";
    }
    if (!value) return field.name === "name" ? "Required." : "An answer is required.";
    return "";
  }

  function setError(field, message) {
    const error = document.getElementById(`${field.id}-error`);
    if (!error) return;
    error.textContent = message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function grow(textarea) {
    if (form.hidden) return;
    const y = window.scrollY;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight + 2}px`;
    if (window.scrollY !== y) window.scrollTo(0, y);
  }

  fields.forEach((field, index) => {
    field.addEventListener("input", () => {
      if (field.tagName === "TEXTAREA") grow(field);
      if (field.hasAttribute("aria-invalid")) setError(field, validate(field));
      if (!sending) status.textContent = "";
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

  function collect() {
    const data = {};
    fields.forEach((field) => {
      data[field.name] = field.value.trim();
    });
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

      // Some form services report a rejection inside a 200 response.
      const text = await response.text();
      let result = null;
      try {
        result = JSON.parse(text);
      } catch (_) {
        /* A non-JSON body with a 2xx status counts as success. */
      }
      if (result && (result.ok === false || result.success === false || result.success === "false")) {
        throw new Error("Endpoint rejected the submission");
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
    if (top < 0 || top > window.innerHeight * 0.6) {
      jumpTo(top + window.scrollY - window.innerHeight * 0.2);
    }
    confirmation.focus({ preventScroll: true });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    status.textContent = "";

    const invalid = fields.filter((field) => {
      const message = validate(field);
      setError(field, message);
      return message;
    });

    if (invalid.length) {
      const first = invalid[0];
      const group = first.closest(".field").getBoundingClientRect();
      if (group.top < 48 || group.bottom > window.innerHeight - 24) {
        jumpTo(group.top + window.scrollY - window.innerHeight * 0.3);
      }
      first.focus({ preventScroll: true });
      status.textContent =
        invalid.length === 1
          ? "One answer needs attention."
          : `${invalid.length} answers need attention.`;
      return;
    }

    sending = true;
    submit.setAttribute("aria-disabled", "true");
    submit.textContent = "Submitting";

    try {
      const endpoint = String(config.formEndpoint || "").trim();
      if (endpoint) await send(endpoint, collect());
      showConfirmation();
    } catch (error) {
      status.textContent =
        "Your application was not sent. Your answers are still here. Try again.";
      const bottom = status.getBoundingClientRect().bottom;
      if (bottom > window.innerHeight - 24) jumpTo(window.scrollY + bottom - window.innerHeight + 48);
    } finally {
      sending = false;
      submit.removeAttribute("aria-disabled");
      submit.textContent = "Submit application";
    }
  });
})();
