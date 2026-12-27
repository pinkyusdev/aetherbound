/// <reference types="vite/client" />

interface DebugSnapshot {
  mode: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  lives: number;
  score: number;
  shards: number;
  cam: number[];
  visible: boolean;
  scale: number[];
  children: number;
}

interface Window {
  __debug?: () => DebugSnapshot;
  webkitAudioContext?: typeof AudioContext;
}
