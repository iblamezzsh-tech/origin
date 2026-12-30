(() => {
  "use strict";

  const config = window.ORIGIN_CONFIG || {};
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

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
  let geometry = null;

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
    const y = dy * t;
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

  const revealTimer = setTimeout(() => tagline.classList.add("is-visible"), 1200);

  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 0 && !tagline.classList.contains("is-visible")) {
        clearTimeout(revealTimer);
        tagline.classList.add("is-visible", "is-scrolled");
      }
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
    const clear = band.offsetHeight + 24;
    if (top < clear || top > window.innerHeight * 0.6) {
      jumpTo(top + window.scrollY - Math.max(clear, window.innerHeight * 0.2));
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
      const clear = band.offsetHeight + 24;
      if (group.top < clear || group.bottom > window.innerHeight - 24) {
        jumpTo(group.top + window.scrollY - Math.max(clear, window.innerHeight * 0.3));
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
