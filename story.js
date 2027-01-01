// One set of lines tells the whole story, from the first screen to the form:
// a current stops, one line leaves it and curls into an O, the camera flies
// through, the lines become ideas, a signal, a building, the O again, and
// finally a single line that leads into the application.
// Scroll position decides every scene; time only adds idle movement.
(() => {
  "use strict";

  const root = document.documentElement;
  const canvas = document.getElementById("field");
  const story = document.getElementById("story");
  const stage = document.getElementById("stage");
  const beats = Array.from(document.querySelectorAll(".beat"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!canvas || !story || !stage) return;

  const LENGTH = 13.5;
  const SEGMENTS = 180;

  // When each text is on screen, on the 0..LENGTH timeline.
  const BEATS = {
    crowd: [-1, 1.26],
    you: [1.34, 2.84],
    origin: [3.02, 4.2],
    ideas: [5.3, 6.05],
    pick: [6.15, 6.95],
    test: [7.1, 7.78],
    proof: [7.88, 8.65],
    build: [8.8, 10.0],
    team: [10.06, 10.72],
    company: [11.0, 11.65],
    diploma: [11.95, 12.5],
    able: [12.6, 99],
  };

  const VERTEX = `#version 300 es
  precision highp float;
  uniform vec2 uRes;
  uniform float uDpr, uAspect, uR, uCount, uHero, uPhase, uTime;
  uniform float uFlat, uLit, uCurl, uCrowd, uRing, uSpread, uFly, uDeep;
  uniform float uFrom, uTo, uMix, uOrder;
  uniform float uArrive, uPick, uOpen, uAmp, uTurn, uTilt, uLand;
  out float vSide, vHalf, vTail, vAlong, vId, vBase, vComet;
  out vec2 vNdc;
  const float SEG = ${SEGMENTS}.0;
  const float TAU = 6.2831853;

  float hash(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }

  vec3 current(float x, float y, float v) {
    float a = 1.0 - uFlat;
    y += a * (0.30 * sin(x * 1.15 + v * 2.6 + uPhase)
            + 0.15 * sin(x * 2.4 - v * 5.2 + uPhase * 1.4)
            + 0.05 * sin(x * 4.1 + v * 11.0 - uPhase * 0.7));
    float z = a * 0.85 * sin(x * 0.9 - v * 4.4 + uPhase * 0.8);
    return vec3(x, y, z);
  }

  // 0: the current, the line that leaves it, and the O it draws.
  vec3 opening(float t, float id, float v, out float tail) {
    tail = 0.0;
    float reach = uAspect * 1.5 + 0.4;
    if (id == uHero && uSpread < 1.0) {
      float len = TAU * uR;
      float s = t < 0.25 ? mix(-reach, 0.0, t / 0.25) : (t - 0.25) / 0.75 * len;
      tail = s < 0.0 ? 1.0 : 0.0;
      if (uCurl <= 0.0) return current(s, -uR, v);
      vec3 p = vec3(s, -uR, 0.0);
      if (s > 0.0) {
        float k = uCurl / uR;
        p.x = sin(k * s) / k;
        p.y = -uR + (1.0 - cos(k * s)) / k;
        p.z = sin(uCurl * 3.14159) * 1.5 * smoothstep(0.0, 1.0, s / len);
      }
      return p;
    }
    if (uRing > 0.5) {
      float a = t * TAU;
      float r = uR * (1.0 + (v - 0.5) * 0.2 * uSpread);
      return vec3(sin(a) * r, -cos(a) * r, -v * 30.0 * uDeep);
    }
    vec3 p = current(mix(-reach, reach, t), (v - 0.5) * 2.7, v);
    p.z -= uCurl * 0.6;
    return p;
  }

  // 2: every line is its own small idea, drifting in space.
  vec3 idea(float t, float id) {
    bool hero = id == uHero;
    float a = t * TAU;
    float h1 = hash(id), h2 = hash(id + 50.0), h3 = hash(id + 100.0), h4 = hash(id + 150.0);
    float corners = floor(3.0 + h4 * 5.0);
    float lobes = 1.0 + (0.16 + 0.3 * h2) * cos(a * corners);
    float girth = mix(0.09, 0.2, h3) * lobes;
    vec3 shape = vec3(cos(a), sin(a), 0.5 * sin(a * 2.0 + h1 * 6.0)) * girth;
    float spin = uTime * (0.3 + h2 * 0.5) + h1 * TAU;
    shape.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * shape.xz;
    float z = mix(-5.5, 1.2, h3);
    float far = (3.0 - z) / 3.0;
    vec3 at = vec3((h1 - 0.5) * 2.3 * uAspect * far, (h2 - 0.5) * 2.3 * far, z);
    at.xy += 0.05 * vec2(sin(uTime * 0.6 + h4 * 9.0), cos(uTime * 0.5 + h1 * 9.0));
    at.z -= uArrive * 9.0;
    if (hero) {
      vec3 big = vec3(cos(a), sin(a), 0.0) * uR * (1.0 + 0.045 * cos(a * 5.0 + uTime * 0.8));
      return mix(at + shape, big, uPick);
    }
    at.xy *= 1.0 + uPick * 0.5;
    at.z -= uPick * 2.5;
    return at + shape;
  }

  // 3: one flat signal that opens into a landscape of answers.
  vec3 signal(float t, float id, float v) {
    float x = mix(-1.0, 1.0, t) * (uAspect * 1.25 + uOpen * 2.2);
    float beat = mod(uTime * 0.9, 3.4) - 1.7;
    float d = (x / max(uAspect, 0.7) - beat) * 9.0;
    float blip = 0.16 * sin(d * 2.2) * exp(-d * d * 0.35);
    float y = mix(-0.36 + blip, mix(-1.02, 0.02, v), uOpen);
    float z = mix(0.0, mix(0.9, -4.5, v), uOpen);
    float hill = exp(-x * x * 0.55);
    float n = 0.5 + 0.5 * sin(x * 3.1 + v * 17.0 + uTime * 0.5);
    n *= 0.55 + 0.45 * sin(x * 7.3 - v * 29.0 - uTime * 0.7);
    n += 0.3 * sin(x * 13.0 + v * 41.0 + uTime);
    return vec3(x, y + uAmp * hill * max(n, 0.0) * 0.62, z);
  }

  // 4: every line is a floor. Seen from above, the building is the O.
  vec3 tower(float t, float v) {
    float a = t * TAU + 0.785398;
    float power = mix(9.0, 2.0, uTilt);
    float c = abs(cos(a)), s = abs(sin(a));
    float box = pow(pow(c, power) + pow(s, power), -1.0 / power);
    bool tall = uAspect < 0.8;
    float wide = tall ? uAspect * 0.46 : 0.36;
    float high = tall ? 1.02 : 1.62;
    float r = mix(wide * (1.0 - 0.38 * v) * box, uR * (1.0 + (v - 0.5) * 0.2), uTilt);
    float y = (v - 0.5) * mix(high, 0.01, uTilt);
    float q = a + (v * 1.25 + uTurn) * (1.0 - uTilt);
    vec3 p = vec3(cos(q) * r, y, sin(q) * r);
    float lean = mix(0.34, 1.570796, uTilt);
    p.yz = vec2(p.y * cos(lean) - p.z * sin(lean), p.y * sin(lean) + p.z * cos(lean));
    p.xy += (1.0 - uTilt) * (tall ? vec2(0.0, -0.34) : vec2(uAspect * 0.45, 0.0));
    return p;
  }

  // 5: the identical lines return, then only one is left.
  vec3 rows(float t, float id, float v) {
    float reach = uAspect * 1.5 + 0.4;
    float y = (v - 0.5) * 2.7;
    if (id == uHero) y = mix(y, -0.82, uLand);
    return vec3(mix(-reach, reach, t), y, 0.0);
  }

  vec3 scene(float k, float t, float id, float v, out float tail) {
    tail = 0.0;
    if (k < 1.0) return opening(t, id, v, tail);
    if (k < 2.5) return idea(t, id);
    if (k < 3.5) return signal(t, id, v);
    if (k < 4.5) return tower(t, v);
    return rows(t, id, v);
  }

  // Lines change scene one after another: by order of height, or scattered.
  float turnOf(float id, float v) {
    float wait = mix(hash(id + 7.0), v, uOrder);
    float m = clamp(uMix * 1.8 - wait * 0.8, 0.0, 1.0);
    return m * m * (3.0 - 2.0 * m);
  }

  vec3 place(float t, float id, float v, float m, out float tail) {
    float other;
    vec3 p = scene(uFrom, t, id, v, tail);
    return m > 0.0 ? mix(p, scene(uTo, t, id, v, other), m) : p;
  }

  vec4 project(vec3 p) {
    float roll = uFly * 0.7;
    p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy;
    return vec4(p.x * 3.0 / uAspect, p.y * 3.0, 0.0, 3.0 - uFly * 31.0 - p.z);
  }

  // x: steady brightness, y: brightness of the light running along the line.
  vec2 light(float k, float id, float w) {
    float h = hash(id + 9.0);
    if (k < 1.0) {
      if (uRing > 0.5) {
        float fog = mix(1.0, exp(-max(w, 0.0) * 0.075) * 1.7, smoothstep(0.0, 0.12, uFly));
        return vec2(0.2 + 0.5 * h, 0.5) * uSpread * fog;
      }
      return vec2(0.2 + 0.14 * h + uFlat * 0.2, 0.8 * (1.0 - uFlat)) * uCrowd;
    }
    if (k < 2.5) return vec2(1.0 * exp(-max(w - 2.6, 0.0) * 0.2) * (1.0 - uPick * 0.9), 0.0);
    if (k < 3.5) return vec2(mix(0.3, (0.3 + 0.5 * h) * exp(-max(w - 2.4, 0.0) * 0.2), uOpen), 0.5 * uOpen);
    if (k < 4.5) return vec2(0.26 + 0.44 * h, 0.55);
    return vec2(0.34 + 0.14 * h, 0.0) * uCrowd;
  }

  void main() {
    float t = float(gl_VertexID / 2) / SEG;
    float side = float(gl_VertexID % 2) * 2.0 - 1.0;
    float id = float(gl_InstanceID);
    float v = (id + 0.5) / uCount;
    float m = turnOf(id, v);
    float tail, unused;
    vec4 here = project(place(t, id, v, m, tail));
    vec4 next = project(place(t + 0.5 / SEG, id, v, m, unused));
    vec4 prev = project(place(t - 0.5 / SEG, id, v, m, unused));

    float w = max(here.w, 0.02);
    vec2 dir = (next.xy / max(next.w, 0.02) - prev.xy / max(prev.w, 0.02)) * uRes;
    dir = length(dir) > 0.0001 ? normalize(dir) : vec2(1.0, 0.0);
    vec2 normal = vec2(-dir.y, dir.x);

    float thin = mix(1.1, 2.4, smoothstep(0.0, 0.12, uFly));
    if (uFrom > 1.5 && uFrom < 2.5) thin = mix(2.2, thin, m);
    float width = id == uHero ? mix(thin, 5.0, uLit) : thin;
    width *= uDpr * clamp(3.0 / w, 0.6, 7.0);
    vHalf = width * 0.5;
    vSide = side * (vHalf + 1.0);
    gl_Position = vec4(here.xy + normal * vSide * 2.0 / uRes * here.w, 0.0, here.w);

    vec2 glow = mix(light(uFrom, id, here.w), light(uTo, id, here.w), m);
    vBase = id == uHero ? mix(glow.x, 1.0, uLit) : glow.x;
    vComet = glow.y;
    vTail = tail;
    vAlong = t;
    vId = id;
    vNdc = here.xy / w;
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform float uPhase, uTime, uTail, uFade, uRing;
  uniform vec3 uQuiet;
  uniform vec2 uQuietAt;
  in float vSide, vHalf, vTail, vAlong, vId, vBase, vComet;
  in vec2 vNdc;
  out vec4 color;

  float hash(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }

  void main() {
    float edge = clamp(vHalf + 0.5 - abs(vSide), 0.0, 1.0);
    float laps = uRing > 0.5 ? 1.0 : 1.3;
    float run = uRing > 0.5 ? uTime * 0.16 : uPhase * 0.35;
    float a = vBase + vComet * pow(fract(vAlong * laps - run + hash(vId)), 14.0);
    a *= 1.0 - uTail * step(0.5, vTail);
    // Keep the lines quiet behind the words.
    vec2 q = (vNdc - uQuietAt) / max(uQuiet.xy, vec2(0.001));
    a *= 1.0 - uQuiet.z * exp(-dot(q, q) * dot(q, q));
    color = vec4(clamp(a * edge * uFade, 0.0, 1.0));
  }`;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const linear = (v, from, to) => clamp((v - from) / (to - from), 0, 1);
  const ramp = (v, from, to) => {
    const t = linear(v, from, to);
    return t * t * (3 - 2 * t);
  };

  let gl = null;
  let uniforms = {};
  let count = 220;
  let size = { aspect: 1, dpr: 1, r: 0.7, hero: 0 };
  let now = 0;
  let phase = 0;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let running = false;
  let visible = true;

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
      gl = null;
      return false;
    }
  }

  function measure() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const aspect = w / h;
    const r = Math.min(0.76, aspect * 0.84);
    count = w < 700 ? 150 : 220;
    size = { aspect, dpr, r, hero: clamp(Math.round((0.5 - r / 2.7) * count - 0.5), 0, count - 1) };
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    stage.style.setProperty("--r", `${(r * h) / 2}px`);
  }

  function scrolled() {
    const travel = story.offsetHeight - stage.offsetHeight;
    return clamp(-story.getBoundingClientRect().top / travel, 0, 1) * LENGTH;
  }

  function set(name, ...values) {
    const at = uniforms[name];
    if (at !== undefined) gl[`uniform${values.length}f`](at, ...values);
  }

  function setBeats(t) {
    beats.forEach((el) => {
      const name = el.dataset.beat;
      const [from, to] = BEATS[name];
      const shown = Math.min(ramp(t, from, from + 0.1), 1 - ramp(t, to - 0.1, to));
      const along = linear(t, Math.max(from, 0), Math.min(to, LENGTH));
      el.style.opacity = shown.toFixed(3);
      el.style.visibility = shown > 0.001 ? "visible" : "hidden";
      el.style.transform = `scale(${(1 + along * 0.05).toFixed(4)})`;
      // This word goes up together with the building.
      if (name === "build") {
        el.firstElementChild.style.clipPath = `inset(${(100 - ramp(t, 8.8, 9.25) * 108).toFixed(1)}% -5% -12% -5%)`;
      }
    });
  }

  // The dark patch behind words: radius x, radius y, strength, center.
  function quietFor(t, tall) {
    if (t < 1.35) return [tall ? 1.05 : 0.92, tall ? 0.56 : 0.58, 0.86 * (1 - ramp(t, 1.2, 1.35))];
    if (t < 3) {
      const held = ramp(t, 1.3, 1.42) * (1 - ramp(t, 2.3, 2.68));
      return [(size.r * 0.95) / size.aspect, size.r * 0.42, 0.95 * held];
    }
    if (t < 7) return [tall ? 1.1 : 0.72, 0.34, 0.9 * ramp(t, 5.1, 5.35)];
    if (t > 8.65 && t < 10.4) {
      const held = 0.94 * ramp(t, 8.65, 8.85) * (1 - ramp(t, 9.9, 10.3));
      return tall ? [1.3, 0.24, held, 0, 0.62] : [0.66, 0.5, held, -0.58, 0];
    }
    return [tall ? 1.15 : 0.95, tall ? 0.5 : 0.52, 0.9 * ramp(t, 11.75, 12) * (1 - ramp(t, 12.9, 13.2))];
  }

  function draw(t) {
    let from = 0;
    let to = 0;
    let mix = 0;
    if (t >= 11.6) [from, to, mix] = [4, 5, linear(t, 11.6, 12.15)];
    else if (t >= 8.65) [from, to, mix] = [3, 4, linear(t, 8.65, 9.9)];
    else if (t >= 6.9) [from, to, mix] = [2, 3, linear(t, 6.9, 7.3)];
    else if (t >= 5.15) from = to = 2;

    const opening = t < 5.15;
    gl.clear(gl.COLOR_BUFFER_BIT);
    set("uRes", canvas.width, canvas.height);
    set("uDpr", size.dpr);
    set("uAspect", size.aspect);
    set("uR", size.r);
    set("uCount", count);
    set("uHero", size.hero);
    set("uPhase", phase);
    set("uTime", clock);
    set("uFrom", from);
    set("uTo", to);
    set("uMix", mix);
    set("uOrder", from === 3 ? 1 : 0);

    set("uFlat", ramp(t, 1.2, 1.46));
    set("uCurl", ramp(t, 1.75, 2.78));
    set("uRing", t > 2.7 ? 1 : 0);
    set("uTail", ramp(t, 2.6, 2.9));
    set("uSpread", ramp(t, 2.9, 3.35));
    set("uFly", opening ? Math.pow(linear(t, 4.15, 5.3), 1.7) : 0);
    set("uDeep", ramp(t, 4.1, 4.7));
    set("uCrowd", t < 6 ? 1 - ramp(t, 2.05, 2.68) : 1 - ramp(t, 12.5, 12.95));
    set("uFade", opening ? 1 - ramp(t, 4.85, 5.15) : ramp(t, 5.15, 5.45));

    set("uArrive", Math.pow(1 - linear(t, 5.15, 6.05), 2));
    set("uPick", ramp(t, 6.0, 6.6));
    set("uOpen", ramp(t, 7.72, 8.3));
    set("uAmp", ramp(t, 7.85, 8.5));
    set("uTurn", t * 0.55 + clock * 0.12);
    set("uTilt", ramp(t, 10.55, 11.15));
    set("uLand", ramp(t, 12.75, 13.3));
    set(
      "uLit",
      ramp(t, 1.5, 1.78) * (1 - ramp(t, 3.0, 3.35)) +
        ramp(t, 6.0, 6.4) * (1 - ramp(t, 7.8, 8.2)) +
        ramp(t, 12.4, 12.7)
    );
    const [qw, qh, strength, qx = 0, qy = 0] = quietFor(t, size.aspect < 0.8);
    set("uQuietAt", qx, qy);
    set("uQuiet", qw, qh, strength);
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
    now = Math.abs(gap) > 2 || Math.abs(gap) < 0.0005 ? target : now + gap * (1 - Math.exp(-dt * 11));
    clock += dt;
    phase += dt * 0.55 * (now > 2.7 ? 1 : 1 - ramp(now, 1.14, 1.3));
    setBeats(now);
    draw(now);
    request();
  }

  function request() {
    if (!frame && running && visible) frame = window.requestAnimationFrame(tick);
  }

  function start() {
    if (running || reduced.matches) return;
    if (!gl && !init()) {
      root.classList.remove("motion");
      return;
    }
    root.classList.add("motion");
    running = true;
    last = 0;
    measure();
    now = scrolled();
    request();
  }

  function stop() {
    running = false;
    root.classList.remove("motion");
    beats.forEach((el) => {
      el.removeAttribute("style");
      if (el.firstElementChild) el.firstElementChild.removeAttribute("style");
    });
  }

  // Watch the canvas itself: its box can settle after the window does.
  new ResizeObserver(() => {
    if (!running) return;
    measure();
    draw(now);
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    request();
  }).observe(stage);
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
