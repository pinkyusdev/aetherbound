import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Materials } from "./textures";
import type { BannerUserData, EnemyUserData, HeroAnimState, HeroRig, LimbUserData, ThemeDef } from "./types";
import { isHeroRig } from "./types";

function mesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function limbData(group: THREE.Group): LimbUserData {
  return group.userData as LimbUserData;
}

export function createHero(mats: Materials): THREE.Group {
  const root = new THREE.Group();
  root.name = "hero";

  const hips = new THREE.Group();
  hips.position.y = 0.78;
  root.add(hips);

  const torso = new THREE.Group();
  torso.position.y = 0.18;
  hips.add(torso);

  const body = mesh(new THREE.CapsuleGeometry(0.22, 0.28, 6, 12), mats.shirt, 0, 0.22, 0);
  torso.add(body);
  const vest = mesh(new THREE.CapsuleGeometry(0.235, 0.18, 6, 12), mats.vest, 0, 0.2, 0.01);
  vest.scale.set(1.02, 0.92, 1.05);
  torso.add(vest);
  const belt = mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 18), mats.boot, 0, 0.02, 0);
  belt.rotation.x = Math.PI / 2;
  torso.add(belt);
  torso.add(mesh(new THREE.BoxGeometry(0.08, 0.07, 0.04), mats.gold, 0, 0.02, 0.2));
  const collar = mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 16), mats.shirt, 0, 0.42, 0.02);
  collar.rotation.x = Math.PI / 2;
  torso.add(collar);
  for (const sx of [-0.07, 0.07]) {
    torso.add(mesh(new THREE.SphereGeometry(0.025, 10, 10), mats.gold, sx, 0.18, 0.22));
  }

  const head = new THREE.Group();
  head.position.y = 0.58;
  torso.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.2, 24, 18), mats.skin, 0, 0.16, 0));
  head.add(mesh(new THREE.SphereGeometry(0.055, 12, 10), mats.skin, 0, 0.14, 0.18));
  const earL = mesh(new THREE.SphereGeometry(0.045, 10, 10), mats.skinDeep, -0.19, 0.16, 0);
  const earR = mesh(new THREE.SphereGeometry(0.045, 10, 10), mats.skinDeep, 0.19, 0.16, 0);
  head.add(earL, earR);

  for (const sx of [-0.07, 0.07]) {
    head.add(mesh(new THREE.SphereGeometry(0.038, 12, 10), mats.eyeWhite, sx, 0.18, 0.165));
    head.add(mesh(new THREE.SphereGeometry(0.02, 10, 10), mats.eyeIris, sx, 0.18, 0.195));
    head.add(mesh(new THREE.SphereGeometry(0.01, 8, 8), mats.pupil, sx, 0.18, 0.21));
    head.add(mesh(new THREE.SphereGeometry(0.006, 8, 8), mats.eyeWhite, sx + 0.008, 0.188, 0.216));
  }
  const browL = mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 8), mats.hair, -0.07, 0.23, 0.17);
  const browR = mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 8), mats.hair, 0.07, 0.23, 0.17);
  browL.rotation.z = 0.3;
  browR.rotation.z = -0.3;
  head.add(browL, browR);
  const smile = mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 12, Math.PI), mats.skinDeep, 0, 0.09, 0.16);
  smile.rotation.x = Math.PI;
  head.add(smile);

  const hair = mesh(new THREE.SphereGeometry(0.205, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair, 0, 0.2, -0.02);
  head.add(hair);
  const cap = mesh(new THREE.SphereGeometry(0.215, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.cap, 0, 0.24, 0);
  head.add(cap);
  const brim = mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.03, 24), mats.capBrim, 0, 0.23, 0.08);
  brim.scale.set(1, 1, 1.15);
  head.add(brim);
  head.add(mesh(new THREE.SphereGeometry(0.03, 10, 10), mats.gold, 0, 0.4, 0.02));

  function makeArm(side: number): THREE.Group {
    const arm = new THREE.Group();
    arm.position.set(side * 0.28, 0.36, 0);
    const upper = mesh(new THREE.CapsuleGeometry(0.055, 0.16, 4, 8), mats.shirt, 0, -0.12, 0);
    const lower = new THREE.Group();
    lower.position.y = -0.26;
    lower.add(mesh(new THREE.CapsuleGeometry(0.048, 0.14, 4, 8), mats.skin, 0, -0.1, 0));
    lower.add(mesh(new THREE.SphereGeometry(0.055, 10, 10), mats.skin, 0, -0.22, 0));
    arm.add(upper, lower);
    limbData(arm).lower = lower;
    return arm;
  }

  function makeLeg(side: number): THREE.Group {
    const leg = new THREE.Group();
    leg.position.set(side * 0.1, 0, 0);
    leg.add(mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 8), mats.pants, 0, -0.18, 0));
    const shin = new THREE.Group();
    shin.position.y = -0.34;
    shin.add(mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), mats.pants, 0, -0.12, 0));
    const boot = mesh(new RoundedBoxGeometry(0.16, 0.12, 0.26, 3, 0.04), mats.boot, 0, -0.26, 0.04);
    shin.add(boot);
    shin.add(mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.08, 12), mats.boot, 0, -0.18, 0));
    leg.add(shin);
    limbData(leg).shin = shin;
    return leg;
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  torso.add(leftArm, rightArm);
  hips.add(leftLeg, rightLeg);

  const satchel = mesh(new RoundedBoxGeometry(0.16, 0.18, 0.08, 2, 0.03), mats.boot, -0.2, 0.08, -0.16);
  torso.add(satchel);
  torso.add(mesh(new THREE.TorusGeometry(0.2, 0.015, 8, 16, Math.PI), mats.boot, 0, 0.28, -0.02));

  const rig: HeroRig = { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg };
  root.userData = rig;
  return root;
}

export function animateHero(hero: THREE.Group, state: HeroAnimState, t: number, dt: number): void {
  if (!isHeroRig(hero.userData)) return;
  const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg } = hero.userData;
  const leftShin = limbData(leftLeg).shin;
  const rightShin = limbData(rightLeg).shin;
  if (!leftShin || !rightShin) return;

  const speed = Math.min(1, Math.abs(state.vx) / 7);
  const walk = t * (8 + speed * 6);
  const grounded = state.grounded;
  const jumping = !grounded && state.vy > 0.4;
  const falling = !grounded && state.vy <= 0.4;

  const targetYaw = state.facing > 0 ? Math.PI / 2 - 0.32 : -Math.PI / 2 + 0.32;
  hero.rotation.y += (targetYaw - hero.rotation.y) * Math.min(1, dt * 10);

  const breathe = Math.sin(t * 2.2) * 0.012;
  torso.position.y = 0.18 + breathe;
  head.rotation.y = Math.sin(t * 0.7) * 0.05;

  if (state.hurtTimer > 0) {
    torso.rotation.z = Math.sin(t * 28) * 0.12;
  } else {
    torso.rotation.z *= 0.85;
  }

  if (grounded && speed > 0.08) {
    const swing = Math.sin(walk) * 0.7 * speed;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftShin.rotation.x = Math.max(0, -swing) * 0.6;
    rightShin.rotation.x = Math.max(0, swing) * 0.6;
    leftArm.rotation.x = -swing * 0.8;
    rightArm.rotation.x = swing * 0.8;
    hips.position.y = 0.78 + Math.abs(Math.sin(walk)) * 0.03 * speed;
    torso.rotation.x = 0.08 * speed;
  } else if (jumping) {
    leftLeg.rotation.x = -0.5;
    rightLeg.rotation.x = 0.35;
    leftArm.rotation.x = -0.9;
    rightArm.rotation.x = -0.7;
    torso.rotation.x = -0.08;
    hips.position.y = 0.82;
  } else if (falling) {
    leftLeg.rotation.x = 0.25;
    rightLeg.rotation.x = -0.15;
    leftArm.rotation.x = 0.45;
    rightArm.rotation.x = 0.35;
    torso.rotation.x = 0.1;
  } else {
    leftLeg.rotation.x *= 0.8;
    rightLeg.rotation.x *= 0.8;
    leftArm.rotation.x = Math.sin(t * 1.6) * 0.06;
    rightArm.rotation.x = -Math.sin(t * 1.6) * 0.06;
    leftShin.rotation.x *= 0.8;
    rightShin.rotation.x *= 0.8;
    hips.position.y += (0.78 - hips.position.y) * 0.2;
    torso.rotation.x *= 0.8;
  }

  if (state.dashing) {
    torso.rotation.x = 0.35;
    leftArm.rotation.x = 0.8;
    rightArm.rotation.x = 0.8;
  }

  const squash = state.landSquash;
  const base = 1.12;
  hero.scale.set(base + squash * 0.18, base - squash * 0.22, base + squash * 0.18);
}

export function createBurr(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.38, 20, 16), mats.moss, 0, 0.38, 0);
  body.scale.set(1.15, 0.85, 1);
  g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.16, 12, 10), mats.mossDark, 0.18, 0.42, 0.22));
  g.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), mats.mossDark, -0.2, 0.3, 0.18));
  const mask = mesh(new THREE.SphereGeometry(0.24, 16, 12), mats.cream, 0, 0.42, 0.24);
  mask.scale.set(1.05, 0.9, 0.62);
  g.add(mask);
  for (const sx of [-0.08, 0.08]) {
    g.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.eyeWhite, sx, 0.46, 0.38));
    g.add(mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.pupil, sx, 0.46, 0.42));
  }
  const brow = mesh(new THREE.CapsuleGeometry(0.015, 0.16, 4, 6), mats.hair, 0, 0.52, 0.32);
  brow.rotation.z = Math.PI / 2;
  g.add(brow);
  g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mats.boot, -0.16, 0.1, 0.08));
  g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mats.boot, 0.16, 0.1, 0.08));
  const data: EnemyUserData = { kind: "burr", body };
  g.userData = data;
  g.scale.setScalar(1.28);
  return g;
}

export function createShellback(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.4, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.shell, 0, 0.28, 0);
  shell.scale.set(1.15, 0.9, 1);
  g.add(shell);
  g.add(mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 20), mats.gold, 0, 0.28, 0));
  const head = new THREE.Group();
  head.position.set(0.34, 0.28, 0);
  head.add(mesh(new THREE.SphereGeometry(0.14, 12, 10), mats.beetle));
  head.add(mesh(new THREE.SphereGeometry(0.03, 8, 8), mats.pupil, 0.08, 0.04, 0.08));
  head.add(mesh(new THREE.SphereGeometry(0.03, 8, 8), mats.pupil, 0.08, 0.04, -0.08));
  g.add(head);
  const feet: Array<[number, number]> = [[-0.16, 0.16], [-0.16, -0.16], [0.12, 0.16], [0.12, -0.16]];
  for (const [x, z] of feet) {
    g.add(mesh(new THREE.SphereGeometry(0.07, 8, 8), mats.beetle, x, 0.08, z));
  }
  const data: EnemyUserData = { kind: "shell", head, shell };
  g.userData = data;
  g.scale.setScalar(1.22);
  return g;
}

export function createWisp(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  const core = mesh(new THREE.SphereGeometry(0.22, 16, 12), mats.glow, 0, 0.5, 0);
  g.add(core);
  const halo = mesh(new THREE.SphereGeometry(0.34, 16, 12), mats.echo, 0, 0.5, 0);
  halo.castShadow = false;
  g.add(halo);
  const data: EnemyUserData = { kind: "wisp", core };
  g.userData = data;
  return g;
}

export function createWarden(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  const body = mesh(new RoundedBoxGeometry(1.5, 1.7, 1.1, 4, 0.18), mats.warden, 0, 1.15, 0);
  g.add(body);
  g.add(mesh(new RoundedBoxGeometry(0.9, 0.7, 0.8, 3, 0.12), mats.warden, 0, 2.2, 0.05));
  g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mats.crack, -0.18, 2.22, 0.4));
  g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mats.crack, 0.18, 2.22, 0.4));
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), mats.crack, 0, 1.2, 0.56));
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), mats.crack, 0, 1.35, 0.56));
  const armL = mesh(new RoundedBoxGeometry(0.38, 1.1, 0.38, 3, 0.08), mats.warden, -1.0, 1.1, 0);
  const armR = mesh(new RoundedBoxGeometry(0.38, 1.1, 0.38, 3, 0.08), mats.warden, 1.0, 1.1, 0);
  g.add(armL, armR);
  g.add(mesh(new RoundedBoxGeometry(0.5, 0.4, 0.7, 3, 0.08), mats.stone, -0.38, 0.22, 0.05));
  g.add(mesh(new RoundedBoxGeometry(0.5, 0.4, 0.7, 3, 0.08), mats.stone, 0.38, 0.22, 0.05));
  const data: EnemyUserData = { kind: "warden", armL, armR, hp: 3 };
  g.userData = data;
  return g;
}

export function createShard(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  const coin = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 22), mats.gold, 0, 0, 0);
  coin.rotation.z = Math.PI / 2;
  g.add(coin);
  g.add(mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 16), mats.metal, 0, 0, 0));
  g.add(mesh(new THREE.OctahedronGeometry(0.1), mats.glow, 0, 0, 0.05));
  return g;
}

export function createPrism(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.OctahedronGeometry(0.28), mats.prism));
  g.add(mesh(new THREE.OctahedronGeometry(0.14), mats.glow));
  return g;
}

export function createBloom(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.16, 12, 10), mats.bloom, 0, 0.16, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = mesh(new THREE.SphereGeometry(0.1, 10, 8), mats.vest, Math.cos(a) * 0.16, 0.16, Math.sin(a) * 0.16);
    petal.scale.set(1.2, 0.45, 0.8);
    g.add(petal);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8), mats.moss, 0, 0.02, 0));
  return g;
}

export function createPipe(mats: Materials, h: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, h, 24), mats.pipe, 0, h / 2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.28, 24), mats.pipe, 0, h + 0.05, 0));
  g.add(mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 24), mats.gold, 0, h + 0.16, 0));
  return g;
}

export function createBanner(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 5.2, 12), mats.metal, 0, 2.6, 0));
  g.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), mats.gold, 0, 5.25, 0));
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9, 12, 6), mats.banner);
  cloth.position.set(0.78, 4.4, 0);
  cloth.castShadow = true;
  g.add(cloth);
  const data: BannerUserData = { cloth };
  g.userData = data;
  return g;
}

export function createCloud(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: "#f7f4ee",
    roughness: 1,
    transparent: true,
    opacity: 0.9,
  });
  const blobs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.1],
    [0.9, 0.1, 0.1, 0.8],
    [-0.85, 0.05, -0.1, 0.75],
    [0.3, 0.35, 0, 0.7],
    [-0.2, 0.28, 0.15, 0.6],
  ];
  for (const [x, y, z, s] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), mat);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

export function createHill(color: string, scale = 1): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.96 });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
  m.scale.set(8 * scale, 3.2 * scale, 5 * scale);
  m.receiveShadow = true;
  return m;
}

export function createTree(mats: Materials): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.3, 8), mats.wood, 0, 0.65, 0));
  g.add(mesh(new THREE.SphereGeometry(0.7, 12, 10), mats.moss, 0, 1.55, 0));
  g.add(mesh(new THREE.SphereGeometry(0.5, 12, 10), mats.mossDark, 0.28, 1.75, 0.1));
  g.add(mesh(new THREE.SphereGeometry(0.46, 12, 10), mats.grass, -0.26, 1.7, -0.08));
  return g;
}

export function createSkyDome(theme: ThemeDef): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(theme.skyTop) },
      midColor: { value: new THREE.Color(theme.skyMid) },
      botColor: { value: new THREE.Color(theme.skyBot) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 col = mix(botColor, midColor, smoothstep(-0.42, -0.02, h));
        col = mix(col, topColor, smoothstep(-0.04, 0.48, h));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), mat);
  dome.frustumCulled = false;
  return dome;
}

export function waveBanner(cloth: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>, t: number): void {
  const pos = cloth.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin(t * 4 + x * 3 + y) * 0.08 * (x + 0.75));
  }
  pos.needsUpdate = true;
  cloth.geometry.computeVertexNormals();
}

export function enemyData(mesh: THREE.Group): EnemyUserData {
  return mesh.userData as EnemyUserData;
}

export function bannerData(mesh: THREE.Group): BannerUserData {
  return mesh.userData as BannerUserData;
}
