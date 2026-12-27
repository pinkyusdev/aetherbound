import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { makeMaterials } from "./textures";
import { LEVELS } from "./levels";
import { AudioBus } from "./audio";
import {
  createHero,
  animateHero,
  createBurr,
  createShellback,
  createWisp,
  createWarden,
  createShard,
  createPrism,
  createBloom,
  createPipe,
  createBanner,
  createCloud,
  createHill,
  createTree,
  createSkyDome,
  waveBanner,
  enemyData,
  bannerData,
} from "./models";
import type {
  Block,
  BlockDef,
  Collider,
  Echo,
  Enemy,
  EnemyDef,
  GameState,
  LevelDef,
  Mover,
  Particle,
  Pickup,
  PickupKind,
  PlatformDef,
  PlatformMover,
  PlayerState,
  Spark,
  ThemeDef,
  Vec2,
} from "./types";
import { isCloudMover } from "./types";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

const canvas = el<HTMLCanvasElement>("game");
const audio = new AudioBus();
const mats = makeMaterials();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 220);
camera.position.set(6, 5.2, 12);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.12, 0.45, 0.94);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const hemi = new THREE.HemisphereLight(0xb9d7ef, 0x3d4a32, 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1c2, 1.85);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 60;
sun.shadow.camera.left = -18;
sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -18;
sun.shadow.bias = -0.0008;
scene.add(sun);
scene.add(sun.target);
const fill = new THREE.DirectionalLight(0x9ec4ff, 0.35);
fill.position.set(-8, 6, 10);
scene.add(fill);

const world = new THREE.Group();
scene.add(world);

const keys = new Set<string>();
const pressed = new Set<string>();
addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));

const ui = {
  hud: el<HTMLElement>("hud"),
  title: el<HTMLElement>("title-screen"),
  how: el<HTMLElement>("how-screen"),
  pause: el<HTMLElement>("pause-screen"),
  clear: el<HTMLElement>("clear-screen"),
  over: el<HTMLElement>("over-screen"),
  win: el<HTMLElement>("win-screen"),
  shards: el<HTMLElement>("hud-shards"),
  score: el<HTMLElement>("hud-score"),
  lives: el<HTMLElement>("hud-lives"),
  charge: el<HTMLElement>("hud-charge"),
  worldName: el<HTMLElement>("world-name"),
  prisms: el<HTMLElement>("hud-prisms"),
  toast: el<HTMLElement>("toast"),
  clearTitle: el<HTMLElement>("clear-title"),
  clearStats: el<HTMLElement>("clear-stats"),
  winStats: el<HTMLElement>("win-stats"),
};

const state: GameState = {
  mode: "title",
  levelIndex: 0,
  lives: 3,
  score: 0,
  shards: 0,
  totalShards: 0,
  prismsGot: 0,
  charge: 0,
  bloom: false,
  checkpoint: { x: 2.2, y: 1 },
};

const player: PlayerState = {
  x: 2,
  y: 1,
  vx: 0,
  vy: 0,
  w: 0.52,
  h: 1.52,
  facing: 1,
  grounded: false,
  coyote: 0,
  jumpBuf: 0,
  airTime: 0,
  dash: 0,
  dashing: false,
  invuln: 0,
  hurtTimer: 0,
  landSquash: 0,
  mesh: createHero(mats),
};
player.mesh.scale.setScalar(1.12);
scene.add(player.mesh);

let level: LevelDef | null = null;
let colliders: Collider[] = [];
let pickups: Pickup[] = [];
let enemies: Enemy[] = [];
let movers: Mover[] = [];
let echoes: Echo[] = [];
let sparks: Spark[] = [];
let particles: Particle[] = [];
let blocks: Block[] = [];
let banner: THREE.Group | null = null;
let trail: Vec2[] = [];
let toastTimer = 0;
const clock = new THREE.Clock();
let elapsed = 0;

function requireLevel(): LevelDef {
  if (!level) throw new Error("Level is not loaded");
  return level;
}

function show(node: HTMLElement): void {
  node.classList.remove("hidden");
}

function hide(node: HTMLElement): void {
  node.classList.add("hidden");
}

function hideAllScreens(): void {
  [ui.title, ui.how, ui.pause, ui.clear, ui.over, ui.win].forEach(hide);
}

function toast(text: string): void {
  ui.toast.textContent = text;
  show(ui.toast);
  toastTimer = 1.8;
}

function pad(n: number, w: number): string {
  return String(Math.floor(n)).padStart(w, "0");
}

function refreshHud(): void {
  ui.shards.textContent = pad(state.shards, 3);
  ui.score.textContent = pad(state.score, 6);
  ui.lives.textContent = String(state.lives);
  ui.charge.style.width = `${Math.round(state.charge * 100)}%`;
  const marks = ui.prisms.querySelectorAll("span");
  if (!marks.length) {
    ui.prisms.innerHTML = "<span>◆</span> <span>◆</span> <span>◆</span>";
  }
  [...ui.prisms.querySelectorAll("span")].forEach((s, i) => s.classList.toggle("got", i < state.prismsGot));
}

function aabb(ax: number, ay: number, aw: number, ah: number, b: Pick<Collider, "x" | "y" | "w" | "h">): boolean {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

function disposeGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    const maybeMesh = obj as THREE.Mesh;
    if (maybeMesh.geometry) maybeMesh.geometry.dispose();
  });
  group.clear();
}

function addCollider(c: Collider): Collider {
  colliders.push(c);
  return c;
}

function platformMaterial(type: PlatformDef["type"]): THREE.Material {
  if (type === "brick") return mats.brick;
  if (type === "stone") return mats.stone;
  return mats.dirt;
}

function buildPlatform(p: PlatformDef): void {
  const group = new THREE.Group();
  const depth = p.type === "float" || p.type === "move" || p.type === "brick" ? 1.8 : 2.6;
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(p.w, p.h, depth, 3, Math.min(0.12, p.h * 0.2)),
    platformMaterial(p.type),
  );
  body.position.set(p.w / 2, p.h / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  if (p.type === "ground" || p.type === "float") {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(p.w + 0.04, 0.18, depth + 0.04, 2, 0.06), mats.grass);
    cap.position.set(p.w / 2, p.h - 0.02, 0);
    cap.receiveShadow = true;
    cap.castShadow = true;
    group.add(cap);
    const tufts = Math.max(2, Math.floor(p.w * 1.4));
    for (let i = 0; i < tufts; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22 + Math.random() * 0.12, 5), mats.grass);
      blade.position.set(0.2 + Math.random() * (p.w - 0.4), p.h + 0.08, (Math.random() - 0.5) * 0.8);
      blade.rotation.z = (Math.random() - 0.5) * 0.4;
      group.add(blade);
    }
  }

  group.position.set(p.x, p.y, 0);
  world.add(group);

  const collider = addCollider({
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    solid: true,
    oneWay: p.type === "float" || p.type === "move",
    mesh: group,
    mover: null,
  });

  if (p.type === "move") {
    const mover: PlatformMover = {
      collider,
      baseX: p.x,
      baseY: p.y,
      range: p.range ?? 2,
      speed: p.speed ?? 1,
      axis: p.axis ?? "x",
      t: Math.random() * Math.PI * 2,
      dx: 0,
      dy: 0,
    };
    collider.mover = mover;
    movers.push(mover);
  }
}

function buildBlock(b: BlockDef): void {
  const mesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.9, 0.9, 0.9, 3, 0.08),
    b.kind === "sigil" ? mats.sigil : mats.brick,
  );
  mesh.position.set(b.x, b.y, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  world.add(mesh);
  const block: Block = {
    ...b,
    mesh,
    used: false,
    bump: 0,
    collider: addCollider({ x: b.x - 0.45, y: b.y - 0.45, w: 0.9, h: 0.9, solid: true, block: true, mesh }),
  };
  blocks.push(block);
}

function spawnPickup(kind: PickupKind, x: number, y: number): void {
  let mesh: THREE.Group;
  if (kind === "shard") mesh = createShard(mats);
  else if (kind === "prism") mesh = createPrism(mats);
  else mesh = createBloom(mats);
  mesh.position.set(x, y, 0);
  world.add(mesh);
  pickups.push({ kind, x, y, mesh, taken: false, bob: Math.random() * 6 });
}

function spawnEnemy(def: EnemyDef): void {
  let mesh: THREE.Group;
  if (def.type === "burr") mesh = createBurr(mats);
  else if (def.type === "shell") mesh = createShellback(mats);
  else if (def.type === "wisp") mesh = createWisp(mats);
  else mesh = createWarden(mats);
  mesh.position.set(def.x, def.y, 0);
  world.add(mesh);
  enemies.push({
    ...def,
    mesh,
    vx: def.type === "warden" ? -1.4 : def.type === "wisp" ? 1.6 : 1.5,
    vy: 0,
    alive: true,
    shell: false,
    hurt: 0,
    hp: def.type === "warden" ? 3 : 1,
    baseY: def.y,
    t: Math.random() * 10,
  });
}

function buildBackdrop(current: LevelDef, theme: ThemeDef, length: number): void {
  scene.background = new THREE.Color(theme.skyMid);
  scene.fog = new THREE.Fog(theme.fog, 36, 98);
  hemi.color.set(theme.ambient);
  sun.color.set(theme.sun);
  mats.hill.color.set(theme.hill);
  mats.hillFar.color.set(theme.hillFar);

  const sky = createSkyDome(theme);
  sky.position.set(length / 2, 0, 0);
  world.add(sky);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 20, 16),
    new THREE.MeshBasicMaterial({ color: theme.sun, fog: false }),
  );
  sunDisc.position.set(length * 0.35, 22, -36);
  world.add(sunDisc);

  for (let i = 0; i < 12; i++) {
    const hill = createHill(i % 2 ? theme.hillFar : theme.hill, 0.7 + (i % 3) * 0.28);
    hill.position.set(i * 16 - 10, -1.6, -26 - (i % 3) * 4);
    world.add(hill);
  }
  for (let i = 0; i < 16; i++) {
    const cloud = createCloud();
    cloud.position.set(i * 11 - 6, 9 + (i % 4), -14 - (i % 5));
    cloud.scale.setScalar(0.85 + (i % 3) * 0.25);
    const speed = 0.15 + (i % 5) * 0.04;
    world.add(cloud);
    movers.push({ cloud, speed });
  }

  const grounds = current.platforms
    .filter((p) => p.type === "ground" || p.type === "stone")
    .sort((a, b) => a.x - b.x);
  if (theme.hazard === "water" || theme.hazard === "lava") {
    const mat = theme.hazard === "lava" ? mats.lava : mats.water;
    for (let i = 0; i < grounds.length - 1; i++) {
      const left = grounds[i].x + grounds[i].w;
      const right = grounds[i + 1].x;
      const gap = right - left;
      if (gap <= 0.2) continue;
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(gap + 1.2, 8), mat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(left + gap / 2, theme.hazard === "lava" ? -0.15 : -0.35, 0);
      world.add(patch);
    }
  }

  for (let i = 0; i < grounds.length; i++) {
    const p = grounds[i];
    if (p.w < 8) continue;
    const tree = createTree(mats);
    tree.position.set(p.x + 1.4, p.y + p.h, -1.15);
    tree.scale.setScalar(0.85 + (i % 3) * 0.1);
    world.add(tree);
  }
}

function loadLevel(index: number, keepStats = false): void {
  disposeGroup(world);
  colliders = [];
  pickups = [];
  enemies = [];
  movers = [];
  echoes = [];
  sparks = [];
  particles = [];
  blocks = [];
  banner = null;
  trail = [];

  level = LEVELS[index];
  state.levelIndex = index;
  if (!keepStats) {
    state.prismsGot = 0;
  }
  state.checkpoint = { ...level.spawn };
  ui.worldName.textContent = level.name;

  const length = level.goal.x + 8;
  buildBackdrop(level, level.theme, length);
  level.platforms.forEach((p) => buildPlatform(p));
  level.blocks.forEach(buildBlock);
  level.pipes.forEach((p) => {
    const pipe = createPipe(mats, p.h);
    pipe.position.set(p.x, p.y, 0);
    world.add(pipe);
    addCollider({ x: p.x - 0.55, y: p.y, w: 1.1, h: p.h + 0.18, solid: true });
  });
  level.shards.forEach(([x, y]) => spawnPickup("shard", x, y));
  level.prisms.forEach(([x, y]) => spawnPickup("prism", x, y));
  level.enemies.forEach(spawnEnemy);

  banner = createBanner(mats);
  banner.position.set(level.goal.x, level.goal.y, 0);
  world.add(banner);
  addCollider({ x: level.goal.x - 0.12, y: level.goal.y, w: 0.24, h: 5.2, solid: false, goal: true });

  resetPlayer(state.checkpoint);
  audio.startMusic(level.theme.music);
  refreshHud();
}

function resetPlayer(pos: Vec2): void {
  player.x = pos.x;
  player.y = pos.y;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;
  player.dash = 0;
  player.invuln = 1.4;
  player.hurtTimer = 0;
  player.mesh.visible = true;
  player.mesh.rotation.set(0, Math.PI / 2 - 0.32, 0);
  camera.position.set(player.x + 2.2, player.y + 2.55, 8.1);
}

function burst(x: number, y: number, color: string, n = 10): void {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.05 + Math.random() * 0.05, 6, 6),
      new THREE.MeshBasicMaterial({ color }),
    );
    m.position.set(x, y, 0);
    world.add(m);
    particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 4,
      vy: 1 + Math.random() * 3,
      life: 0.45 + Math.random() * 0.3,
    });
  }
}

function spawnEcho(): void {
  if (trail.length < 4) return;
  const samples = trail.filter((_, i) => i % 2 === 0);
  for (const p of samples) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.12, 0.7, 2, 0.04), mats.echo);
    mesh.position.set(p.x, p.y, 0);
    world.add(mesh);
    const collider = addCollider({
      x: p.x - 0.35,
      y: p.y - 0.06,
      w: 0.7,
      h: 0.12,
      solid: true,
      oneWay: true,
      echo: true,
    });
    echoes.push({ mesh, collider, life: 1.7 });
  }
  trail = [];
}

function hurtPlayer(): void {
  if (player.invuln > 0 || state.mode !== "playing") return;
  audio.hurt();
  if (state.bloom) {
    state.bloom = false;
    player.h = 1.52;
    player.invuln = 1.3;
    player.hurtTimer = 0.4;
    toast("Ember Bloom faded");
    return;
  }
  state.lives -= 1;
  refreshHud();
  audio.die();
  burst(player.x, player.y + 0.8, "#ffffff", 16);
  if (state.lives <= 0) {
    state.mode = "over";
    hide(ui.hud);
    show(ui.over);
    audio.stopMusic();
  } else {
    resetPlayer(state.checkpoint);
    toast("Courier down");
  }
}

function collect(p: Pickup): void {
  p.taken = true;
  p.mesh.visible = false;
  if (p.kind === "shard") {
    state.shards += 1;
    state.totalShards += 1;
    state.score += 100;
    state.charge = Math.min(1, state.charge + 0.08);
    audio.shard();
    if (state.totalShards % 50 === 0) {
      state.lives += 1;
      toast("Extra life");
    }
  } else if (p.kind === "prism") {
    state.prismsGot += 1;
    state.score += 1000;
    audio.prism();
    toast(`Sun Prism ${state.prismsGot}/3`);
  } else {
    state.bloom = true;
    player.h = 1.72;
    state.score += 500;
    audio.power();
    toast("Ember Bloom — press J to cast");
  }
  burst(p.x, p.y, "#ffe08a", 12);
  refreshHud();
}

function hitBlock(block: Block): void {
  if (block.used && block.kind === "sigil") return;
  block.bump = 0.18;
  audio.bump();
  if (block.kind === "sigil" && !block.used) {
    block.used = true;
    block.mesh.material = mats.sigilUsed;
    const loot: PickupKind = block.loot === "bloom" && !state.bloom ? "bloom" : "shard";
    spawnPickup(loot, block.x, block.y + 1.05);
    const spawned = pickups[pickups.length - 1];
    spawned.vy = 3.2;
    spawned.pop = true;
  }
}

function tryGoal(): void {
  const current = requireLevel();
  if (Math.abs(player.x - current.goal.x) < 0.7 && player.y < 5.4) {
    state.mode = "clear";
    state.score += 2000 + state.prismsGot * 500;
    audio.clear();
    audio.stopMusic();
    hide(ui.hud);
    ui.clearTitle.textContent = `${current.name} restored`;
    ui.clearStats.textContent = `Score ${state.score} · Shards ${state.shards} · Prisms ${state.prismsGot}/3`;
    show(ui.clear);
  }
}

function shootSpark(): void {
  if (!state.bloom || sparks.length > 3) return;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mats.glow);
  mesh.position.set(player.x + player.facing * 0.4, player.y + 0.9, 0);
  world.add(mesh);
  sparks.push({ mesh, x: mesh.position.x, y: mesh.position.y, vx: player.facing * 11, vy: 1.5, life: 1.4 });
  audio.dash();
}

function updateMovers(dt: number): void {
  const current = requireLevel();
  for (const m of movers) {
    if (isCloudMover(m)) {
      m.cloud.position.x += m.speed * dt;
      if (m.cloud.position.x > current.goal.x + 20) m.cloud.position.x = -16;
      continue;
    }
    m.t += dt * m.speed;
    const off = Math.sin(m.t) * m.range;
    const nx = m.axis === "x" ? m.baseX + off : m.baseX;
    const ny = m.axis === "y" ? m.baseY + off : m.baseY;
    m.dx = nx - m.collider.x;
    m.dy = ny - m.collider.y;
    m.collider.x = nx;
    m.collider.y = ny;
    if (m.collider.mesh) {
      m.collider.mesh.position.x = nx;
      m.collider.mesh.position.y = ny;
    }
  }
}

function resolvePlayer(dt: number): void {
  const current = requireLevel();
  const left = keys.has("KeyA") || keys.has("ArrowLeft");
  const right = keys.has("KeyD") || keys.has("ArrowRight");
  const jumpHeld = keys.has("Space") || keys.has("KeyW") || keys.has("ArrowUp");
  const jumpPress = pressed.has("Space") || pressed.has("KeyW") || pressed.has("ArrowUp");

  if (left) player.facing = -1;
  if (right) player.facing = 1;

  if (player.dash > 0) {
    player.dash -= dt;
    player.vx = player.facing * 15.5;
    player.dashing = true;
  } else {
    player.dashing = false;
    const accel = player.grounded ? 52 : 30;
    const max = player.grounded ? 7.6 : 7.2;
    if (left) player.vx -= accel * dt;
    if (right) player.vx += accel * dt;
    if (!left && !right && player.grounded) {
      const fr = 46 * dt;
      if (Math.abs(player.vx) <= fr) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * fr;
    }
    player.vx = THREE.MathUtils.clamp(player.vx, -max, max);
  }

  if (jumpPress) player.jumpBuf = 0.12;
  player.jumpBuf -= dt;
  player.coyote -= dt;
  if (player.grounded) player.coyote = 0.1;

  if (player.jumpBuf > 0 && player.coyote > 0) {
    player.vy = state.bloom ? 13.6 : 12.8;
    player.grounded = false;
    player.coyote = 0;
    player.jumpBuf = 0;
    audio.jump();
  }
  if (!jumpHeld && player.vy > 4) player.vy *= 0.55;

  if (pressed.has("ShiftLeft") || pressed.has("ShiftRight")) {
    if (state.charge >= 1 && player.dash <= 0) {
      state.charge = 0;
      player.dash = 0.16;
      player.invuln = Math.max(player.invuln, 0.18);
      audio.dash();
      burst(player.x, player.y + 0.7, "#ffe08a", 10);
    }
  }
  if (pressed.has("KeyJ") || pressed.has("KeyF")) shootSpark();

  player.vy -= 36 * dt;
  player.vy = Math.max(player.vy, -28);

  const wasGrounded = player.grounded;
  player.grounded = false;

  player.x += player.vx * dt;
  for (const c of colliders) {
    if (!c.solid) continue;
    if (!aabb(player.x - player.w / 2, player.y, player.w, player.h, c)) continue;
    if (c.oneWay) continue;
    if (player.vx > 0) player.x = c.x - player.w / 2;
    else if (player.vx < 0) player.x = c.x + c.w + player.w / 2;
    player.vx = 0;
  }

  const prevBottom = player.y;
  player.y += player.vy * dt;
  let carried: PlatformMover | null = null;
  for (const c of colliders) {
    if (!c.solid) continue;
    if (!aabb(player.x - player.w / 2, player.y, player.w, player.h, c)) continue;
    if (c.oneWay) {
      const feetWereAbove = prevBottom >= c.y + c.h - 0.08;
      if (!(player.vy <= 0 && feetWereAbove)) continue;
    }
    if (player.vy <= 0) {
      player.y = c.y + c.h;
      player.vy = 0;
      player.grounded = true;
      if (c.mover) carried = c.mover;
    } else {
      player.y = c.y - player.h;
      player.vy = 0;
      if (c.block) {
        const block = blocks.find((b) => b.collider === c);
        if (block) hitBlock(block);
      }
    }
  }
  if (carried) {
    player.x += carried.dx;
    player.y += carried.dy;
  }

  if (player.grounded && !wasGrounded) {
    player.landSquash = 1;
    audio.land();
    if (player.airTime > 0.38) spawnEcho();
    player.airTime = 0;
  }
  if (!player.grounded) {
    player.airTime += dt;
    trail.push({ x: player.x, y: player.y });
    if (trail.length > 18) trail.shift();
  }

  player.landSquash = Math.max(0, player.landSquash - dt * 4);
  player.invuln = Math.max(0, player.invuln - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);

  if (player.y < current.killY) hurtPlayer();

  for (const cp of current.checkpoints) {
    if (player.x > cp.x && state.checkpoint.x < cp.x) {
      state.checkpoint = { ...cp };
      toast("Lantern checkpoint");
    }
  }
}

function updateEnemies(dt: number): void {
  const current = requireLevel();
  for (const e of enemies) {
    if (!e.alive) continue;
    e.t += dt;
    if (e.type === "wisp") {
      e.x += e.vx * dt;
      if (e.x < e.min || e.x > e.max) e.vx *= -1;
      e.y = e.baseY + Math.sin(e.t * 2.2) * 0.45;
    } else if (e.shell && e.type === "shell") {
      e.x += e.vx * dt;
      if (e.x < e.min || e.x > e.max) e.vx *= -1;
    } else {
      e.vy -= 36 * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      let grounded = false;
      for (const c of colliders) {
        if (!c.solid || c.oneWay) continue;
        const ew = e.type === "warden" ? 1.5 : 0.7;
        const eh = e.type === "warden" ? 2.4 : 0.7;
        if (!aabb(e.x - ew / 2, e.y, ew, eh, c)) continue;
        if (e.vy <= 0 && e.y + 0.4 > c.y + c.h - 0.3) {
          e.y = c.y + c.h;
          e.vy = 0;
          grounded = true;
        }
      }
      if (!grounded && e.y < current.killY) e.alive = false;
      if (e.x < e.min || e.x > e.max) e.vx *= -1;
      if (e.type === "warden" && Math.sin(e.t * 0.7) > 0.96 && grounded) e.vy = 8;
    }

    e.mesh.position.set(e.x, e.y, 0);
    e.mesh.rotation.y = e.vx >= 0 ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28;
    const data = enemyData(e.mesh);
    if (e.type === "burr" && data.body) data.body.scale.y = 0.85 + Math.sin(e.t * 8) * 0.04;
    if (e.type === "wisp") e.mesh.rotation.y = e.t;
    if (e.type === "warden" && data.armL && data.armR) {
      data.armL.rotation.x = Math.sin(e.t * 3) * 0.2;
      data.armR.rotation.x = -Math.sin(e.t * 3) * 0.2;
    }
    if (e.shell) {
      if (data.head) data.head.visible = false;
      e.mesh.scale.setScalar(0.92);
    }

    const scale = e.type === "burr" ? 1.28 : e.type === "shell" ? 1.22 : 1;
    const ew = (e.type === "warden" ? 1.5 : 0.78) * scale;
    const eh = (e.type === "warden" ? 2.4 : e.type === "wisp" ? 0.7 : 0.78) * scale;
    const ey = e.type === "wisp" ? e.y + 0.2 : e.y;
    if (!aabb(player.x - player.w / 2, player.y, player.w, player.h, { x: e.x - ew / 2, y: ey, w: ew, h: eh })) continue;

    const stomping = player.vy <= 2.2 && player.y >= ey + eh * 0.38;
    if (stomping) {
      audio.stomp();
      player.vy = 9.2;
      player.grounded = false;
      if (e.type === "warden") {
        e.hp -= 1;
        e.hurt = 0.3;
        burst(e.x, e.y + 1.6, "#ffb347", 14);
        if (e.hp <= 0) {
          e.alive = false;
          e.mesh.visible = false;
          state.score += 3000;
          toast("Kiln Warden falls");
        }
      } else if (e.type === "shell" && !e.shell) {
        e.shell = true;
        e.vx = player.facing * 8;
        state.score += 200;
      } else {
        e.alive = false;
        e.mesh.visible = false;
        state.score += 200;
        burst(e.x, e.y + 0.4, "#d7e8a0", 10);
      }
      refreshHud();
    } else if (e.shell && e.type === "shell") {
      e.vx = player.facing * 9;
    } else {
      hurtPlayer();
    }
  }
}

function updatePickups(dt: number): void {
  for (const p of pickups) {
    if (p.taken) continue;
    p.bob += dt * 3;
    if (p.pop) {
      p.vy = (p.vy ?? 0) - 18 * dt;
      p.y += p.vy * dt;
      if (p.vy < 0 && p.y <= (p.rest ?? p.y)) {
        p.pop = false;
      }
      p.rest = p.rest ?? p.y - 0.9;
      if (!p.pop) p.y = Math.max(p.y, p.rest);
    }
    p.mesh.position.set(p.x, p.y + Math.sin(p.bob) * 0.08, 0);
    p.mesh.rotation.y += dt * 2.2;
    if (aabb(player.x - player.w / 2, player.y, player.w, player.h, { x: p.x - 0.3, y: p.y - 0.3, w: 0.6, h: 0.6 })) {
      collect(p);
    }
  }
}

function updateSparks(dt: number): void {
  const current = requireLevel();
  for (const s of sparks) {
    s.life -= dt;
    s.vy -= 10 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.mesh.position.set(s.x, s.y, 0);
    for (const c of colliders) {
      if (c.solid && aabb(s.x - 0.1, s.y - 0.1, 0.2, 0.2, c)) s.life = 0;
    }
    for (const e of enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - s.x, e.y + 0.5 - s.y) < 0.7) {
        e.alive = e.type === "warden";
        if (e.type === "warden") {
          e.hp -= 1;
          if (e.hp <= 0) {
            e.alive = false;
            e.mesh.visible = false;
            state.score += 3000;
          }
        } else {
          e.mesh.visible = false;
          state.score += 150;
        }
        s.life = 0;
        burst(s.x, s.y, "#ffb347", 8);
      }
    }
    if (s.y < current.killY) s.life = 0;
    if (s.life <= 0) s.mesh.visible = false;
  }
  sparks = sparks.filter((s) => s.life > 0);
}

function updateEchoes(dt: number): void {
  for (const e of echoes) {
    e.life -= dt;
    e.mesh.material = mats.echo;
    e.mesh.scale.setScalar(Math.max(0.2, e.life / 1.7));
    if (e.life <= 0) {
      e.mesh.visible = false;
      e.collider.solid = false;
    }
  }
}

function updateBlocks(dt: number): void {
  for (const b of blocks) {
    if (b.bump > 0) {
      b.bump -= dt;
      b.mesh.position.y = b.y + Math.sin((0.18 - b.bump) * 20) * 0.12;
    } else {
      b.mesh.position.y = b.y;
    }
  }
}

function updateParticles(dt: number): void {
  for (const p of particles) {
    p.life -= dt;
    p.vy -= 8 * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.scale.setScalar(Math.max(0.01, p.life * 2));
    if (p.life <= 0) p.mesh.visible = false;
  }
  particles = particles.filter((p) => p.life > 0);
}

function updateCamera(dt: number): void {
  const lookX = player.x + player.facing * 1.8;
  const camX = lookX + 0.6;
  const camY = player.y + 2.55;
  camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 3.2);
  camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 3.2);
  camera.position.z += (8.1 - camera.position.z) * Math.min(1, dt * 3);
  camera.lookAt(lookX, player.y + 1.25, 0);
  sun.position.set(player.x + 10, 18, 12);
  sun.target.position.set(player.x, 0, 0);
}

function titleCamera(dt: number): void {
  elapsed += dt;
  camera.position.x = 7.2 + Math.sin(elapsed * 0.15) * 1.6;
  camera.position.y = 3.8;
  camera.position.z = 9.4;
  camera.lookAt(5.2, 1.8, 0);
}

function tick(): void {
  try {
    tickFrame();
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(tick);
}

function tickFrame(): void {
  const dt = Math.min(0.033, clock.getDelta());
  elapsed += dt;

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) hide(ui.toast);
  }

  if (state.mode === "title" || state.mode === "how") {
    titleCamera(dt);
    animateHero(player.mesh, { ...player, vx: 0, grounded: true, vy: 0, dashing: false, hurtTimer: 0, landSquash: 0 }, elapsed, dt);
    player.mesh.position.set(player.x, player.y, 0);
    if (banner) waveBanner(bannerData(banner).cloth, elapsed);
  } else if (state.mode === "playing") {
    if (pressed.has("Escape")) {
      state.mode = "paused";
      show(ui.pause);
    } else {
      updateMovers(dt);
      resolvePlayer(dt);
      updateEnemies(dt);
      updatePickups(dt);
      updateSparks(dt);
      updateEchoes(dt);
      updateBlocks(dt);
      updateParticles(dt);
      tryGoal();
      player.mesh.position.set(player.x, player.y, 0);
      player.mesh.visible = player.invuln <= 0 || Math.sin(elapsed * 22) > -0.15;
      animateHero(player.mesh, player, elapsed, dt);
      if (banner) waveBanner(bannerData(banner).cloth, elapsed);
      updateCamera(dt);
      refreshHud();
    }
  } else if (state.mode === "paused") {
    if (pressed.has("Escape")) {
      state.mode = "playing";
      hide(ui.pause);
    }
  } else {
    updateCamera(dt);
  }

  pressed.clear();
  composer.render();
}

function startRun(): void {
  audio.resume();
  state.lives = 3;
  state.score = 0;
  state.shards = 0;
  state.totalShards = 0;
  state.charge = 0;
  state.bloom = false;
  player.h = 1.52;
  hideAllScreens();
  show(ui.hud);
  state.mode = "playing";
  loadLevel(0);
}

function nextLevel(): void {
  hideAllScreens();
  if (state.levelIndex >= LEVELS.length - 1) {
    state.mode = "win";
    ui.winStats.textContent = `Final score ${state.score}. The lanterns burn again.`;
    show(ui.win);
    return;
  }
  state.bloom = false;
  player.h = 1.52;
  show(ui.hud);
  state.mode = "playing";
  loadLevel(state.levelIndex + 1, true);
}

el<HTMLButtonElement>("btn-start").onclick = startRun;
el<HTMLButtonElement>("btn-how").onclick = () => {
  hide(ui.title);
  show(ui.how);
  state.mode = "how";
};
el<HTMLButtonElement>("btn-how-back").onclick = () => {
  hide(ui.how);
  show(ui.title);
  state.mode = "title";
};
el<HTMLButtonElement>("btn-resume").onclick = () => {
  hide(ui.pause);
  state.mode = "playing";
};
el<HTMLButtonElement>("btn-restart").onclick = () => {
  hide(ui.pause);
  state.mode = "playing";
  loadLevel(state.levelIndex, true);
};
el<HTMLButtonElement>("btn-quit").onclick = () => {
  hideAllScreens();
  hide(ui.hud);
  show(ui.title);
  state.mode = "title";
  audio.stopMusic();
  loadLevel(0);
};
el<HTMLButtonElement>("btn-next").onclick = nextLevel;
el<HTMLButtonElement>("btn-retry").onclick = startRun;
el<HTMLButtonElement>("btn-over-title").onclick = () => {
  hideAllScreens();
  show(ui.title);
  state.mode = "title";
  loadLevel(0);
};
el<HTMLButtonElement>("btn-win-title").onclick = () => {
  hideAllScreens();
  show(ui.title);
  state.mode = "title";
  loadLevel(0);
};

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

loadLevel(0);
refreshHud();
window.__debug = () => ({
  mode: state.mode,
  x: player.x,
  y: player.y,
  vx: player.vx,
  vy: player.vy,
  grounded: player.grounded,
  lives: state.lives,
  score: state.score,
  shards: state.shards,
  cam: camera.position.toArray(),
  visible: player.mesh.visible,
  scale: player.mesh.scale.toArray(),
  children: world.children.length,
});
requestAnimationFrame(tick);
