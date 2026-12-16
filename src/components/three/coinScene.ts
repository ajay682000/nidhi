// The 3D theme's WebGL scene: minted gold ₹ coins under studio light.
//  - "field" mode (every page): coins drift in depth around the content; scrolling
//    carries the camera down through them, and fast scrolling stirs them.
//  - "home" mode: a hero coin spins beside the headline, then flies up while
//    year-by-year SIP stacks build themselves out of coins as you scroll.
// Loaded with a dynamic import, so other themes never download three.js.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { stage } from "./stage";

export type CoinScene = { setAccent(hex: string): void; dispose(): void };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** A struck coin face: gold disc, beaded rim and a raised ₹. */
function faceTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(190, 170, 30, 256, 256, 270);
  grad.addColorStop(0, "#ffe7ad");
  grad.addColorStop(0.55, "#f2a93b");
  grad.addColorStop(1, "#9c5c08");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(110, 62, 0, 0.55)";
  g.lineWidth = 16;
  g.beginPath(); g.arc(256, 256, 228, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "rgba(255, 240, 200, 0.55)";
  g.lineWidth = 4;
  g.beginPath(); g.arc(256, 256, 208, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "rgba(110, 62, 0, 0.5)";
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    g.beginPath(); g.arc(256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190, 4.2, 0, Math.PI * 2); g.fill();
  }
  g.font = "700 260px system-ui, 'Segoe UI', Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(255, 246, 220, 0.6)";
  g.fillText("₹", 249, 262);
  g.fillStyle = "#7f4704";
  g.fillText("₹", 256, 270);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  // cylinder caps map UVs a quarter-turn round; turn the face upright
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI / 2;
  return t;
}

/** Coin geometry with its faces toward +Z (the camera). */
function coinGeometry(segments: number) {
  const g = new THREE.CylinderGeometry(1, 1, 0.16, segments, 1);
  g.rotateX(Math.PI / 2);
  return g;
}

type Drift = { p: THREE.Vector3; r: THREE.Euler; spin: THREE.Vector3; s: number; bob: number };

function scatter(n: number, rand: () => number): Drift[] {
  return Array.from({ length: n }, () => {
    const side = rand() < 0.5 ? -1 : 1;
    const deep = rand() < 0.25; // a few float far back, behind the middle of the page
    return {
      // kept to the sides (or far back) so they never sit behind text
      p: new THREE.Vector3(deep ? (rand() - 0.5) * 14 : side * (5 + rand() * 8), 7 - rand() * 95, deep ? -24 - rand() * 10 : -2 - rand() * 9),
      r: new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI),
      spin: new THREE.Vector3((rand() - 0.5) * 0.6, (rand() - 0.5) * 1.2, (rand() - 0.5) * 0.4),
      s: 0.3 + rand() * 0.45,
      bob: rand() * Math.PI * 2,
    };
  });
}

/** Small seeded random, so the coin field is the same on every visit. */
function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export function createCoinScene(canvas: HTMLCanvasElement, accent: string): CoinScene {
  const small = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 220);
  camera.position.set(0, 0, 14);

  scene.add(new THREE.AmbientLight(0xffffff, 0.2));
  const key = new THREE.DirectionalLight(0xfff0d2, 1.6);
  key.position.set(6, 9, 12);
  scene.add(key);
  const tint = new THREE.PointLight(accent, 90, 60, 1.6);
  tint.position.set(-7, -2, 7);
  scene.add(tint);

  // materials
  const face = faceTexture();
  const faceMat = new THREE.MeshStandardMaterial({ map: face, metalness: 0.92, roughness: 0.34 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xcf8a1e, metalness: 1, roughness: 0.28 });
  const gold = [edgeMat, faceMat, faceMat];
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.9, roughness: 0.22 });

  const geo = coinGeometry(small ? 36 : 56);
  const heroGeo = coinGeometry(112);

  // hero coin (home)
  const hero = new THREE.Mesh(heroGeo, gold);
  scene.add(hero);

  // drifting field: mostly gold, some in the page's own colour
  const rand = seeded(7);
  const nGold = small ? 26 : 52, nAcc = small ? 12 : 24;
  const goldField = new THREE.InstancedMesh(geo, gold, nGold);
  const accField = new THREE.InstancedMesh(geo, accentMat, nAcc);
  const goldD = scatter(nGold, rand), accD = scatter(nAcc, rand);
  scene.add(goldField, accField);

  // SIP stacks (home): one column of coins per year
  const stackGroup = new THREE.Group();
  scene.add(stackGroup);
  let stacks: THREE.InstancedMesh | null = null;
  let stackPlan: { x: number; z: number; n: number }[] = [];
  const buildStacks = () => {
    const counts = stage.stacks;
    if (stacks || !counts.length) return;
    const total = counts.reduce((a, b) => a + b, 0);
    stacks = new THREE.InstancedMesh(geo, gold, total);
    stacks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    stackGroup.add(stacks);
    stackPlan = counts.map((n, j) => {
      const x = (j / Math.max(1, counts.length - 1) - 0.5) * 12;
      return { x, z: -0.05 * x * x, n };
    });
  };

  // per-frame state
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler();
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  let sy = window.scrollY, last = sy, vel = 0, hp = 0, mx = 0, my = 0, px = 0, py = 0, qt = 0;
  let raf = 0, prev = performance.now(), aspect = 1;

  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  resize();

  const onPointer = (ev: PointerEvent) => { px = ev.clientX / window.innerWidth - 0.5; py = ev.clientY / window.innerHeight - 0.5; };
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("resize", resize);

  const place = (mesh: THREE.InstancedMesh, list: Drift[], t: number, dt: number) => {
    const stir = clamp(Math.abs(vel) * 0.004, 0, 2.5);
    list.forEach((d, i) => {
      d.r.x += (d.spin.x * (1 + stir)) * dt;
      d.r.y += (d.spin.y * (1 + stir * 1.5)) * dt;
      d.r.z += d.spin.z * dt;
      v.set(d.p.x, d.p.y + Math.sin(t * 0.6 + d.bob) * 0.25, d.p.z - qt * 16);
      q.setFromEuler(d.r);
      sc.setScalar(d.s * (1 - qt * 0.35));
      mesh.setMatrixAt(i, m.compose(v, q, sc));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const t = now / 1000;

    const y = window.scrollY;
    vel = lerp(vel, (y - last) / Math.max(dt, 1 / 120) / 60, 0.15);
    last = y;
    sy = lerp(sy, y, 0.12);
    hp = lerp(hp, stage.hero, 0.1);
    qt = lerp(qt, stage.quiet, 0.06);
    mx = lerp(mx, px, 0.05);
    my = lerp(my, py, 0.05);

    const home = stage.mode === "home";
    const wide = aspect > 1;
    hero.visible = home;
    stackGroup.visible = home;

    if (home) {
      buildStacks();
      const a = smooth(0.18, 0.55, hp);
      const below = Math.max(0, sy - stage.heroEnd) * 0.012;
      camera.position.set(mx * 1.2, lerp(0, 2.4, a) - my * 0.8 - below, lerp(14, 16.5, a));
      camera.lookAt(mx * 0.3, lerp(0, 0.3, a) - below, 0);

      // hero coin: beside the headline, then up above the stacks as their source
      const fit = Math.min(1, aspect / 1.5);
      const hx = wide ? 3.5 * fit : 0, hy = wide ? 0.1 : 3.1;
      // then it hovers over the tallest (last) stack, as if paying into it
      const pile = Math.min(1, aspect / 1.45);
      const tallest = -2.3 + 24 * 0.165 * pile; // top of the last stack
      hero.position.set(lerp(hx, 5.4 * pile, a), lerp(hy, tallest + 0.3 + 0.6 * pile, a), lerp(0, -0.5, a));
      const s = lerp(wide ? 2.15 : 1.05, 0.75 * Math.max(0.5, pile), a);
      hero.scale.set(s, s, s * 0.9);
      e.set(Math.sin(t * 0.8) * 0.18 - my * 0.4, t * 0.55 + hp * Math.PI * 4 + mx * 0.6, Math.sin(t * 0.5) * 0.06);
      hero.quaternion.setFromEuler(e);

      // stacks drop in year by year
      const col = stacks;
      if (col) {
        stackGroup.scale.setScalar(Math.min(1, aspect / 1.45));
        stackGroup.position.set(0, -2.3, 0);
        const sp = clamp((hp - 0.3) / 0.6);
        let k = 0;
        stackPlan.forEach((st, j) => {
          const local = clamp((sp - (j / stackPlan.length) * 0.75) / 0.25);
          const shown = local * st.n;
          for (let i = 0; i < st.n; i++, k++) {
            const f = smooth(0, 1, clamp(shown - i));
            v.set(st.x, i * 0.165 + (1 - f) * 2.6, st.z);
            q.copy(flat);
            sc.set(0.42 * f, 0.42 * f, 1 * f + 0.0001);
            col.setMatrixAt(k, m.compose(v, q, sc));
          }
        });
        col.instanceMatrix.needsUpdate = true;
      }
    } else {
      const down = -sy * 0.012;
      camera.position.set(mx * 1.4, down - my * 1, 14);
      camera.lookAt(mx * 0.3, down, 0);
    }

    tint.position.set(-7 + mx * 6, camera.position.y - 2 - my * 4, 7);
    key.position.set(6, camera.position.y + 9, 12);

    place(goldField, goldD, t, dt);
    place(accField, accD, t, dt);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    setAccent(hex: string) {
      tint.color.set(hex);
      accentMat.color.set(hex);
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", resize);
      [geo, heroGeo].forEach((g) => g.dispose());
      [faceMat, edgeMat, accentMat].forEach((mat) => mat.dispose());
      face.dispose();
      envTarget.dispose();
      pmrem.dispose();
      goldField.dispose(); accField.dispose(); stacks?.dispose();
      renderer.dispose();
    },
  };
}
