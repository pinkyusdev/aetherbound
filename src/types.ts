import type * as THREE from "three";

export type GameMode = "title" | "how" | "playing" | "paused" | "clear" | "over" | "win";
export type PlatformType = "ground" | "float" | "brick" | "stone" | "move";
export type BlockKind = "sigil" | "brick";
export type LootKind = "shard" | "bloom";
export type PickupKind = "shard" | "prism" | "bloom";
export type EnemyType = "burr" | "shell" | "wisp" | "warden";
export type HazardKind = "water" | "lava" | "void";
export type MusicTheme = "day" | "night";
export type MoveAxis = "x" | "y";

export interface Vec2 {
  x: number;
  y: number;
}

export interface ThemeDef {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  fog: string;
  sun: string;
  ambient: string;
  hill: string;
  hillFar: string;
  hazard: HazardKind;
  music: MusicTheme;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  type: PlatformType;
  range?: number;
  speed?: number;
  axis?: MoveAxis;
}

export interface BlockDef {
  x: number;
  y: number;
  kind: BlockKind;
  loot?: LootKind;
}

export interface PipeDef {
  x: number;
  y: number;
  h: number;
}

export interface EnemyDef {
  type: EnemyType;
  x: number;
  y: number;
  min: number;
  max: number;
}

export interface LevelDef {
  id: number;
  name: string;
  theme: ThemeDef;
  spawn: Vec2;
  goal: Vec2;
  killY: number;
  platforms: PlatformDef[];
  blocks: BlockDef[];
  pipes: PipeDef[];
  shards: Array<[number, number]>;
  prisms: Array<[number, number]>;
  enemies: EnemyDef[];
  checkpoints: Vec2[];
}

export interface HeroRig {
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export interface HeroAnimState {
  vx: number;
  vy: number;
  facing: number;
  grounded: boolean;
  dashing: boolean;
  hurtTimer: number;
  landSquash: number;
}

export interface LimbUserData {
  shin?: THREE.Group;
  lower?: THREE.Group;
}

export interface EnemyUserData {
  kind?: EnemyType;
  body?: THREE.Mesh;
  head?: THREE.Group;
  shell?: THREE.Mesh;
  core?: THREE.Mesh;
  armL?: THREE.Mesh;
  armR?: THREE.Mesh;
  hp?: number;
}

export interface BannerUserData {
  cloth: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>;
}

export interface Collider {
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
  oneWay?: boolean;
  mesh?: THREE.Object3D;
  mover?: PlatformMover | null;
  block?: boolean;
  echo?: boolean;
  goal?: boolean;
}

export interface PlatformMover {
  collider: Collider;
  baseX: number;
  baseY: number;
  range: number;
  speed: number;
  axis: MoveAxis;
  t: number;
  dx: number;
  dy: number;
}

export interface CloudMover {
  cloud: THREE.Group;
  speed: number;
}

export type Mover = PlatformMover | CloudMover;

export interface Pickup {
  kind: PickupKind;
  x: number;
  y: number;
  mesh: THREE.Group;
  taken: boolean;
  bob: number;
  pop?: boolean;
  vy?: number;
  rest?: number;
}

export interface Enemy extends EnemyDef {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  alive: boolean;
  shell: boolean;
  hurt: number;
  hp: number;
  baseY: number;
  t: number;
}

export interface Block extends BlockDef {
  mesh: THREE.Mesh;
  used: boolean;
  bump: number;
  collider: Collider;
}

export interface Echo {
  mesh: THREE.Mesh;
  collider: Collider;
  life: number;
}

export interface Spark {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  life: number;
}

export interface PlayerState extends HeroAnimState {
  x: number;
  y: number;
  w: number;
  h: number;
  coyote: number;
  jumpBuf: number;
  airTime: number;
  dash: number;
  invuln: number;
  mesh: THREE.Group;
}

export interface GameState {
  mode: GameMode;
  levelIndex: number;
  lives: number;
  score: number;
  shards: number;
  totalShards: number;
  prismsGot: number;
  charge: number;
  bloom: boolean;
  checkpoint: Vec2;
}

export function isCloudMover(mover: Mover): mover is CloudMover {
  return "cloud" in mover;
}

export function isHeroRig(data: unknown): data is HeroRig {
  if (!data || typeof data !== "object") return false;
  const rig = data as Partial<HeroRig>;
  return Boolean(rig.hips && rig.torso && rig.head && rig.leftArm && rig.rightArm && rig.leftLeg && rig.rightLeg);
}
