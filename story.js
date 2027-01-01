// The opening: a current of identical lines stops, one line leaves it, curls
// into an O with ten seats, and the camera flies through.
// Every frame is a function of scroll position; only the idle current uses time.
(() => {
  "use strict";

  const root = document.documentElement;
  const canvas = document.getElementById("field");
  const story = document.getElementById("story");
  const stage = document.getElementById("stage");
  const beats = Array.from(document.querySelectorAll(".beat"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!canvas || !story || !stage) return;

  // Story length in screens. Must match --screens in styles.css.
  const SCREENS = 7;
  const SEGMENTS = 180;

  // When each text is on screen, in screens scrolled.
  const BEATS = {
    crowd: [-1, 1.26],
    you: [1.34, 2.84],
    origin: [3.02, 4.06],
    seats: [4.16, 5.08],
  };

  const VERTEX = `#version 300 es
  precision highp float;
  uniform vec2 uRes;
  uniform float uDpr, uAspect, uR, uCount, uHero, uPhase;
  uniform float uFlat, uLit, uCurl, uCrowd, uRing, uSpread, uFly, uDeep;
  out float vSide, vHalf, vTurn, vAlong, vKind, vId, vDepth;
  out vec2 vNdc;
  const float SEG = ${SEGMENTS}.0;
  const float TAU = 6.2831853;

  vec3 current(float x, float y, float v) {
    float a = 1.0 - uFlat;
    y += a * (0.30 * sin(x * 1.15 + v * 2.6 + uPhase)
            + 0.15 * sin(x * 2.4 - v * 5.2 + uPhase * 1.4)
            + 0.05 * sin(x * 4.1 + v * 11.0 - uPhase * 0.7));
    float z = a * 0.85 * sin(x * 0.9 - v * 4.4 + uPhase * 0.8);
    return vec3(x, y, z);
  }

  vec3 place(float t, float id, out float turn) {
    float v = (id + 0.5) / uCount;
    turn = -1.0;
    float reach = uAspect * 1.5 + 0.4;

    if (id == uHero) {
      float len = TAU * uR;
      float s = t < 0.25 ? mix(-reach, 0.0, t / 0.25) : (t - 0.25) / 0.75 * len;
      if (uCurl <= 0.0) return current(s, -uR, v);
      vec3 p = vec3(s, -uR, 0.0);
      if (s > 0.0) {
        float k = uCurl / uR;
        p.x = sin(k * s) / k;
        p.y = -uR + (1.0 - cos(k * s)) / k;
        p.z = sin(uCurl * 3.14159) * 1.5 * smoothstep(0.0, 1.0, s / len);
        turn = s / len;
      }
      return p;
    }

    if (uRing > 0.5) {
      turn = t;
      float a = t * TAU;
      float r = uR * (1.0 + (v - 0.5) * 0.2 * uSpread);
      return vec3(sin(a) * r, -cos(a) * r, -v * 30.0 * uDeep);
    }

    vec3 p = current(mix(-reach, reach, t), (v - 0.5) * 2.7, v);
    p.z -= uCurl * 0.6;
    return p;
  }

  vec4 project(vec3 p) {
    float roll = uFly * 0.7;
    p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy;
    float w = 3.0 - uFly * 31.0 - p.z;
    return vec4(p.x * 3.0 / uAspect, p.y * 3.0, 0.0, w);
  }

  void main() {
    float step = float(gl_VertexID / 2) / SEG;
    float side = float(gl_VertexID % 2) * 2.0 - 1.0;
    float id = float(gl_InstanceID);
    float turn, unused;
    vec4 here = project(place(step, id, turn));
    vec4 next = project(place(step + 0.5 / SEG, id, unused));
    vec4 prev = project(place(step - 0.5 / SEG, id, unused));

    float w = max(here.w, 0.02);
    vec2 dir = (next.xy / max(next.w, 0.02) - prev.xy / max(prev.w, 0.02)) * uRes;
    dir = length(dir) > 0.0001 ? normalize(dir) : vec2(1.0, 0.0);
    vec2 normal = vec2(-dir.y, dir.x);

    bool hero = id == uHero;
    float width = hero ? mix(1.1, 5.0, uLit) : mix(1.1, 2.4, smoothstep(0.0, 0.12, uFly));
    width *= uDpr * clamp(3.0 / w, 0.5, 7.0);
    float halfWidth = width * 0.5;
    vec2 offset = normal * side * (halfWidth + 1.0) * 2.0 / uRes;

    gl_Position = vec4(here.xy + offset * here.w, 0.0, here.w);
    vSide = side * (halfWidth + 1.0);
    vHalf = halfWidth;
    vTurn = turn;
    vAlong = step;
    vKind = hero ? 1.0 : 0.0;
    vId = id;
    vDepth = here.w;
    vNdc = here.xy / w;
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform float uPhase, uFlat, uLit, uCrowd, uRing, uSpread, uFly, uTail, uCut, uFade;
  uniform float uTaken, uSeats;
  uniform vec3 uQuiet;
  in float vSide, vHalf, vTurn, vAlong, vKind, vId, vDepth;
  in vec2 vNdc;
  out vec4 color;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  void main() {
    float edge = clamp(vHalf + 0.5 - abs(vSide), 0.0, 1.0);
    bool hero = vKind > 0.5;
    float a;

    // Seats are counted clockwise from the top of the O.
    float u = fract(1.5 - vTurn) * uSeats;
    float f = fract(u);
    float near = min(f, 1.0 - f);
    float cut = mix(1.0, smoothstep(0.03, 0.04, near), uCut);
    bool taken = u < uTaken;

    float comet = pow(fract(vAlong * 1.3 - uPhase * 0.35 + hash(vId)), 14.0);
    float stream = 0.2 + 0.14 * hash(vId + 9.0) + comet * 0.8 * (1.0 - uFlat) + uFlat * 0.2;

    if (hero) {
      a = mix(stream, 1.0, uLit);
      if (vTurn < 0.0) a *= 1.0 - uTail;
      else a *= cut * (taken ? 1.0 : mix(1.0, 0.5, uCut));
    } else if (uRing > 0.5) {
      float etched = mod(vId, 11.0) < 0.5 ? 0.42 : (mod(vId, 11.0) < 5.5 && mod(vId, 11.0) > 4.5 ? 0.42 * smoothstep(0.0, 0.1, uFly) : 0.0);
      a = uSpread * cut * (taken ? 0.95 : etched);
    } else {
      a = stream * uCrowd;
    }

    // Keep the lines quiet behind the words.
    vec2 q = vNdc / max(uQuiet.xy, vec2(0.001));
    a *= 1.0 - uQuiet.z * exp(-dot(q, q) * dot(q, q));
    a *= mix(1.0, exp(-max(vDepth, 0.0) * 0.075) * 1.7, smoothstep(0.0, 0.12, uFly));
    a = clamp(a * edge * uFade, 0.0, 1.0);
    color = vec4(a);
  }`;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ramp = (v, from, to) => {
    const t = clamp((v - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  };

  let gl = null;
  let uniforms = {};
  let count = 220;
  let size = { w: 1, h: 1, dpr: 1, r: 0.7, hero: 0 };
  let now = 0;
  let phase = 0;
  let last = 0;
  let frame = 0;
  let running = false;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || "Shader failed to compile");
    }
    return shader;
  }

  function init() {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) return false;
    try {
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      uniforms = {};
      const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < total; i += 1) {
        const { name } = gl.getActiveUniform(program, i);
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      gl.bindVertexArray(gl.createVertexArray());
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 1);
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  }

  function measure() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const aspect = w / h;
    count = w < 700 ? 150 : 220;
    const r = Math.min(0.76, aspect * 0.84);
    size = {
      w,
      h,
      dpr,
      aspect,
      r,
      hero: clamp(Math.round((0.5 - r / 2.7) * count - 0.5), 0, count - 1),
    };
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    stage.style.setProperty("--r", `${(r * h) / 2}px`);
  }

  function scrolled() {
    const box = story.getBoundingClientRect();
    return clamp((-box.top / box.height) * SCREENS, 0, SCREENS);
  }

  function set(name, ...values) {
    const at = uniforms[name];
    if (at === undefined) return;
    gl[`uniform${values.length}f`](at, ...values);
  }

  function setBeats(t) {
    beats.forEach((el) => {
      const [from, to] = BEATS[el.dataset.beat];
      const shown = Math.min(ramp(t, from, from + 0.1), 1 - ramp(t, to - 0.1, to));
      el.style.opacity = shown.toFixed(3);
      el.style.visibility = shown > 0.001 ? "visible" : "hidden";
      const along = clamp((t - Math.max(from, 0)) / (to - Math.max(from, 0)), 0, 1);
      el.style.transform = `scale(${(1 + along * 0.05).toFixed(4)})`;
    });
  }

  function draw(t) {
    const config = window.ORIGIN_CONFIG || {};
    const portrait = size.aspect < 0.8;
    const curl = ramp(t, 1.75, 2.78);
    const fly = Math.pow(clamp((t - 5.0) / 1.45, 0, 1), 1.7);
    const quiet = 1 - ramp(t, 1.2, 1.35);
    const you = ramp(t, 1.3, 1.42) * (1 - ramp(t, 2.3, 2.68));

    gl.clear(gl.COLOR_BUFFER_BIT);
    set("uRes", canvas.width, canvas.height);
    set("uDpr", size.dpr);
    set("uAspect", size.aspect);
    set("uR", size.r);
    set("uCount", count);
    set("uHero", size.hero);
    set("uPhase", phase);
    set("uFlat", ramp(t, 1.2, 1.46));
    set("uLit", ramp(t, 1.5, 1.78));
    set("uCurl", curl);
    set("uCrowd", 1 - ramp(t, 2.05, 2.68));
    set("uRing", t > 2.7 ? 1 : 0);
    set("uTail", ramp(t, 2.6, 2.9));
    set("uCut", ramp(t, 2.9, 3.2));
    set("uSpread", ramp(t, 2.95, 3.45));
    set("uFly", fly);
    set("uDeep", ramp(t, 4.95, 5.7));
    set("uFade", 1 - ramp(t, 6.02, 6.42));
    set("uSeats", Number(config.SEAT_COUNT) || 10);
    set("uTaken", Number(config.MEMBER_COUNT) || 0);
    if (quiet > 0) set("uQuiet", portrait ? 1.05 : 0.92, portrait ? 0.56 : 0.58, 0.86 * quiet);
    else set("uQuiet", (size.r * 0.95) / size.aspect, size.r * 0.42, 0.95 * you);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, count);
  }

  function tick(time) {
    frame = 0;
    if (!running) return;
    const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
    last = time;
    const target = scrolled();
    const gap = target - now;
    // Soften wheel steps, but never lag behind a jump such as the apply link.
    now = Math.abs(gap) > 1.5 || Math.abs(gap) < 0.0005 ? target : now + gap * (1 - Math.exp(-dt * 11));
    phase += dt * 0.55 * (1 - ramp(now, 1.14, 1.3));

    setBeats(now);
    draw(now);
    canvas.style.visibility = now >= 6.45 ? "hidden" : "visible";

    if (now !== target || now < 1.3) request();
    else last = 0;
  }

  function request() {
    if (!frame && running) frame = window.requestAnimationFrame(tick);
  }

  function start() {
    if (running || reduced.matches) return;
    if (!gl && !init()) {
      root.classList.remove("motion");
      return;
    }
    root.classList.add("motion");
    running = true;
    measure();
    now = scrolled();
    request();
  }

  function stop() {
    running = false;
    root.classList.remove("motion");
    beats.forEach((el) => el.removeAttribute("style"));
  }

  window.addEventListener("scroll", request, { passive: true });
  // Watch the canvas itself: its box can settle after the window does.
  new ResizeObserver(() => {
    if (!running) return;
    measure();
    draw(now);
    request();
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    request();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    // Phones drop the context under memory pressure. The page stays readable
    // without the animation, and the animation returns when the context does.
    event.preventDefault();
    gl = null;
    stop();
  });
  canvas.addEventListener("webglcontextrestored", start);
  reduced.addEventListener("change", () => (reduced.matches ? stop() : start()));

  start();
})();
