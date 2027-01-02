// One set of lines tells the whole story, from the first screen to the form:
// a current turns into a crowd walking the same road (school, study, work), one
// of them lights up, the crowd straightens, and that one line leaves and curls into an O, the camera flies through, the lines become ideas, a signal, a building, the O again, and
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

  // The road is its own stretch of scroll. While it lasts, the rest of the
  // timeline stands still at ROAD_AT.
  const ROAD_AT = 1.2;
  const ROAD = 3.6;
  const LENGTH = 13.5;
  // After the team has built, the finished O opens into the road out: through a
  // venture programme, joined by investors, and closed into the O again.
  const PATH_AT = 11.15;
  const PATH = 2.9;
  const SEGMENTS = 240;

  // When each text is on screen: on the road, 0..ROAD.
  const STOPS = {
    school: [0.4, 1.04],
    study: [1.34, 1.94],
    work: [2.3, 2.9],
  };

  // On the way out, 0..PATH.
  const WAY = {
    product: [0.5, 1.02],
    venture: [1.14, 1.66],
    investors: [1.8, 2.3],
  };

  // And on the 0..LENGTH timeline.
  const BEATS = {
    crowd: [-1, 1.2],
    you: [1.34, 2.84],
    origin: [3.02, 4.2],
    ideas: [5.3, 6.05],
    pick: [6.15, 6.95],
    test: [7.1, 7.78],
    proof: [7.88, 8.65],
    build: [8.8, 10.0],
    team: [10.06, 10.72],
    company: [11.2, 11.72],
    diploma: [11.95, 12.5],
    able: [12.6, 99],
  };

  // Everyone on the road is one line. The walk is drawn here once: three
  // people (pupil, student, worker), FRAMES poses each, SEGMENTS + 1 points of
  // x, y, z, pen down (1) or up (0). Ground is y = 0 and a grown-up is 1 tall.
  const FRAMES = 16;
  const PEOPLE = [
    { thigh: 0.19, shin: 0.18, body: 0.74, head: 0.084, girth: 0.9, lean: 0.03, stride: 0.5 },
    { thigh: 0.25, shin: 0.245, body: 1, head: 0.068, girth: 1, lean: 0.02, stride: 0.4 },
    { thigh: 0.25, shin: 0.245, body: 1, head: 0.068, girth: 1.06, lean: 0.11, stride: 0.42 },
  ];

  function smooth(points) {
    const path = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
      for (let k = 0; k < 12; k += 1) {
        const t = k / 12;
        path.push(
          [0, 1].map(
            (n) =>
              0.5 *
              (2 * b[n] +
                (c[n] - a[n]) * t +
                (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
                (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t)
          )
        );
      }
    }
    path.push(points[points.length - 1]);
    return path;
  }

  // Spread exactly `total` points evenly along a path, pen up at both ends.
  function stroke(path, total, z) {
    const far = [0];
    for (let i = 1; i < path.length; i += 1) {
      far.push(far[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    }
    const points = [];
    let i = 1;
    for (let k = 0; k < total - 2; k += 1) {
      const want = (far[far.length - 1] * k) / (total - 3);
      while (i < path.length - 1 && far[i] < want) i += 1;
      const part = clamp((want - far[i - 1]) / (far[i] - far[i - 1] || 1), 0, 1);
      points.push([0, 1].map((n) => path[i - 1][n] + (path[i][n] - path[i - 1][n]) * part).concat(z, 1));
    }
    const first = points[0];
    const final = points[points.length - 1];
    return [[first[0], first[1], z, 0], ...points, [final[0], final[1], z, 0]];
  }

  function inside([x, y], shape) {
    let odd = false;
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i, i += 1) {
      const [a, b] = [shape[i], shape[j]];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd;
    }
    return odd;
  }

  function pose(kind, phase) {
    const who = PEOPLE[kind];
    const g = who.girth;
    const go = (from, angle, d) => [from[0] + Math.sin(angle) * d, from[1] - Math.cos(angle) * d];
    const off = (from, angle, d) => [from[0] + Math.cos(angle) * d, from[1] + Math.sin(angle) * d];
    const soles = [];

    const leg = (p, start, end) => {
      const thigh = who.stride * Math.sin(p) + 0.05;
      const shin = thigh - 0.1 - 0.95 * Math.pow(Math.max(0, Math.cos(p + 0.45)), 2);
      const knee = go([0, 0], thigh, who.thigh);
      const ankle = go(knee, shin, who.shin);
      const pitch = 0.32 * Math.pow(Math.max(0, Math.cos(p - 1.5)), 4) - 0.95 * Math.pow(Math.max(0, Math.cos(p + 1.15)), 3);
      const foot = (x, y) => [
        ankle[0] + Math.cos(pitch) * x - Math.sin(pitch) * y,
        ankle[1] + Math.sin(pitch) * x + Math.cos(pitch) * y,
      ];
      const k = (thigh + shin) / 2;
      const heel = foot(-0.034, -0.036);
      const toe = foot(0.108, -0.036);
      soles.push(heel[1], toe[1]);
      const top = [start, off(go([0, 0], thigh, who.thigh * 0.5), thigh, -0.064 * g)];
      // The pupil wears shorts: the line crosses the leg at the hem and returns.
      const hem = go([0, 0], thigh, who.thigh * 0.86);
      const shorts = kind === 0 ? [off(hem, thigh, -0.064 * g), off(hem, thigh, 0.066 * g), off(hem, thigh, -0.04 * g)] : [];
      const rest = [
        off(knee, k, -0.04 * g),
        off(go(knee, shin, who.shin * 0.35), shin, -0.046 * g),
        off(ankle, shin, -0.024 * g),
        heel,
        foot(0.03, -0.036),
        toe,
        foot(0.1, -0.008),
        foot(0.036, 0.014),
        off(ankle, shin, 0.024 * g),
        off(go(knee, shin, who.shin * 0.35), shin, 0.032 * g),
        off(knee, k, 0.042 * g),
        off(go([0, 0], thigh, who.thigh * 0.5), thigh, 0.058 * g),
        end,
      ];
      return kind === 0 ? [...smooth([...top, shorts[0]]), shorts[1], ...smooth([shorts[2], ...rest])] : smooth([...top, ...rest]);
    };

    const body = (x, y) => {
      const [u, v] = [x * who.body * g, y * who.body];
      return [u * Math.cos(who.lean) + v * Math.sin(who.lean), v * Math.cos(who.lean) - u * Math.sin(who.lean)];
    };
    const neck = body(0.005, 0.34);
    const bow = kind === 2 ? 0.22 : 0;
    const head = (x, y) => {
      const [u, v] = [x * who.head, (y + 1.2) * who.head];
      return [neck[0] + u * Math.cos(bow) + v * Math.sin(bow), neck[1] + v * Math.cos(bow) - u * Math.sin(bow)];
    };

    const shoulder = body(0, 0.285);
    const arm = (p, hold) => {
      const upper = (hold ? 0.14 : 0.5) * Math.sin(p) - (hold ? 0.02 : 0.06);
      const lower = upper + (hold ? 0.1 : 0.34 + 0.22 * Math.sin(p));
      const elbow = go(shoulder, upper, 0.155 * who.body);
      const wrist = go(elbow, lower, 0.14 * who.body);
      const hand = go(wrist, lower, 0.055 * who.body);
      return {
        hand,
        path: smooth([
          off(shoulder, upper, -0.034 * g),
          off(elbow, upper, -0.027 * g),
          off(wrist, lower, -0.018),
          off(hand, lower, -0.012),
          off(hand, lower, 0.014),
          off(wrist, lower, 0.02),
          off(elbow, lower, 0.026 * g),
          off(shoulder, upper, 0.034 * g),
        ]),
      };
    };

    const back = body(-0.082, 0);
    const front = body(0.068, 0);
    const crotch = [0, -0.055];
    const near = arm(phase + Math.PI, kind === 2);
    const face = [head(0.2, -1.25), head(0.3, -0.95), head(0.72, -0.98), head(0.86, -0.62), head(0.84, -0.38), head(1.16, -0.2), head(0.9, 0.12)];
    const nape = [head(-0.78, -0.35), head(-0.55, -0.8), body(-0.036, 0.345)];

    let skull;
    if (kind === 1) {
      // A graduation cap, its tassel hanging in front.
      const board = [head(1.75, 0.86), head(0.25, 1.2), head(-1.6, 0.9), head(-0.1, 0.52), head(1.75, 0.86)];
      const swing = 0.14 * Math.sin(phase * 2);
      skull = [
        ...smooth([...face, head(0.9, 0.4)]),
        head(0.86, 0.72),
        ...board,
        head(1.6 + swing, -0.05),
        head(1.75, 0.86),
        head(-0.1, 0.52),
        head(-0.95, 0.72),
        ...smooth([head(-0.95, 0.3), ...nape]),
      ];
    } else if (kind === 0) {
      skull = [
        ...smooth([...face, head(0.95, 0.4)]),
        ...smooth([head(0.95, 0.4), head(0.45, 0.42), head(0.02, 0.22), head(-0.12, -0.22), head(-0.5, -0.5)]),
        ...smooth([head(-0.12, -0.22), head(0.02, 0.22), head(0.45, 0.42), head(1.0, 0.42), head(1.12, 0.66), head(0.7, 1.0), head(0.1, 1.16), head(-0.55, 1.0), head(-0.96, 0.52), head(-1.0, 0.05), ...nape]),
      ];
    } else {
      skull = [
        ...smooth([...face, head(0.9, 0.5)]),
        ...smooth([head(0.9, 0.5), head(0.35, 0.5), head(0, 0.1), head(-0.2, -0.3)]),
        ...smooth([head(0, 0.1), head(0.35, 0.5), head(0.96, 0.56), head(0.9, 0.86), head(0.3, 1.14), head(-0.4, 1.06), head(-0.92, 0.6), head(-1.0, 0.1), ...nape]),
      ];
    }

    let extra;
    if (kind === 0) {
      // A school bag that bounces a little.
      const b = 0.008 * Math.sin(phase * 2);
      extra = smooth([
        body(-0.07, 0.3), body(-0.13, 0.335 + b), body(-0.23, 0.31 + b), body(-0.265, 0.2 + b), body(-0.26, 0.06 + b),
        body(-0.2, 0.02 + b), body(-0.1, 0.03 + b), body(-0.078, 0.08), body(-0.084, 0.2), body(-0.06, 0.3), body(0.0, 0.325), body(0.05, 0.27), body(0.04, 0.16), body(-0.06, 0.07),
      ]);
    } else if (kind === 1) {
      // The gown swings with the step.
      const s = 0.03 * Math.sin(phase * 2);
      extra = smooth([
        body(-0.045, 0.335), body(-0.1, 0.25), body(-0.12, 0.05), body(-0.17 + s, -0.16), body(-0.235 + s, -0.33),
        body(-0.13 + s, -0.3), body(-0.03 + s, -0.34), body(0.08 + s, -0.3), body(0.19 + s, -0.33),
        body(0.135 + s, -0.14), body(0.1, 0.06), body(0.085, 0.24), body(0.03, 0.33),
      ]);
    } else {
      // A briefcase in the near hand.
      const [x, y] = near.hand;
      const t = 0.1 * Math.sin(phase + Math.PI);
      const at = (u, v) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)];
      extra = [
        at(-0.035, -0.035), at(-0.035, 0), at(0.035, 0), at(0.035, -0.035), at(0.13, -0.035), at(0.13, -0.19),
        at(-0.13, -0.19), at(-0.13, -0.035), at(0.13, -0.035), at(0.13, -0.095), at(-0.13, -0.095),
      ];
    }

    const parts = {
      back: stroke(smooth([body(-0.036, 0.345), body(-0.088, 0.28), body(-0.085, 0.18), body(-0.066, 0.09), back]), 16, 0),
      farLeg: stroke(leg(phase + Math.PI, back, crotch), 42, -0.015),
      nearLeg: stroke(leg(phase, crotch, front), 42, 0.015),
      front: stroke([back, ...smooth([front, body(0.07, 0.1), body(0.088, 0.22), body(0.06, 0.3), head(0.2, -1.25)])], 14, 0),
      skull: stroke(skull, 46, 0),
      nearArm: stroke(near.path, 24, 0.025),
      farArm: stroke(arm(phase, false).path, 20, -0.02),
      extra: stroke(extra, 37, kind === 2 ? 0.03 : 0.01),
    };

    // Lift the pen wherever a nearer part of the body is in front.
    const trunk = [...parts.back, ...parts.front];
    const hide = (name, ...covers) => {
      parts[name].forEach((point) => {
        if (covers.some((shape) => inside(point, shape))) point[3] = 0;
      });
    };
    const bag = kind === 2 ? parts.extra : [];
    const gown = kind === 1 ? parts.extra : [];
    hide("farArm", trunk, parts.nearLeg, parts.nearArm, gown, bag, parts.skull);
    hide("farLeg", parts.nearLeg, gown, bag, parts.nearArm);
    hide("nearLeg", gown, bag, parts.nearArm);
    hide("back", gown, parts.nearArm);
    hide("front", gown, parts.nearArm);
    if (kind !== 2) hide("extra", parts.nearArm);
    else hide("nearArm", bag);
    const line = Object.values(parts).flat();
    const ground = Math.min(...soles);
    line.forEach((point) => {
      point[1] -= ground;
    });
    return line.flat();
  }

  function drawPeople() {
    const poses = PEOPLE.flatMap((_, kind) =>
      Array.from({ length: FRAMES }, (_, i) => pose(kind, (i / FRAMES) * Math.PI * 2)).flat()
    );
    if (poses.length !== PEOPLE.length * FRAMES * (SEGMENTS + 1) * 4) throw new Error("A pose has the wrong number of points");
    return new Float32Array(poses);
  }

  const VERTEX = `#version 300 es
  precision highp float;
  uniform vec2 uRes;
  uniform float uDpr, uAspect, uR, uCount, uHero, uPhase, uTime;
  uniform float uFlat, uLit, uCurl, uCrowd, uRing, uSpread, uFly, uDeep;
  uniform float uFrom, uTo, uMix, uOrder;
  uniform float uFocus, uBlur;
  uniform vec2 uLook;
  uniform highp sampler2D uPeople;
  uniform float uWho, uFog;
  // The camera over the crowd: turn, height angle, distance, row in focus.
  uniform vec4 uCam;
  uniform float uArrive, uPick, uOpen, uAmp, uTurn, uTilt;
  uniform float uWay;
  out float vSide, vHalf, vSoft, vTail, vAlong, vBase, vComet;
  flat out float vStart;
  out vec2 vNdc;
  const float SEG = ${SEGMENTS}.0;
  const float TAU = 6.2831853;
  const int FRAMES = ${FRAMES};

  float hash(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }

  vec3 current(float x, float y, float v) {
    float a = 1.0 - uFlat;
    y += a * (0.30 * sin(x * 1.15 + v * 2.6 + uPhase)
            + 0.15 * sin(x * 2.4 - v * 5.2 + uPhase * 1.4)
            + 0.05 * sin(x * 4.1 + v * 11.0 - uPhase * 0.7));
    float z = a * 1.15 * sin(x * 0.9 - v * 4.4 + uPhase * 0.8);
    return vec3(x, y, z);
  }

  // How much light the current point catches. Each scene sets it.
  float gShade = 1.0;
  // Where the point is along its line, for the light that runs on it.
  float gAlong = 0.0;

  // The O has volume: its lines wind around it like strands of a cable,
  // evenly lit all the way round, with the far strands in shadow.
  vec2 winding(float a, float v) {
    float turn = v * TAU + a * 3.0 + uTime * 0.3;
    float front = 0.5 + 0.5 * sin(turn + 0.5);
    float key = 0.5 + 0.5 * cos(a - 3.9);
    gShade = (0.08 + front * front * front) * (0.78 + 0.3 * key);
    return vec2(cos(turn), sin(turn)) * uR * 0.125;
  }

  // The empty road: lines lie on the ground and run off into the dark. Those
  // next to the one lit line catch its light.
  vec3 ground(float x, float y, float v) {
    float z = mix(0.85, -11.0, v);
    gShade = 0.4 + 2.4 * exp(-z * z * 2.2);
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
      vec2 cable = winding(a, v) * uSpread;
      gShade = mix(gShade, 1.0, smoothstep(0.0, 0.12, uFly));
      float r = uR + cable.x;
      return vec3(sin(a) * r, -cos(a) * r, cable.y - v * 30.0 * uDeep);
    }
    vec3 p = current(mix(-reach, reach, t), (v - 0.5) * 2.7, v);
    if (uFlat > 0.5) return ground(p.x * 2.5, -uR, v);
    p.z -= uCurl * 0.6;
    // A few lines pass right in front of the lens.
    p.z += (1.0 - uFlat) * step(0.93, hash(id + 3.0)) * 1.3;
    return p;
  }

  // 1: the road everyone takes. Every line is a person; all of them walk in
  // step and turn from pupils into students into workers, row after row.
  vec4 figure(int kind, float f, float frame) {
    int i = min(int(f), int(SEG) - 1);
    int a = int(frame) % FRAMES, b = (a + 1) % FRAMES;
    vec4 one = mix(texelFetch(uPeople, ivec2(i, kind * FRAMES + a), 0), texelFetch(uPeople, ivec2(i + 1, kind * FRAMES + a), 0), f - float(i));
    vec4 two = mix(texelFetch(uPeople, ivec2(i, kind * FRAMES + b), 0), texelFetch(uPeople, ivec2(i + 1, kind * FRAMES + b), 0), f - float(i));
    return mix(one, two, fract(frame));
  }

  // Every sixth line stays on the ground and marks the lanes.
  bool isLane(float id) { return mod(id, 6.0) > 4.5; }

  const float LANES = 10.0;
  float acrossLane() { return floor(floor(uCount / 6.0) * 5.0 / LANES); }

  // The line that will leave walks in the middle of the crowd, so it trades
  // places with whoever is there.
  float seatOf(float id) {
    float middle = 3.0 * acrossLane() + floor(acrossLane() * 0.5);
    float seat = floor(middle / 5.0) * 6.0 + mod(middle, 5.0);
    return id == uHero ? seat : id == seat ? uHero : id;
  }

  vec3 road(float t, float id) {
    float across = acrossLane();
    id = seatOf(id);

    vec3 p;
    if (isLane(id)) {
      float lane = floor(id / 6.0) / floor(uCount / 6.0) * LANES;
      p = vec3(mix(-13.0, 13.0, t), 0.0, 0.5 - lane);
      gAlong = -t * 1.6;
      gShade = 1.0;
    } else {
      float n = floor(id / 6.0) * 5.0 + mod(id, 6.0);
      float lane = floor(n / across);
      float column = mod(n, across) - floor(across * 0.5);
      int kind = int(uWho);
      float turn = clamp(fract(uWho) * 1.7 - 0.7 * (lane / LANES * 0.6 + 0.4 * (column / across + 0.5)), 0.0, 1.0);
      turn = turn * turn * (3.0 - 2.0 * turn);
      float f = clamp(t, 0.0, 1.0) * SEG;
      float frame = fract(uTime * 0.82) * float(FRAMES);
      vec4 q = figure(kind, f, frame);
      if (turn > 0.0) q = mix(q, figure(kind + 1, f, frame), turn);
      p = vec3(q.x + column * 0.8 + fract(lane * 0.382) * 0.8, q.y, q.z - lane);
      gAlong = t;
      gShade = q.w * (1.0 + 5.0 * turn * (1.0 - turn));
    }
    p = (p - vec3(0.0, 0.46, uCam.w)) * 1.22;
    p.xz = vec2(p.x * cos(uCam.x) + p.z * sin(uCam.x), p.z * cos(uCam.x) - p.x * sin(uCam.x));
    p.yz = vec2(p.y * cos(uCam.y) - p.z * sin(uCam.y), p.y * sin(uCam.y) + p.z * cos(uCam.y));
    p.y -= 0.27 * (3.0 + uCam.z) / 3.0;
    p.z -= uCam.z;
    return p;
  }

  // 2: every line is its own small idea, drifting in space.
  vec3 idea(float t, float id) {
    bool hero = id == uHero;
    float a = t * TAU;
    float h1 = hash(id), h2 = hash(id + 50.0), h3 = hash(id + 100.0), h4 = hash(id + 150.0);
    float corners = floor(3.0 + h4 * 5.0);
    float lobes = 1.0 + (0.1 + 0.2 * h2) * cos(a * corners);
    float girth = mix(0.08, 0.17, h1) * lobes;
    vec3 shape = vec3(cos(a), sin(a), 0.5 * sin(a * 2.0 + h1 * 6.0)) * girth;
    float spin = uTime * (0.3 + h2 * 0.5) + h1 * TAU;
    shape.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * shape.xz;
    float z = mix(-10.0, 1.1, h3);
    gShade = hero ? 1.0 : mix(0.45, 1.25, step(0.62, hash(id + 200.0)));
    float far = (3.0 - z) / 3.0;
    vec3 at = vec3((h1 - 0.5) * 2.3 * uAspect * far, (h2 - 0.5) * 2.3 * far, z);
    at.xy += 0.05 * vec2(sin(uTime * 0.6 + h4 * 9.0), cos(uTime * 0.5 + h1 * 9.0));
    at.z -= uArrive * 5.0;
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
    float hill = exp(-x * x * 0.4);
    float n = 0.5 + 0.5 * sin(x * 3.1 + v * 17.0 + uTime * 0.5);
    n *= 0.55 + 0.45 * sin(x * 7.3 - v * 29.0 - uTime * 0.7);
    n += 0.3 * sin(x * 13.0 + v * 41.0 + uTime);
    // Peaks catch the light, valleys stay dark.
    float rise = hill * max(n, 0.0);
    gShade = mix(1.0, 0.34 + 1.1 * smoothstep(0.1, 1.0, rise), uAmp);
    return vec3(x, y + uAmp * rise * (uAspect < 0.8 ? 0.42 : uAspect > 1.9 ? 0.34 : 0.46), z);
  }

  // 4: every line is a floor. Seen from above, the building is the O.
  vec3 tower(float t, float v) {
    float a = t * TAU + 0.785398;
    float power = mix(9.0, 2.0, uTilt);
    float c = abs(cos(a)), s = abs(sin(a));
    float box = pow(pow(c, power) + pow(s, power), -1.0 / power);
    bool tall = uAspect < 0.8;
    float wide = tall ? uAspect * 0.48 : 0.42;
    float high = tall ? 1.02 : 1.46;
    vec2 cable = winding(a, v);
    float r = mix(wide * (1.0 - 0.38 * v) * box, uR + cable.x, uTilt);
    float y = mix((v - 0.5) * high, cable.y, uTilt);
    float q = a + (v * 1.25 + uTurn) * (1.0 - uTilt);
    // Flat faces: one in the light, one in half shadow, the far ones dark.
    vec2 face = c > s ? vec2(sign(cos(a)), 0.0) : vec2(0.0, sign(sin(a)));
    float twist = q - a;
    face = vec2(face.x * cos(twist) - face.y * sin(twist), face.x * sin(twist) + face.y * cos(twist));
    float facing = dot(face, vec2(-0.6, 0.8));
    gShade = mix(0.3 + 0.75 * smoothstep(-0.1, 1.0, facing), gShade, uTilt);
    vec3 p = vec3(cos(q) * r, y, sin(q) * r);
    float lean = mix(0.34, 1.570796, uTilt);
    p.yz = vec2(p.y * cos(lean) - p.z * sin(lean), p.y * sin(lean) + p.z * cos(lean));
    p.xy += (1.0 - uTilt) * (tall ? vec2(0.0, -0.34) : vec2(uAspect * 0.45, 0.0));
    return p;
  }

  // The finished O, exactly as the tower leaves it.
  vec3 circle(float t, float v) {
    float a = t * TAU + 0.785398;
    vec2 cable = winding(a, v);
    float r = uR + cable.x;
    return vec3(cos(a) * r, -sin(a) * r, cable.y);
  }

  // 6: the way out. The O opens into a road running into the distance. The
  // lines draw together into one product, pass through a ring, the programme,
  // are joined by lines that arrive from both sides, and close into the O again.
  vec3 way(float t, float id, float v) {
    float open = smoothstep(0.0, 0.42, uWay);
    float close = smoothstep(2.42, 2.9, uWay);
    float one = smoothstep(0.42, 1.0, uWay);
    float ring = smoothstep(1.06, 1.2, uWay) * (1.0 - smoothstep(1.62, 1.8, uWay));
    float join = smoothstep(1.74, 2.1, uWay);
    float h = hash(id + 21.0);

    // Every ninth line draws the ring; every fifth of the rest comes to join.
    float kind = mod(id, 9.0);
    bool hoop = kind < 0.5;
    bool guest = !hoop && mod(kind, 5.0) < 0.5;

    float side = h < 0.5 ? -1.0 : 1.0;
    float lane = (v - 0.5) * 2.0;
    // Seen from the side, like the opening: one cable of lines running across,
    // drawn tight once it is the product.
    float reach = uAspect * 1.5 + 0.4;
    float thick = mix(0.62, 0.2, one) * mix(1.0, 0.8, join);
    float run = t * 9.0 + uTime * 0.6;
    float x = mix(-reach, reach, t);
    float wave = 0.05 * sin(x * 1.3 + uTime * 0.7) * (1.0 - one);
    vec3 p = vec3(x, -0.34 + wave + lane * thick + 0.035 * one * sin(run + v * TAU), lane * thick * 0.9 + 0.035 * one * cos(run + v * TAU));
    gAlong = t * 1.6;
    gShade = mix(0.8, 1.15, one);

    if (guest) {
      // A joining line waits above or below, then bends into the cable and runs with it.
      float from = mix(-0.55, 0.55, hash(id + 3.0)) * reach;
      float u = clamp((x - from) / (reach * 0.45), 0.0, 1.0);
      u = u * u * (3.0 - 2.0 * u);
      float yj = mix(side * 0.66, -0.34 + lane * thick, u);
      vec3 arc = vec3(x, yj, lane * thick * 0.9);
      p = mix(p, arc, join);
      gShade = mix(gShade, 1.7, join);
    }
    if (hoop) {
      // The ring stands across the cable and the cable runs through it.
      float a = t * TAU;
      float turn = smoothstep(1.14, 1.66, uWay);
      float gx = mix(reach * 0.7, 0.0, turn);
      vec3 gate = vec3(gx + cos(a) * 0.14, sin(a) * 0.5 - 0.34, cos(a) * 0.5);
      p = mix(p, gate, ring);
      gShade = mix(gShade, 1.35, ring);
      gAlong = mix(gAlong, t, ring);
    } else {
      // Lines that have gone through the ring carry more light.
      float gx = mix(reach * 0.7, 0.0, smoothstep(1.14, 1.66, uWay));
      gShade *= 1.0 + 0.45 * ring * smoothstep(0.05, -0.05, x - gx);
    }

    float roadShade = gShade;
    vec3 o = circle(t, v);
    float shade = mix(gShade, roadShade, open);
    vec3 q = mix(o, p, open);
    // Closing: the O's own shading comes back with it.
    o = circle(t, v);
    gShade = mix(shade, gShade, close);
    return mix(q, o, close);
  }

  // 5: the identical lines return, then only one is left.
  vec3 rows(float t, float id, float v) {
    float reach = uAspect * 1.5 + 0.4;
    vec3 p = ground(mix(-reach, reach, t) * 2.5, -0.82, v);
    if (id == uHero) p = vec3(p.x / 2.5, p.y, 0.0);
    return p;
  }

  vec3 scene(float k, float t, float id, float v, out float tail) {
    tail = 0.0;
    gShade = 1.0;
    gAlong = t;
    if (k < 0.5) return opening(t, id, v, tail);
    if (k < 1.5) return road(t, id);
    if (k < 2.5) return idea(t, id);
    if (k < 3.5) return signal(t, id, v);
    if (k < 4.5) return tower(t, v);
    if (k < 5.5) return rows(t, id, v);
    return way(t, id, v);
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
    if (m <= 0.0) return p;
    float shade = gShade, along = gAlong;
    p = mix(p, scene(uTo, t, id, v, other), m);
    gShade = mix(shade, gShade, m);
    gAlong = mix(along, gAlong, m);
    return p;
  }

  vec4 project(vec3 p) {
    vec2 look = uLook * (1.0 - uFly);
    p.xz = mat2(cos(look.x), sin(look.x), -sin(look.x), cos(look.x)) * p.xz;
    p.yz = mat2(cos(look.y), sin(look.y), -sin(look.y), cos(look.y)) * p.yz;
    float roll = uFly * 0.7;
    p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy;
    return vec4(p.x * 3.0 / uAspect, p.y * 3.0, 0.0, 3.0 - uFly * 31.0 - p.z);
  }

  // Only the lane marks stay lit on the empty road.
  vec2 lanes(float id, float w) {
    if (!isLane(id)) return vec2(0.0);
    return vec2(0.62, 1.2) * exp(-max(w - 2.6, 0.0) * 0.2) * uCrowd;
  }

  // x: steady brightness, y: brightness of the light running along the line.
  // Values above 1 glow.
  vec2 light(float k, float id, float w) {
    float h = hash(id + 9.0);
    float v = (id + 0.5) / uCount;
    if (k > 0.5 && k < 1.5) {
      // Nobody fills the lens, and the far rows sink into the dark.
      float fog = exp(-max(w - 3.0 - uCam.z, 0.0) * uFog) * smoothstep(0.8, 1.9, w) * (1.0 - 0.6 * uLit);
      return isLane(seatOf(id)) ? vec2(0.06, 0.8) * fog : vec2(1.15, 1.3) * fog;
    }
    if (k < 1.0) {
      if (uRing > 0.5) {
        float fog = mix(1.0, exp(-max(w, 0.0) * 0.06) * 3.0, smoothstep(0.0, 0.12, uFly));
        return vec2(0.07 + 0.3 * h * h * h, mix(0.9, 1.5, smoothstep(0.0, 0.12, uFly))) * uSpread * fog;
      }
      if (uFlat > 0.5) return lanes(id, w);
      return vec2(0.1 + 0.12 * h * h, 2.6);
    }
    if (k < 2.5) return vec2(0.95 * exp(-max(w - 2.6, 0.0) * 0.13), 1.0) * (1.0 + 2.0 * uArrive) * (1.0 - uPick * 0.8);
    if (k < 3.5) {
      float fog = exp(-max(w - 2.2, 0.0) * 0.26);
      return vec2(mix(0.02, (0.24 + 0.26 * h * h) * fog, uOpen), 0.9 * uOpen * fog);
    }
    if (k < 4.5) return vec2(0.07 + 0.3 * h * h * h + 0.16 * (1.0 - uTilt), 0.9);
    if (k > 5.5) return vec2(0.2, 0.9);
    return lanes(id, w);
  }

  void main() {
    float t = float(gl_VertexID / 2) / SEG;
    float side = float(gl_VertexID % 2) * 2.0 - 1.0;
    float id = float(gl_InstanceID);
    float v = (id + 0.5) / uCount;
    float m = turnOf(id, v);
    float tail, unused;
    vec4 here = project(place(t, id, v, m, tail));
    float shade = gShade;
    vAlong = gAlong;
    vec4 next = project(place(t + 0.5 / SEG, id, v, m, unused));
    vec4 prev = project(place(t - 0.5 / SEG, id, v, m, unused));

    float w = max(here.w, 0.02);
    vec2 dir = (next.xy / max(next.w, 0.02) - prev.xy / max(prev.w, 0.02)) * uRes;
    dir = length(dir) > 0.0001 ? normalize(dir) : vec2(1.0, 0.0);
    vec2 normal = vec2(-dir.y, dir.x);

    float thin = mix(1.1, 2.4, smoothstep(0.0, 0.12, uFly));
    if (uFrom > 1.5 && uFrom < 2.5) thin = mix(2.2, thin, m);
    if (uFrom == 1.0) thin = mix(2.3, thin, m);
    if (uTo == 1.0 && uFrom < 1.0) thin = mix(thin, 2.3, m);
    float width = id == uHero ? mix(thin, 4.5, uLit) : thin;
    width *= uDpr * clamp(3.0 / w, 0.6, 7.0);
    vHalf = width * 0.5;
    // Depth of field: lines away from the focus plane spread and soften.
    float off = 1.0 - uFocus / max(w, 0.25);
    vSoft = min(abs(off) * (off > 0.0 ? 0.35 : 1.0) * uBlur * uRes.y * 0.012, 16.0 * uDpr);
    vSide = side * (vHalf + vSoft + 1.0);
    gl_Position = vec4(here.xy + normal * vSide * 2.0 / uRes * here.w, 0.0, here.w);

    vec2 glow = mix(light(uFrom, id, here.w), light(uTo, id, here.w), m);
    glow *= shade;
    float lift = uFrom == 1.0 ? mix(min(shade, 1.0), 1.0, m) : 1.0;
    vBase = id == uHero ? mix(glow.x, 1.9 * lift, uLit) : glow.x;
    vComet = id == uHero ? mix(glow.y, 4.0 * lift, uLit) : glow.y;
    vTail = tail;
    vStart = hash(id);
    vNdc = here.xy / w;
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform float uPhase, uTime, uTail, uFade, uRing;
  uniform vec3 uQuiet;
  uniform vec2 uQuietAt;
  in float vSide, vHalf, vSoft, vTail, vAlong, vBase, vComet;
  flat in float vStart;
  in vec2 vNdc;
  out vec4 color;

  void main() {
    float edge = clamp((vHalf + vSoft + 0.5 - abs(vSide)) / (2.0 * vSoft + 1.0), 0.0, 1.0);
    edge = mix(edge, edge * edge * (3.0 - 2.0 * edge), min(vSoft, 1.0)) * (vHalf + 0.5) / (vHalf + 0.5 + vSoft * 0.7);
    float laps = uRing > 0.5 ? 1.0 : 1.3;
    float run = uRing > 0.5 ? uTime * 0.16 : uPhase * 0.35;
    float lap = clamp(fract(vAlong * laps - run + vStart), 0.0, 1.0);
    // lap to the 14th, multiplied out: pow() can return NaN here.
    float lap2 = lap * lap, lap4 = lap2 * lap2;
    float a = vBase + vComet * lap4 * lap4 * lap4 * lap2 * (1.0 - smoothstep(0.985, 1.0, lap));
    a *= 1.0 - uTail * step(0.5, vTail);
    // Keep the lines quiet behind the words.
    vec2 q = (vNdc - uQuietAt) / max(uQuiet.xy, vec2(0.001));
    a *= 1.0 - uQuiet.z * exp(-dot(q, q) * dot(q, q));
    // The glow would spread one broken pixel into a black hole that blinks for a
    // frame. max() lets NaN through on some GPUs; a comparison never does.
    float lit = a * edge * uFade;
    color = vec4(lit > 0.0 && lit < 64.0 ? lit : 0.0);
  }`;

  // The picture is drawn as light first, then bloomed and graded like film.
  const SCREEN = `#version 300 es
  out vec2 vUv;
  void main() {
    vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
  }`;

  // Now and then the GPU leaves a broken pixel in the picture. Left alone, the
  // glow spreads it into a black hole for one frame: a line blinks out and back.
  // Copy the picture and drop whatever is not a sane amount of light.
  const CLEAN = `#version 300 es
  precision highp float;
  uniform sampler2D uImage;
  out vec4 color;
  void main() {
    float v = texelFetch(uImage, ivec2(gl_FragCoord.xy), 0).r;
    color = vec4(v > 0.0 && v < 64.0 ? v : 0.0);
  }`;

  const DOWN = `#version 300 es
  precision highp float;
  uniform sampler2D uImage;
  uniform vec2 uTexel;
  in vec2 vUv;
  out vec4 color;
  void main() {
    vec4 c = texture(uImage, vUv) * 4.0;
    c += texture(uImage, vUv + uTexel) + texture(uImage, vUv - uTexel);
    c += texture(uImage, vUv + vec2(uTexel.x, -uTexel.y)) + texture(uImage, vUv + vec2(-uTexel.x, uTexel.y));
    color = c / 8.0;
  }`;

  const UP = `#version 300 es
  precision highp float;
  uniform sampler2D uImage;
  uniform vec2 uTexel;
  in vec2 vUv;
  out vec4 color;
  void main() {
    vec2 d = uTexel;
    vec4 c = texture(uImage, vUv + vec2(d.x * 2.0, 0.0)) + texture(uImage, vUv - vec2(d.x * 2.0, 0.0));
    c += texture(uImage, vUv + vec2(0.0, d.y * 2.0)) + texture(uImage, vUv - vec2(0.0, d.y * 2.0));
    c += 2.0 * (texture(uImage, vUv + d) + texture(uImage, vUv - d));
    c += 2.0 * (texture(uImage, vUv + vec2(d.x, -d.y)) + texture(uImage, vUv + vec2(-d.x, d.y)));
    color = c / 12.0;
  }`;

  const GRADE = `#version 300 es
  precision highp float;
  uniform sampler2D uImage, uGlow;
  uniform float uSeed, uGlowing;
  in vec2 vUv;
  out vec4 color;
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  void main() {
    float light = texture(uImage, vUv).r + texture(uGlow, vUv).r * uGlowing;
    light = 1.0 - exp(-light * 1.55);
    vec2 c = vUv - 0.5;
    light *= 1.0 - dot(c, c) * 0.3;
    light += (hash(gl_FragCoord.xy + uSeed) - 0.5) * (0.012 + 0.05 * light);
    color = vec4(vec3(light), 1.0);
  }`;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const linear = (v, from, to) => clamp((v - from) / (to - from), 0, 1);
  const ramp = (v, from, to) => {
    const t = linear(v, from, to);
    return t * t * (3 - 2 * t);
  };

  let gl = null;
  let lines = null;
  let clean = null;
  let down = null;
  let up = null;
  let grade = null;
  let people = null;
  let layers = [];
  let quality = 1;
  let pace = 0.0165;
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  let count = 220;
  let size = { aspect: 1, dpr: 1, r: 0.7, hero: 0 };
  let now = 0;
  let phase = 0;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let running = false;
  let beaten = 0;
  let failed = false;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || "Shader failed to compile");
    }
    return shader;
  }

  function build(vertex, fragment) {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const at = {};
    const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < total; i += 1) {
      const { name } = gl.getActiveUniform(program, i);
      at[name] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  }

  function init() {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) return false;
    try {
      lines = build(VERTEX, FRAGMENT);
      clean = build(SCREEN, CLEAN);
      down = build(SCREEN, DOWN);
      up = build(SCREEN, UP);
      grade = build(SCREEN, GRADE);
      layers = [];
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      people = people || drawPeople();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SEGMENTS + 1, PEOPLE.length * FRAMES, 0, gl.RGBA, gl.FLOAT, people);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(gl.createVertexArray());
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.clearColor(0, 0, 0, 1);
      return true;
    } catch (error) {
      console.error(error);
      gl = null;
      return false;
    }
  }

  // Layer 0 is the picture, layer 1 its cleaned copy; the rest are ever smaller
  // copies for the glow.
  function makeLayers(w, h) {
    layers.forEach(({ texture, buffer }) => {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
    });
    const deep = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    layers = [0, 0, 1, 2, 3, 4, 5].map((level) => {
      const lw = Math.max(2, w >> level);
      const lh = Math.max(2, h >> level);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, lw, lh, 0, gl.RED, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const buffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, buffer, w: lw, h: lh };
    });
  }

  function pass(shader, from, to) {
    gl.useProgram(shader.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.buffer : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.uniform1i(shader.at.uImage, 0);
    if (shader.at.uTexel) gl.uniform2f(shader.at.uTexel, 0.5 / from.w, 0.5 / from.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function finish() {
    gl.disable(gl.BLEND);
    pass(clean, layers[0], layers[1]);
    for (let i = 2; i < layers.length; i += 1) pass(down, layers[i - 1], layers[i]);
    gl.enable(gl.BLEND);
    for (let i = layers.length - 1; i > 2; i -= 1) pass(up, layers[i], layers[i - 1]);
    gl.disable(gl.BLEND);
    gl.useProgram(grade.program);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, layers[2].texture);
    gl.uniform1i(grade.at.uGlow, 1);
    gl.uniform1f(grade.at.uGlowing, 0.28);
    gl.uniform1f(grade.at.uSeed, (clock * 60) % 97);
    pass(grade, layers[1], null);
  }

  function measure() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3e6 / (w * h))) * quality;
    const aspect = w / h;
    const r = Math.min(0.76, aspect * 0.84);
    count = w < 700 ? 170 : 300;
    size = { aspect, dpr, r, hero: clamp(Math.round((0.5 - r / 2.7) * count - 0.5), 0, count - 1) };
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    makeLayers(canvas.width, canvas.height);
    stage.style.setProperty("--r", `${(r * h) / 2}px`);
  }

  function scrolled() {
    const travel = story.offsetHeight - stage.offsetHeight;
    // A hidden page has no height yet.
    if (!(travel > 0)) return 0;
    return clamp(-story.getBoundingClientRect().top / travel, 0, 1) * (LENGTH + ROAD + PATH);
  }

  // The road and the way out are their own stretches: while one lasts, the
  // main timeline stands still where it was inserted.
  function split(at) {
    const road = clamp(at - ROAD_AT, 0, ROAD);
    const t = at <= ROAD_AT ? at : Math.max(ROAD_AT, at - ROAD);
    const way = t - PATH_AT;
    if (way <= 0) return { t, road, way: 0 };
    return { t: t - Math.min(way, PATH), road, way: Math.min(way, PATH) };
  }

  function set(name, ...values) {
    const at = lines.at[name];
    if (at !== undefined) gl[`uniform${values.length}f`](at, ...values);
  }

  function setBeats(whole) {
    const { t: main, road, way } = split(whole);
    beats.forEach((el) => {
      const name = el.dataset.beat;
      const t = STOPS[name] ? road : WAY[name] ? way : main;
      const span = STOPS[name] || WAY[name] || BEATS[name];
      if (!span) return;
      const [from, to] = span;
      const shown = Math.min(ramp(t, from, from + 0.1), 1 - ramp(t, to - 0.1, to));
      const along = WAY[name] ? linear(way, from, to) : linear(t, Math.max(from, 0), Math.min(to, LENGTH));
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
  function quietFor(t, road, way, tall) {
    if (way > 0 && way < PATH) {
      const word = Math.max(...Object.values(WAY).map(([from, to]) => ramp(way, from - 0.06, from + 0.1) * (1 - ramp(way, to - 0.1, to + 0.06))));
      return [tall ? 1.1 : 0.7, 0.34, 0.92 * word, 0, 0.64];
    }
    if (road > 0 && road < ROAD) {
      // Only while a word is there; otherwise it reads as a hole in the crowd.
      const word = Math.max(...Object.values(STOPS).map(([from, to]) => ramp(road, from - 0.06, from + 0.1) * (1 - ramp(road, to - 0.1, to + 0.06))));
      return [tall ? 1.1 : 0.5, 0.32, 0.8 * word, 0, 0.62];
    }
    if (t < 1.35) return [tall ? 1.05 : 0.92, tall ? 0.56 : 0.58, 0.62 * (1 - ramp(t, 1.04, 1.2))];
    if (t < 3) {
      const held = ramp(t, 1.3, 1.42) * (1 - ramp(t, 2.3, 2.68));
      return [(size.r * 0.95) / size.aspect, size.r * 0.42, 0.95 * held];
    }
    if (t < 7) return [tall ? 1.1 : 0.72, 0.42, 0.94 * ramp(t, 5.1, 5.35)];
    if (t > 8.65 && t < 10.4) {
      const held = 0.94 * ramp(t, 8.65, 8.85) * (1 - ramp(t, 9.9, 10.3));
      return tall ? [1.3, 0.24, held, 0, 0.62] : [0.66, 0.5, held, -0.58, 0];
    }
    return [tall ? 1.15 : 0.95, tall ? 0.5 : 0.52, 0.9 * ramp(t, 11.75, 12) * (1 - ramp(t, 12.9, 13.2))];
  }

  function draw(whole) {
    const { t, road, way } = split(whole);
    let from = 0;
    let to = 0;
    let mix = 0;
    if (way > 0 && way < PATH) from = to = 6;
    else if (t >= 11.6) [from, to, mix] = [4, 5, linear(t, 11.6, 12.15)];
    else if (t >= 8.65) [from, to, mix] = [3, 4, linear(t, 8.65, 9.9)];
    else if (t >= 6.9) [from, to, mix] = [2, 3, linear(t, 6.9, 7.3)];
    else if (t >= 5.15) from = to = 2;
    else if (road > 0 && road < 1.5) [from, to, mix] = [0, 1, linear(road, 0, 0.5)];
    else if (road > 0 && road < ROAD) [from, to, mix] = [1, 0, linear(road, 3.08, ROAD)];

    const opening = t < 5.15;
    gl.useProgram(lines.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, layers[0].buffer);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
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
    set("uOrder", from === 3 || from + to === 1 ? 1 : 0);
    gl.uniform1i(lines.at.uPeople, 2);
    set("uWho", linear(road, 0.92, 1.42) + linear(road, 1.82, 2.36));
    // Eye level with the pupils, then up and back until the crowd has no end.
    const one = ramp(road, 0.9, 1.5);
    const two = ramp(road, 1.8, 2.6);
    const shot = (a, b, c) => a + (b - a) * one + (c - b) * two;
    const away = size.aspect < 0.8 ? 1.4 : 0;
    const distance = shot(0, 1.3, 6.2) + away + road * 0.12;
    set("uCam", shot(-0.46, -0.3, -0.56) - road * 0.03, shot(0.05, 0.2, 0.56), distance, shot(0, -0.4, -3.2));
    set("uFog", shot(0.6, 0.5, 0.1));

    set("uFlat", road > 1.5 ? 1 : 0);
    set("uCurl", ramp(t, 1.75, 2.78));
    set("uRing", t > 2.7 ? 1 : 0);
    set("uTail", ramp(t, 2.6, 2.9));
    set("uSpread", ramp(t, 2.9, 3.35));
    set("uFly", opening ? Math.pow(linear(t, 4.15, 5.3), 1.7) : 0);
    set("uDeep", ramp(t, 4.1, 4.7));
    set("uCrowd", t < 6 ? 1 - ramp(t, 2.05, 2.68) : 1 - ramp(t, 12.5, 12.95));
    set("uFade", 0.45 + 0.55 * (opening ? 1 - ramp(t, 5.04, 5.15) : ramp(t, 5.15, 5.22)));

    const flying = opening ? ramp(t, 4.15, 4.7) : 0;
    const walking = road > 0 && road < ROAD ? ramp(road, 0, 0.5) * (1 - ramp(road, 3.08, ROAD)) : 0;
    set("uFocus", 3 + flying * 3 + walking * distance);
    set("uBlur", 1 - flying * 0.5 + walking * 0.6);
    set("uLook", look.x, look.y);
    set("uArrive", Math.pow(1 - linear(t, 5.15, 5.75), 2));
    set("uPick", ramp(t, 6.0, 6.6));
    set("uOpen", ramp(t, 7.72, 8.3));
    set("uAmp", ramp(t, 7.85, 8.5));
    set("uTurn", t * 0.55 + clock * 0.12);
    set("uTilt", ramp(t, 10.55, 11.15));
    set("uWay", way);
    set(
      "uLit",
      ramp(road, 2.84, 3.04) * (1 - ramp(t, 3.0, 3.35)) +
        ramp(t, 6.0, 6.4) * (1 - ramp(t, 7.8, 8.2)) +
        ramp(t, 12.4, 12.7)
    );
    const [qw, qh, strength, qx = 0, qy = 0] = quietFor(t, road, way, size.aspect < 0.8);
    set("uQuietAt", qx, qy);
    set("uQuiet", qw, qh, strength);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, count);
    finish();
  }

  // The next frame is booked before this one is drawn, so one bad frame can
  // never stop the story.
  function tick(time) {
    frame = 0;
    if (!running) return;
    request();
    beaten = performance.now();
    const shown = stage.getBoundingClientRect().bottom > 0 && canvas.clientWidth > 0;
    if (!shown) {
      last = 0;
      return;
    }
    try {
      advance(time);
    } catch (error) {
      if (!failed) console.error(error);
      failed = true;
    }
  }

  function advance(time) {
    const dt = clamp(last ? (time - last) / 1000 : 0.016, 0, 0.05);
    last = time;
    const target = scrolled();
    const gap = target - now;
    // Soften wheel steps, but never lag behind a jump such as the apply link.
    now = Math.abs(gap) > 2 || Math.abs(gap) < 0.0005 ? target : now + gap * (1 - Math.exp(-dt * 11));
    clock += dt;
    const ease = 1 - Math.exp(-dt * 3.5);
    look.x += (look.toX - look.x) * ease;
    look.y += (look.toY - look.y) * ease;
    // Give up some sharpness before giving up smoothness.
    // The first second is ignored: the page is still loading.
    if (clock > 1) pace += (dt - pace) * 0.03;
    if (pace > 0.0188 && quality > 0.55) {
      quality *= 0.85;
      pace = 0.0165;
      measure();
    }
    const { t } = split(now);
    phase += dt * 0.55 * (t > 2.7 ? 1 : 1 - ramp(t, 1.2, 1.3));
    setBeats(now);
    draw(now);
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

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      look.toX = (event.clientX / window.innerWidth - 0.5) * 0.26;
      look.toY = (event.clientY / window.innerHeight - 0.5) * -0.16;
    },
    { passive: true }
  );
  // Watch the canvas itself: its box can settle after the window does.
  new ResizeObserver(() => {
    if (!running) return;
    measure();
    draw(now);
  }).observe(canvas);
  // If the browser ever drops a frame request, scrolling starts the loop again.
  function wake() {
    if (!running || performance.now() - beaten < 250) return;
    window.cancelAnimationFrame(frame);
    tick(performance.now());
  }
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("pageshow", wake);
  document.addEventListener("visibilitychange", wake);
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
