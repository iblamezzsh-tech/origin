/*
 * Animated background: "Rounded Box - Matcap texture" by Victor Vergara.
 * https://codepen.io/vcomics/pen/JjpgBwY
 * Copyright (c) 2026 by Victor Vergara. MIT License, see background/LICENSE.txt.
 *
 * Adapted for this site: the control panel and drag controls are left out,
 * the frame widens on narrow screens, and motion and resolution are limited
 * where needed. If WebGL is unavailable the page keeps its black ground.
 */

let THREE;

const layer = document.getElementById("backdrop");
const canvas = layer.querySelector("canvas");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const lowPower = window.matchMedia("(pointer: coarse), (max-width: 860px)").matches;

const texture = {
  matcap: "background/matcap.jpg",
  env: "background/surface.jpg",
};

// Radians per second. The original also turns the box on its own axes, but
// leaves that speed at 0, so the box turns only with the scene.
const SPEED = 0.2;

// Start a few seconds in, where the box is seen from a corner.
const START_TIME = 2.5;
const FOV = 35;
// Below this aspect ratio the view widens so the ring of bars stays in frame.
const MIN_ASPECT = 0.85;
const frameInterval = 1000 / (lowPower ? 30 : 60);
const MAX_PIXELS = lowPower ? 1.2e6 : 3.7e6;
let pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 1.75);

class LightBar {
  constructor(props) {
    this.geometry(props.scene, props.uid);
  }
  geometry(e, i) {
    const amp = 1;
    const c_mat = new THREE.MeshBasicMaterial();
    const c_geo = new THREE.CapsuleGeometry(0.02, 0.5 + Math.random(), lowPower ? 3 : 5, lowPower ? 10 : 16);
    this.c_mes = new THREE.Mesh(c_geo, c_mat);
    this.c_mes.position.y = -Math.random() * (amp / 2) + Math.random() * (amp / 2);
    this.c_mes.position.x = -Math.sin(i * 0.3) * Math.PI;
    this.c_mes.position.z = -Math.cos(i * 0.3) * Math.PI;
    e.add(this.c_mes);
  }
}

class Space {
  constructor(props) {
    this.canvas = props.canvas;
    this.time = START_TIME;
    this.frame = 0;
    this.last = 0;
    this.loop = this.loop.bind(this);
    this.main();
  }
  main() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV);
    this.camera.position.set(0, -1.7, 5);
    this.camera.lookAt(this.scene.position);
    this.camera.updateMatrixWorld();
    this.scene.background = new THREE.Color(0x000a0b);
    this.capsule();
  }
  capsule() {
    for (let i = 0; i <= 20; i++) {
      new LightBar({ scene: this.scene, uid: i });
    }
  }
  async object() {
    const loader = new THREE.TextureLoader();
    const [matcap, map] = await Promise.all([
      loader.loadAsync(texture.matcap),
      loader.loadAsync(texture.env),
    ]);
    const o_geo = new THREE.RoundedBoxGeometry(1, 1, 1, 5, 0.05);
    const o_mat = new THREE.MeshMatcapMaterial({ color: 0xffffff, matcap, map });
    this.o_mes = new THREE.Mesh(o_geo, o_mat);
    this.scene.add(this.o_mes);
  }
  resize() {
    const width = layer.clientWidth;
    const height = layer.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const widen = Math.max(1, MIN_ASPECT / aspect);
    this.camera.aspect = aspect;
    this.camera.fov = (Math.atan(Math.tan((FOV * Math.PI) / 360) * widen) * 360) / Math.PI;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(pixelRatio, Math.sqrt(MAX_PIXELS / (width * height))));
    this.renderer.setSize(width, height, false);
    this.render();
  }
  render() {
    this.scene.rotation.y = this.time * SPEED;
    this.renderer.render(this.scene, this.camera);
  }
  loop(now) {
    this.frame = requestAnimationFrame(this.loop);
    const elapsed = this.last ? now - this.last : 16.7;
    if (this.last && elapsed < frameInterval - 2) return;
    this.last = now;
    this.time += Math.min(elapsed, 100) / 1000;
    this.render();
    this.watch(elapsed);
  }
  // Lower the resolution when frames keep arriving late.
  watch(elapsed) {
    if (pixelRatio <= 1) return;
    this.sampled = (this.sampled || 0) + 1;
    if (elapsed > Math.max(frameInterval, 25) * 1.6) this.slow = (this.slow || 0) + 1;
    if (this.sampled < 60) return;
    if (this.slow > 30) {
      pixelRatio = Math.max(1, this.renderer.getPixelRatio() - 0.5);
      this.resize();
    }
    this.sampled = this.slow = 0;
  }
  sync() {
    const run = !reduceMotion.matches && !document.hidden && !this.lost;
    if (run && !this.frame) {
      this.last = 0;
      this.frame = requestAnimationFrame(this.loop);
    } else if (!run && this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }
}

async function start() {
  THREE = await import("./background/three.min.js");
  const world = new Space({ canvas });
  await world.object();
  world.resize();
  world.sync();
  layer.classList.add("is-ready");

  let pending = 0;
  let size = `${layer.clientWidth}x${layer.clientHeight}`;
  window.addEventListener("resize", () => {
    const next = `${layer.clientWidth}x${layer.clientHeight}`;
    if (next === size) return;
    size = next;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => world.resize());
  });
  reduceMotion.addEventListener("change", () => world.sync());
  document.addEventListener("visibilitychange", () => world.sync());
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    world.lost = true;
    world.sync();
    layer.classList.remove("is-ready");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    world.lost = false;
    world.render();
    world.sync();
    layer.classList.add("is-ready");
  });
}

// Load the 3D library after the page itself has painted.
const begin = () => start().catch(() => layer.remove());
const later = () => requestAnimationFrame(() => setTimeout(begin, 0));
if (document.readyState === "complete") later();
else window.addEventListener("load", later, { once: true });
