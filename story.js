(() => {
  "use strict";

  const config = window.ORIGIN_CONFIG || {};
  const scenes = Array.isArray(config.scenes) ? config.scenes : [];
  const MEMBER_COUNT = Number(config.MEMBER_COUNT);
  const SEAT_COUNT = Number(config.SEAT_COUNT) || 10;
  const filledSeats = Number.isInteger(MEMBER_COUNT) && MEMBER_COUNT >= 0 ? Math.min(MEMBER_COUNT, SEAT_COUNT) : 0;
  const N = 96;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.getElementById("lines");
  const story = document.getElementById("story");
  const copyKicker = document.getElementById("copy-kicker");
  const copyA = document.getElementById("copy-line-a");
  const copyB = document.getElementById("copy-line-b");
  const contribution = document.getElementById("contribution");
  const confirmation = document.getElementById("confirmation");
  const wordmark = document.querySelector(".wordmark");

  if (!canvas || !story) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  const stage = document.getElementById("stage");
  const playhead = { value: 0 };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let metrics = null;
  let accepted = false;
  let storyTween = null;
  let pinTrigger = null;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  function pts(fn) {
    const out = new Array(N);
    for (let i = 0; i < N; i += 1) out[i] = fn(i / (N - 1), i);
    return out;
  }

  function pointAt(x, y) {
    return pts(() => ({ x, y }));
  }

  function line(x0, y0, x1, y1) {
    return pts((t) => ({ x: lerp(x0, x1, t), y: lerp(y0, y1, t) }));
  }

  function polyline(points) {
    return pts((t) => {
      const scaled = t * (points.length - 1);
      const i = Math.min(points.length - 2, Math.floor(scaled));
      const local = scaled - i;
      return {
        x: lerp(points[i].x, points[i + 1].x, local),
        y: lerp(points[i].y, points[i + 1].y, local),
      };
    });
  }

  function arc(cx, cy, r, a0, a1) {
    return pts((t) => {
      const a = lerp(a0, a1, t);
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    });
  }

  function mix(a, b, t) {
    return a.map((p, i) => ({ x: lerp(p.x, b[i].x, t), y: lerp(p.y, b[i].y, t) }));
  }

  function measure() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const header = 64;
    const gutter = Math.max(20, Math.min(72, width * 0.05));
    const copy = document.getElementById("copy");
    const copyBottom = copy ? copy.getBoundingClientRect().bottom : header + 180;
    const drawTop = Math.min(height - 160, Math.max(header + 120, copyBottom + 20));
    const drawBottom = height - 36;
    const cx = width * 0.5;
    const cy = (drawTop + drawBottom) * 0.5;
    const radius = Math.max(48, Math.min(width * 0.3, (drawBottom - drawTop) * 0.38, 168));
    metrics = { header, gutter, drawTop, drawBottom, cx, cy, radius, width, height };
  }

  function seatAngles() {
    const gap = 0.08;
    const sweep = (Math.PI * 2) / SEAT_COUNT;
    return Array.from({ length: SEAT_COUNT }, (_, i) => {
      const start = -Math.PI / 2 + i * sweep + gap;
      const end = -Math.PI / 2 + (i + 1) * sweep - gap;
      return { start, end, mid: (start + end) / 2 };
    });
  }

  function textBands() {
    const nodes = document.querySelectorAll(
      "#copy .kicker, #copy .headline, #ariza .kicker, #ariza h2, #ariza label, #ariza textarea, #ariza input, #ariza button, #ariza .draft-note, #ariza .form-status"
    );
    const bands = [];
    nodes.forEach((el) => {
      if (el.hidden) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 64 || rect.top > height || rect.width < 2) return;
      const bottom = el.id === "contribution" ? rect.bottom - 14 : rect.bottom;
      bands.push({ top: rect.top, bottom, left: rect.left, right: rect.right });
    });
    return bands;
  }

  function clearLineY(preferred, bands) {
    const pad = 7;
    const hits = (y) => bands.some((band) => y >= band.top - pad && y <= band.bottom + pad);
    if (preferred >= 72 && preferred <= height - 12 && !hits(preferred)) return preferred;
    for (let delta = 4; delta <= height; delta += 4) {
      const down = preferred + delta;
      const up = preferred - delta;
      if (down >= 72 && down <= height - 12 && !hits(down)) return down;
      if (up >= 72 && up <= height - 12 && !hits(up)) return up;
    }
    return null;
  }

  function fieldLine() {
    const bands = textBands();
    if (!contribution) {
      const y = clearLineY(height * 0.72, bands);
      return y == null ? null : line(metrics.gutter, y, width - metrics.gutter, y);
    }
    const rect = contribution.getBoundingClientRect();
    const underlineVisible = rect.bottom - 1 >= 72 && rect.bottom - 1 <= height - 12;
    const preferred = underlineVisible ? rect.bottom - 1 : height - 28;
    const y = clearLineY(preferred, bands);
    if (y == null) return null;
    const left = underlineVisible ? rect.left : metrics.gutter;
    const right = underlineVisible ? rect.right : width - metrics.gutter;
    return line(left, y, right, y);
  }

  function originPoint() {
    const rect = wordmark ? wordmark.getBoundingClientRect() : { right: 88, top: 24, height: 20 };
    return { x: rect.right + 18, y: rect.top + rect.height / 2 };
  }

  function pinDistance() {
    const length = Number(config.spacing && config.spacing.sceneLength) || 2.4;
    return Math.round(window.innerHeight * 6 * length);
  }

  function storyProgress() {
    if (!document.documentElement.classList.contains("motion") || reduceMotion.matches) return 0;
    if (pinTrigger) return clamp(pinTrigger.progress, 0, 1);
    return clamp(playhead.value, 0, 1);
  }

  function killPin() {
    if (storyTween) {
      storyTween.scrollTrigger && storyTween.scrollTrigger.kill(true);
      storyTween.kill();
      storyTween = null;
    }
    pinTrigger = null;
    playhead.value = 0;
  }

  function setupPin() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger || !stage) return;
    gsap.registerPlugin(ScrollTrigger);
    killPin();
    if (!document.documentElement.classList.contains("motion") || reduceMotion.matches) return;

    storyTween = gsap.to(playhead, {
      value: 1,
      duration: 1,
      ease: "none",
      scrollTrigger: {
        id: "origin-story",
        trigger: story,
        start: "top top",
        end: () => `+=${pinDistance()}`,
        pin: stage,
        pinSpacing: true,
        scrub: true,
        anticipatePin: 0,
        invalidateOnRefresh: true,
        onUpdate: requestDraw,
        onRefresh: requestDraw,
      },
      onUpdate: requestDraw,
    });
    pinTrigger = storyTween.scrollTrigger;
  }

  function applyJoin() {
    const apply = document.getElementById("ariza");
    if (!apply) return 0;
    const top = apply.getBoundingClientRect().top;
    return clamp(1 - top / window.innerHeight, 0, 1);
  }

  function sceneState() {
    const storyP = storyProgress();
    const join = applyJoin();
    if (accepted && (join > 0.02 || storyP >= 0.999)) {
      return { scene: 7, local: 1, join: 1, storyP, accepted: true };
    }
    if (join > 0.02 || storyP >= 0.999) {
      return { scene: 6, local: join, join, storyP, accepted: false };
    }
    const scaled = storyP * 6;
    const scene = Math.min(5, Math.floor(scaled));
    const local = scaled - scene;
    return { scene, local, join: 0, storyP, accepted: false };
  }

  function phase(local) {
    if (local < 0.25) return { name: "enter", t: local / 0.25 };
    if (local < 0.75) return { name: "read", t: (local - 0.25) / 0.5 };
    return { name: "exit", t: (local - 0.75) / 0.25 };
  }

  function setCopy(state) {
    if (!copyKicker || !copyA || !copyB) return;
    if (!document.documentElement.classList.contains("motion") || reduceMotion.matches) return;

    let sceneIndex = state.scene;
    let showSecond = false;
    let visible = true;

    if (state.accepted) {
      copyKicker.textContent = "";
      copyA.textContent = "";
      copyB.textContent = "";
      copyKicker.hidden = true;
      copyA.hidden = true;
      copyB.hidden = true;
      return;
    }

    if (state.scene >= 6) {
      visible = state.join < 0.2;
      sceneIndex = 5;
    } else {
      const p = phase(state.local);
      if (p.name === "exit" && p.t > 0.45 && state.scene < 5) visible = false;
      if (p.name === "enter" && p.t < 0.2 && state.scene > 0) visible = false;
      if (state.scene === 0) {
        showSecond = state.local >= 0.42;
      }
      if (state.scene === 3) {
        const step = state.local < 0.38 ? 0 : state.local < 0.62 ? 1 : 2;
        const scene = scenes[3];
        copyKicker.hidden = !visible;
        copyKicker.textContent = visible ? scene.kicker : "";
        copyA.hidden = !visible;
        copyA.textContent = visible ? scene.lines[step] : "";
        copyB.hidden = true;
        copyB.textContent = "";
        return;
      }
      if (state.scene === 4) showSecond = state.local >= 0.4;
    }

    const scene = scenes[Math.min(sceneIndex, 5)] || scenes[0];
    copyKicker.hidden = !visible;
    copyA.hidden = !visible;
    copyKicker.textContent = visible ? scene.kicker : "";
    if (state.scene === 0 && showSecond) {
      copyA.textContent = visible ? scene.lines[1] : "";
      copyB.hidden = true;
      copyB.textContent = "";
    } else {
      copyA.textContent = visible ? scene.lines[0] : "";
      const second = scene.lines[1];
      const showB = visible && second && (state.scene !== 0 || showSecond) && state.scene !== 0;
      copyB.hidden = !showB;
      copyB.textContent = showB ? second : "";
    }
  }

  function drawStroke(points, alpha, widthPx) {
    if (alpha <= 0.01) return;
    let span = 0;
    for (let i = 1; i < points.length; i += 1) {
      span = Math.max(span, Math.hypot(points[i].x - points[0].x, points[i].y - points[0].y));
    }
    if (span < 1.2) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, Math.max(3.2, widthPx * 1.4), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.lineWidth = widthPx;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function shapesFor(state) {
    const m = metrics;
    const { cx, cy, radius } = m;
    const seats = seatAngles();
    const mainStart = { x: m.gutter + 8, y: cy };
    const turn = { x: cx, y: cy };
    const afterTurn = { x: cx, y: m.drawBottom - 12 };
    const oMain = arc(cx, cy, radius, seats[SEAT_COUNT - 1].start, seats[SEAT_COUNT - 1].end);

    const companions = [];
    for (let i = 0; i < 7; i += 1) {
      const y = cy - 78 + i * 26;
      companions.push(line(m.gutter, y, width - m.gutter, y));
    }

    const incoming = [
      line(m.gutter, m.drawTop + 10, cx, cy),
      line(width - m.gutter, m.drawTop + 10, cx, cy),
      line(m.gutter, m.drawBottom - 8, cx, cy),
      line(width - m.gutter, m.drawBottom - 8, cx, cy),
    ];

    const branches = [
      polyline([
        { x: m.gutter + 12, y: cy },
        { x: cx - 40, y: cy - 70 },
        { x: width - m.gutter, y: cy - 40 },
      ]),
      polyline([
        { x: m.gutter + 12, y: cy },
        { x: cx, y: cy + 80 },
        { x: width - m.gutter, y: cy + 50 },
      ]),
      line(m.gutter + 12, cy, width - m.gutter, cy),
    ];

    const square = polyline([
      { x: cx - radius * 0.7, y: cy - radius * 0.7 },
      { x: cx + radius * 0.7, y: cy - radius * 0.7 },
      { x: cx + radius * 0.7, y: cy + radius * 0.7 },
      { x: cx - radius * 0.7, y: cy + radius * 0.7 },
      { x: cx - radius * 0.7, y: cy - radius * 0.7 },
    ]);
    const turnCorner = { x: cx, y: mainStart.y };
    const sharpTurn = polyline([mainStart, turnCorner, { x: cx, y: m.drawBottom - 12 }]);

    const braid = [];
    for (let i = 0; i < 5; i += 1) {
      braid.push(
        pts((t) => ({
          x: lerp(m.gutter + 10, width - m.gutter - 10, t),
          y: cy + Math.sin(t * Math.PI * 4 + i) * (18 - i * 2),
        }))
      );
    }

    const thick = line(m.gutter + 10, cy, width - m.gutter - 10, cy);
    const openO = seats.map((seat, i) => {
      if (i === SEAT_COUNT - 1) {
        return arc(cx, cy, radius, seat.start, seat.start + (seat.end - seat.start) * 0.18);
      }
      return arc(cx, cy, radius, seat.start, seat.end);
    });

    return {
      companions,
      incoming,
      branches,
      square,
      braid,
      thick,
      oMain,
      openO,
      seats,
      mainStart,
      turn,
      afterTurn,
      point: pointAt(mainStart.x, mainStart.y),
      grown: line(mainStart.x, mainStart.y, width - m.gutter - 8, mainStart.y),
      turned: sharpTurn,
      meet: line(m.gutter + 8, cy, width - m.gutter - 8, cy),
    };
  }

  function mainLine(state, shapes) {
    const p = phase(clamp(state.local, 0, 1));
    const still = p.name === "read" ? 0.04 * Math.sin(p.t * Math.PI) : 0;

    if (state.accepted) {
      const dest = originPoint();
      return { points: pointAt(dest.x, dest.y), width: 2.2, alpha: 1, extras: [] };
    }

    if (state.scene === 0) {
      if (state.local < 0.42) {
        const t = smooth(clamp(state.local / 0.42, 0, 1));
        return {
          points: mix(shapes.point, shapes.grown, t),
          width: 2,
          alpha: 1,
          extras: shapes.companions.map((c) => ({ points: mix(shapes.point, c, t), alpha: 0.28 * t, width: 1.2 })),
        };
      }
      const t = state.local < 0.42 ? 0 : smooth(clamp((state.local - 0.42) / 0.1, 0, 1));
      const fade = state.local < 0.42 ? 1 : 0;
      return {
        points: mix(shapes.grown, shapes.turned, t),
        width: 2.2,
        alpha: 1,
        extras: shapes.companions.map((c) => ({ points: c, alpha: 0.28 * fade, width: 1.2 })),
      };
    }

    if (state.scene === 1) {
      const t = p.name === "enter" ? smooth(p.t) : 1;
      return {
        points: mix(shapes.turned, shapes.meet, t),
        width: 2.2,
        alpha: 1,
        extras: shapes.incoming.map((c) => ({
          points: mix(pointAt(c[0].x, c[0].y), c, t),
          alpha: 0.34,
          width: 1.2,
        })),
      };
    }

    if (state.scene === 2) {
      const t = p.name === "enter" ? smooth(p.t) : 1;
      const extras = shapes.seats.slice(0, SEAT_COUNT - 1).map((seat, i) => {
        const target = arc(metrics.cx, metrics.cy, metrics.radius, seat.start, seat.end);
        const filled = i < filledSeats;
        return {
          points: mix(shapes.meet, target, t),
          alpha: filled ? 1 : 0.28,
          width: filled ? 2.6 : 1.3,
        };
      });
      return {
        points: mix(shapes.meet, shapes.oMain, t),
        width: 2,
        alpha: 0.28,
        extras,
      };
    }

    if (state.scene === 3) {
      const tEnter = p.name === "enter" ? smooth(p.t) : 1;
      const settled = p.name === "read" || p.name === "exit";
      const chosen = settled ? shapes.square : shapes.branches[2];
      return {
        points: mix(shapes.oMain, chosen, tEnter),
        width: 2.2,
        alpha: 1,
        extras: settled
          ? []
          : shapes.branches.slice(0, 2).map((b) => ({
              points: mix(shapes.oMain, b, tEnter),
              alpha: 0.3,
              width: 1.2,
            })),
      };
    }

    if (state.scene === 4) {
      const t = p.name === "enter" ? smooth(p.t) : 1;
      const thickW = lerp(2.2, 7, t);
      return {
        points: mix(shapes.square, shapes.thick, t),
        width: thickW,
        alpha: 1,
        extras: shapes.braid.map((b, i) => ({
          points: mix(shapes.square, b, t * 0.7),
          alpha: 0.22 * (1 - t),
          width: 1.2,
        })),
      };
    }

    if (state.scene === 5) {
      const t = p.name === "enter" ? smooth(p.t) : 1;
      const bright = p.name === "read" ? 0.28 + 0.5 * p.t : p.name === "exit" ? 0.78 : 0.28;
      const zoom = p.name === "read" || p.name === "exit" ? 1 + 0.18 * (p.name === "exit" ? 1 : p.t) : 1;
      const extras = shapes.openO.slice(0, SEAT_COUNT - 1).map((target, i) => {
        const filled = i < filledSeats;
        return {
          points: mix(shapes.thick, target, t),
          alpha: filled ? 1 : 0.28,
          width: filled ? 2.6 : 1.3,
        };
      });
      return {
        points: mix(shapes.thick, shapes.openO[SEAT_COUNT - 1], t),
        width: 2.2,
        alpha: bright,
        extras,
        zoom,
        still,
      };
    }

    const field = fieldLine();
    const t = smooth(clamp(state.local, 0, 1));
    const applyBox = document.getElementById("ariza");
    const applyRect = applyBox ? applyBox.getBoundingClientRect() : null;
    const formTextOnScreen = Boolean(applyRect && applyRect.top < height && applyRect.bottom > 64);
    if (!field) {
      return {
        points: shapes.openO[SEAT_COUNT - 1],
        width: 2,
        alpha: 0,
        extras: [],
      };
    }
    if (formTextOnScreen) {
      return { points: field, width: 2, alpha: 1, extras: [] };
    }
    return {
      points: mix(shapes.openO[SEAT_COUNT - 1], field, t),
      width: 2,
      alpha: 1,
      extras: shapes.openO.slice(0, SEAT_COUNT - 1).map((target, i) => ({
        points: mix(target, field, t),
        alpha: (i < filledSeats ? 1 : 0.28) * (1 - t),
        width: i < filledSeats ? 2.6 : 1.3,
      })),
    };
  }

  function draw() {
    frame = 0;
    if (!metrics) measure();
    ctx.clearRect(0, 0, width, height);
    if (!document.documentElement.classList.contains("motion") || reduceMotion.matches) {
      setCopy({ scene: 0, local: 0, join: 0, accepted });
      return;
    }

    const state = sceneState();
    setCopy(state);
    measure();
    const shapes = shapesFor(state);
    const drawing = mainLine(state, shapes);
    const zoom = drawing.zoom || 1;

    ctx.save();
    if (zoom !== 1) {
      const focus = shapes.openO[SEAT_COUNT - 1][Math.floor(N * 0.4)];
      ctx.translate(focus.x, focus.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-focus.x, -focus.y);
    }

    drawing.extras.forEach((extra) => drawStroke(extra.points, extra.alpha, extra.width));
    drawStroke(drawing.points, drawing.alpha, drawing.width);
    ctx.restore();
  }

  function requestDraw() {
    if (frame) return;
    frame = window.requestAnimationFrame(draw);
  }

  function onResize() {
    const progress = storyProgress();
    const wasPinned = Boolean(pinTrigger && pinTrigger.isActive);
    measure();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    if (wasPinned && pinTrigger) {
      const start = pinTrigger.start;
      const end = pinTrigger.end;
      window.scrollTo(0, start + progress * Math.max(0, end - start));
    }
    requestDraw();
  }

  window.addEventListener("scroll", requestDraw, { passive: true });
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);
  reduceMotion.addEventListener("change", () => {
    document.documentElement.classList.toggle("motion", !reduceMotion.matches);
    setupPin();
    onResize();
  });

  window.ORIGIN_STORY = {
    markAccepted() {
      accepted = true;
      requestDraw();
    },
    redraw: requestDraw,
  };

  measure();
  setupPin();
  requestDraw();

  if (confirmation) {
    const observer = new MutationObserver(requestDraw);
    observer.observe(confirmation, { attributes: true, attributeFilter: ["hidden"] });
  }
})();
