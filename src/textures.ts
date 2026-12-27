import * as THREE from "three";
import type { ThemeDef } from "./types";

function canvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return [c, ctx];
}

function toTexture(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function noise(ctx: CanvasRenderingContext2D, size: number, alpha = 18): void {
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * alpha;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

export function makeGrassTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#6faf4a");
  g.addColorStop(0.45, "#4f8d36");
  g.addColorStop(1, "#3d6f2c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle = `rgba(${70 + Math.random() * 50}, ${120 + Math.random() * 70}, ${40 + Math.random() * 30}, 0.45)`;
    ctx.lineWidth = 1 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y - 8, x + (Math.random() * 6 - 3), y - 14 - Math.random() * 8);
    ctx.stroke();
  }
  noise(ctx, 512, 16);
  return toTexture(c, 2, 2);
}

export function makeDirtTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = "#6a4630";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(${90 + Math.random() * 40}, ${55 + Math.random() * 25}, ${30 + Math.random() * 18}, 0.35)`;
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, Math.random() * 512, 8 + Math.random() * 18, 5 + Math.random() * 10, Math.random(), 0, Math.PI * 2);
    ctx.fill();
  }
  noise(ctx, 512, 22);
  return toTexture(c, 2, 2);
}

export function makeBrickTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = "#8b4a32";
  ctx.fillRect(0, 0, 512, 512);
  const bh = 64;
  const bw = 128;
  for (let y = 0, row = 0; y < 512; y += bh, row++) {
    const offset = row % 2 ? bw / 2 : 0;
    for (let x = -bw; x < 512 + bw; x += bw) {
      const shade = 120 + Math.random() * 30;
      ctx.fillStyle = `rgb(${shade + 30}, ${shade - 20}, ${shade - 40})`;
      ctx.fillRect(x + offset + 3, y + 3, bw - 6, bh - 6);
      ctx.fillStyle = "rgba(255,220,190,0.12)";
      ctx.fillRect(x + offset + 3, y + 3, bw - 6, 6);
    }
  }
  ctx.strokeStyle = "#5a3224";
  ctx.lineWidth = 4;
  for (let y = 0, row = 0; y <= 512; y += bh, row++) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = row % 2 ? bw / 2 : 0;
    for (let x = offset; x < 512; x += bw) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + bh);
      ctx.stroke();
    }
  }
  noise(ctx, 512, 12);
  return toTexture(c, 1, 1);
}

export function makeSigilTexture(used = false): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  ctx.fillStyle = used ? "#8a7a58" : "#d4a017";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = used ? "#6f6248" : "#f0c64a";
  ctx.fillRect(14, 14, 228, 228);
  ctx.strokeStyle = used ? "#4d4534" : "#8a6410";
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 212, 212);
  ctx.fillStyle = used ? "#4d4534" : "#7a5410";
  ctx.beginPath();
  ctx.arc(128, 128, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = used ? "#8a7a58" : "#ffe08a";
  ctx.font = "bold 78px Cinzel, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(used ? "·" : "✦", 128, 136);
  noise(ctx, 256, 10);
  return toTexture(c);
}

export function makePipeTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, "#1d5a38");
  g.addColorStop(0.35, "#3f9a5c");
  g.addColorStop(0.55, "#7ed492");
  g.addColorStop(0.75, "#2f7a4a");
  g.addColorStop(1, "#184a2e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(70, 0, 18, 256);
  noise(ctx, 256, 10);
  return toTexture(c, 1, 2);
}

export function makeStoneTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  ctx.fillStyle = "#6d7380";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(${90 + Math.random() * 40}, ${95 + Math.random() * 40}, ${110 + Math.random() * 30}, 0.35)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 40 + Math.random() * 80, 20 + Math.random() * 40);
  }
  noise(ctx, 512, 20);
  return toTexture(c, 2, 2);
}

export function makeMetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, "#8d6a3a");
  g.addColorStop(0.5, "#d7b56d");
  g.addColorStop(1, "#7a5a2e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  noise(ctx, 256, 14);
  return toTexture(c);
}

export function makeShellTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  ctx.fillStyle = "#2f5f78";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#9fd0e6";
  ctx.lineWidth = 3;
  for (let y = 16; y < 256; y += 28) {
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = x + Math.cos(a) * 12;
        const py = y + Math.sin(a) * 12;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  noise(ctx, 256, 10);
  return toTexture(c);
}

export function makeWoodTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 6) {
    ctx.strokeStyle = `rgba(${80 + Math.random() * 40}, ${50 + Math.random() * 20}, 20, 0.35)`;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 80, x - 6, 160, x + 4, 256);
    ctx.stroke();
  }
  noise(ctx, 256, 12);
  return toTexture(c, 1, 2);
}

export function makeSkyTexture(theme: ThemeDef): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, theme.skyTop);
  g.addColorStop(0.55, theme.skyMid);
  g.addColorStop(1, theme.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const sunX = 360;
  const sunY = 140;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
  glow.addColorStop(0, "rgba(255,245,210,0.95)");
  glow.addColorStop(0.25, "rgba(255,230,160,0.35)");
  glow.addColorStop(1, "rgba(255,230,160,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeMaterials() {
  const grass = makeGrassTexture();
  const dirt = makeDirtTexture();
  const brick = makeBrickTexture();
  const stone = makeStoneTexture();
  const pipe = makePipeTexture();
  const metal = makeMetalTexture();
  const wood = makeWoodTexture();
  const shell = makeShellTexture();

  return {
    grass: new THREE.MeshStandardMaterial({ map: grass, roughness: 0.86, metalness: 0.02 }),
    dirt: new THREE.MeshStandardMaterial({ map: dirt, roughness: 0.92, metalness: 0.02 }),
    brick: new THREE.MeshStandardMaterial({ map: brick, roughness: 0.78, metalness: 0.04 }),
    stone: new THREE.MeshStandardMaterial({ map: stone, roughness: 0.7, metalness: 0.08 }),
    pipe: new THREE.MeshStandardMaterial({ map: pipe, roughness: 0.38, metalness: 0.22 }),
    metal: new THREE.MeshStandardMaterial({ map: metal, roughness: 0.32, metalness: 0.72 }),
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7, metalness: 0.04 }),
    shell: new THREE.MeshStandardMaterial({ map: shell, roughness: 0.34, metalness: 0.28 }),
    sigil: new THREE.MeshStandardMaterial({
      map: makeSigilTexture(false),
      roughness: 0.4,
      metalness: 0.35,
      emissive: new THREE.Color("#6a4a08"),
      emissiveIntensity: 0.35,
    }),
    sigilUsed: new THREE.MeshStandardMaterial({
      map: makeSigilTexture(true),
      roughness: 0.6,
      metalness: 0.15,
    }),
    skin: new THREE.MeshStandardMaterial({ color: "#d7a078", roughness: 0.52, metalness: 0.02 }),
    skinDeep: new THREE.MeshStandardMaterial({ color: "#c48968", roughness: 0.55 }),
    hair: new THREE.MeshStandardMaterial({ color: "#2a211c", roughness: 0.7 }),
    cap: new THREE.MeshStandardMaterial({ color: "#1f3d5c", roughness: 0.48, metalness: 0.08 }),
    capBrim: new THREE.MeshStandardMaterial({ color: "#173049", roughness: 0.42 }),
    shirt: new THREE.MeshStandardMaterial({ color: "#efe6d4", roughness: 0.68 }),
    vest: new THREE.MeshStandardMaterial({ color: "#9c2f2f", roughness: 0.55, metalness: 0.05 }),
    pants: new THREE.MeshStandardMaterial({ color: "#2b3340", roughness: 0.66 }),
    boot: new THREE.MeshStandardMaterial({ color: "#4a2e1d", roughness: 0.48, metalness: 0.08 }),
    gold: new THREE.MeshStandardMaterial({ color: "#d7b56d", roughness: 0.28, metalness: 0.82 }),
    eyeWhite: new THREE.MeshStandardMaterial({ color: "#f7f4ee", roughness: 0.3 }),
    eyeIris: new THREE.MeshStandardMaterial({ color: "#3d6d8c", roughness: 0.25 }),
    pupil: new THREE.MeshStandardMaterial({ color: "#12161c", roughness: 0.2 }),
    moss: new THREE.MeshStandardMaterial({ color: "#5d8a3a", roughness: 0.8 }),
    mossDark: new THREE.MeshStandardMaterial({ color: "#3e6428", roughness: 0.82 }),
    cream: new THREE.MeshStandardMaterial({ color: "#efe2c4", roughness: 0.6 }),
    beetle: new THREE.MeshStandardMaterial({ color: "#c9844a", roughness: 0.5 }),
    glow: new THREE.MeshStandardMaterial({
      color: "#ffe7a3",
      emissive: new THREE.Color("#ffcc66"),
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
    prism: new THREE.MeshPhysicalMaterial({
      color: "#9fe7ff",
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.55,
      thickness: 0.6,
      emissive: new THREE.Color("#4ec8ff"),
      emissiveIntensity: 0.55,
    }),
    echo: new THREE.MeshStandardMaterial({
      color: "#9fe7ff",
      emissive: new THREE.Color("#4ec8ff"),
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.55,
      roughness: 0.3,
    }),
    cloud: new THREE.MeshStandardMaterial({
      color: "#f7f4ee",
      roughness: 1,
      transparent: true,
      opacity: 0.88,
    }),
    hill: new THREE.MeshStandardMaterial({ color: "#3f6b3a", roughness: 0.95 }),
    hillFar: new THREE.MeshStandardMaterial({ color: "#6f8f86", roughness: 1 }),
    lava: new THREE.MeshStandardMaterial({
      color: "#c44a1a",
      emissive: new THREE.Color("#ff6a22"),
      emissiveIntensity: 0.7,
      roughness: 0.4,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: "#2a6f8f",
      roughness: 0.12,
      metalness: 0.05,
      transmission: 0.35,
      transparent: true,
      opacity: 0.85,
    }),
    banner: new THREE.MeshStandardMaterial({
      color: "#d7b56d",
      roughness: 0.45,
      metalness: 0.2,
      side: THREE.DoubleSide,
      emissive: new THREE.Color("#6a4a08"),
      emissiveIntensity: 0.2,
    }),
    bloom: new THREE.MeshStandardMaterial({
      color: "#ff8a3a",
      emissive: new THREE.Color("#ff6a22"),
      emissiveIntensity: 0.45,
      roughness: 0.4,
    }),
    warden: new THREE.MeshStandardMaterial({ color: "#5c616c", roughness: 0.62, metalness: 0.18 }),
    crack: new THREE.MeshStandardMaterial({
      color: "#ffb347",
      emissive: new THREE.Color("#ff8a22"),
      emissiveIntensity: 1.1,
    }),
  };
}

export type Materials = ReturnType<typeof makeMaterials>;
