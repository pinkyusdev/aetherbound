import type { MusicTheme } from "./types";

export class AudioBus {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicTimer: number | null = null;
  muted = false;

  private ensure(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio API is not available");
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.18;
    this.master.connect(this.ctx.destination);
  }

  resume(): void {
    this.ensure();
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  private tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.4, slide = 0): void {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  jump(): void {
    this.tone(280, 0.12, "triangle", 0.28, 180);
  }

  land(): void {
    this.tone(90, 0.08, "sine", 0.18);
  }

  shard(): void {
    this.tone(880, 0.08, "sine", 0.22);
    this.tone(1320, 0.12, "sine", 0.16);
  }

  stomp(): void {
    this.tone(160, 0.1, "square", 0.12, -80);
  }

  hurt(): void {
    this.tone(180, 0.22, "sawtooth", 0.16, -90);
  }

  dash(): void {
    this.tone(420, 0.16, "triangle", 0.2, 220);
  }

  power(): void {
    this.tone(360, 0.1, "sine", 0.2);
    this.tone(540, 0.16, "sine", 0.18);
    this.tone(720, 0.2, "sine", 0.14);
  }

  bump(): void {
    this.tone(140, 0.08, "square", 0.1);
  }

  prism(): void {
    this.tone(660, 0.1, "sine", 0.2);
    this.tone(990, 0.18, "sine", 0.16);
  }

  clear(): void {
    [523, 659, 784, 1046].forEach((f, i) => {
      window.setTimeout(() => this.tone(f, 0.22, "sine", 0.2), i * 120);
    });
  }

  die(): void {
    this.tone(220, 0.3, "triangle", 0.2, -140);
  }

  startMusic(theme: MusicTheme = "day"): void {
    this.stopMusic();
    this.ensure();
    const scale = theme === "night" ? [220, 261, 311, 349, 392] : [262, 330, 392, 440, 523];
    let step = 0;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const f = scale[step % scale.length];
      this.tone(f / 2, 0.35, "sine", 0.05);
      if (step % 2 === 0) this.tone(f, 0.18, "triangle", 0.035);
      step += 1;
    }, 380);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
