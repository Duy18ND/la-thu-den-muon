/**
 * Hiệu ứng âm thanh Giáng Sinh bằng Web Audio API kết hợp nhạc nền từ public/assets/audio/music.mp3.
 * Mặc định tắt khi mở trang, bật/tắt bằng nút loa có sẵn, tự mở khóa trên iOS sau lần chạm đầu,
 * và tự dừng cả nhạc nền lẫn hiệu ứng Web Audio khi ẩn tab.
 */

const MUSIC_SRC = 'assets/audio/music.mp3';
const MUSIC_VOLUME = 0.35;

/** [số nửa cung tính từ đô, số phách]. 42 phách x 0,4 giây = 16,8 giây, khớp đoạn tap của gramophone trong anim.ts. */
const TUNE: [number, number][] = [
  [7, 1.5], [9, 0.5], [7, 1], [4, 3], [7, 1.5], [9, 0.5], [7, 1], [4, 3],
  [14, 2], [14, 1], [11, 3], [12, 2], [12, 1], [7, 3],
  [9, 2], [9, 1], [12, 1.5], [11, 0.5], [9, 1], [7, 1.5], [9, 0.5], [7, 1], [4, 3],
  [12, 3], [7, 1.5], [4, 1.5],
];

function syncSoundButton(muted: boolean) {
  if (typeof document === 'undefined') return;
  const btn = document.getElementById('sound-btn');
  if (!btn) return;
  btn.textContent = muted ? '🔇' : '🔊';
  btn.classList.toggle('muted', muted);
  btn.setAttribute('aria-pressed', String(!muted));
}

// Đồng bộ trạng thái tắt mặc định ngay khi tải module để nút loa không bị nháy 🔊 lúc chờ tải font.
syncSoundButton(true);

interface MusicBoxHandle {
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = true;
  private hidden = typeof document !== 'undefined' ? document.hidden : false;
  private music: HTMLAudioElement | null = null;
  private musicLoaded = false;
  private musicMissing = false;
  private unlockArmed = false;
  private activeMusicBox: MusicBoxHandle | null = null;

  private readonly onGesture = (event: Event) => {
    const target = event.target as Element | null;
    if (target?.closest?.('#sound-btn')) return;
    this.disarmUnlock();
    if (this.muted || this.hidden) return;
    this.ensure();
    this.startMusic();
  };

  constructor() {
    syncSoundButton(this.muted);

    if (typeof Audio !== 'undefined') {
      const audio = new Audio();
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = MUSIC_VOLUME;
      (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      audio.setAttribute('playsinline', '');
      audio.addEventListener('error', () => {
        this.musicMissing = true;
      });
      this.music = audio;
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.onHide();
        else this.onShow();
      });
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => this.onHide());
      window.addEventListener('pageshow', () => {
        if (typeof document === 'undefined' || !document.hidden) this.onShow();
      });
    }
  }

  get isMuted() {
    return this.muted;
  }

  toggle(): boolean {
    this.muted = !this.muted;
    syncSoundButton(this.muted);

    if (this.muted) {
      this.disarmUnlock();
      this.music?.pause();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      this.hidden = typeof document !== 'undefined' && document.hidden;
      if (!this.hidden) {
        this.ensure();
        this.startMusic();
        this.bell(0.5);
      }
    }

    return this.muted;
  }

  private onHide() {
    this.hidden = true;
    this.music?.pause();
    this.activeMusicBox?.pause();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private onShow() {
    this.hidden = false;
    this.activeMusicBox?.resume();
    if (this.muted) return;
    if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      this.ctx.resume().catch(() => this.armUnlock());
    }
    this.startMusic();
  }

  private startMusic() {
    if (this.muted || this.hidden || this.musicMissing || !this.music || this.activeMusicBox) return;
    if (!this.musicLoaded) {
      this.musicLoaded = true;
      this.music.src = MUSIC_SRC;
    }
    if (!this.music.paused) return;
    const playPromise = this.music.play();
    if (playPromise) {
      playPromise.catch((error: unknown) => {
        const name = error instanceof Error ? error.name : '';
        if (name === 'NotSupportedError') {
          this.musicMissing = true;
          return;
        }
        if (!this.muted && !this.hidden && !this.musicMissing) {
          this.armUnlock();
        }
      });
    }
  }

  private armUnlock() {
    if (this.unlockArmed || typeof window === 'undefined') return;
    this.unlockArmed = true;
    const opts: AddEventListenerOptions = { capture: true, passive: true };
    window.addEventListener('pointerdown', this.onGesture, opts);
    window.addEventListener('touchend', this.onGesture, opts);
    window.addEventListener('click', this.onGesture, opts);
    window.addEventListener('keydown', this.onGesture, opts);
  }

  private disarmUnlock() {
    if (!this.unlockArmed || typeof window === 'undefined') return;
    this.unlockArmed = false;
    window.removeEventListener('pointerdown', this.onGesture, true);
    window.removeEventListener('touchend', this.onGesture, true);
    window.removeEventListener('click', this.onGesture, true);
    window.removeEventListener('keydown', this.onGesture, true);
  }

  private ensure(): AudioContext | null {
    if (this.muted || this.hidden) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      this.ctx.resume().catch(() => this.armUnlock());
    }
    return this.ctx;
  }

  private tone(freq: number, dur: number, vol = 0.08, type: OscillatorType = 'sine', delay = 0, freqEnd?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.025, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol = 0.04, filterFreq = 1800, q = 1.2, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.setValueAtTime(q, t0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  }

  /** Tiếng mèo "meo~" mềm mại. */
  meow() {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, t0);
    osc.frequency.exponentialRampToValueAtTime(860, t0 + 0.12);
    osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.36);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, t0);
    filter.Q.setValueAtTime(2.2, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.12, t0 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.4);
  }

  /** Tiếng rù rù ấm áp khi vuốt ve Bông. */
  purr() {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t0);
    lfo.frequency.setValueAtTime(25, t0);
    lfoGain.gain.setValueAtTime(0.045, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.055, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + 0.48);
    lfo.stop(t0 + 0.48);
  }

  /** Tiếng chuông Giáng Sinh leng keng. */
  bell(strength = 1) {
    const base = 1174.66; // D6
    this.tone(base, 0.55, 0.065 * strength, 'sine', 0);
    this.tone(base * 2.02, 0.32, 0.03 * strength, 'sine', 0.01);
    this.tone(base * 1.5, 0.45, 0.045 * strength, 'sine', 0.07);
  }

  /** Tiếng mở hộp quà kèm khúc nhạc hộp ngắn. */
  giftOpen() {
    this.noise(0.14, 0.045, 2400, 0.9, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((f, i) => {
      this.tone(f, 0.42, 0.07, 'sine', 0.04 + i * 0.075);
      this.tone(f * 2, 0.22, 0.02, 'triangle', 0.04 + i * 0.075);
    });
  }

  /** Tiếng thắp đèn lồng: 5 đèn lên 5 nốt ngũ cung ấm áp. */
  lantern(index: number, allDone = false) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880]; // C5 D5 E5 G5 A5
    const f = scale[index % scale.length];
    this.noise(0.1, 0.028, 1200, 1.4, 0);
    this.tone(f, 0.55, 0.075, 'sine', 0.01);
    this.tone(f * 2, 0.25, 0.022, 'triangle', 0.01);
    if (allDone) {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.tone(n, 0.75, 0.055, 'sine', 0.16 + i * 0.05));
    }
  }

  /** Tiếng đàn hạc nhẹ cho dải cực quang. */
  aurora() {
    [659.25, 987.77, 1318.5].forEach((f, i) => this.tone(f, 1.1, 0.04, 'sine', i * 0.09));
  }

  /** Tiếng lấp lánh của đom đóm. */
  firefly() {
    this.tone(1567.98, 0.22, 0.04, 'sine', 0, 1760);
    this.tone(2093, 0.25, 0.032, 'sine', 0.07);
  }

  /** Tiếng chim cổ đỏ hót líu lo. */
  robin() {
    this.tone(2200, 0.09, 0.045, 'sine', 0, 2950);
    this.tone(2500, 0.11, 0.045, 'sine', 0.11, 3250);
  }

  /** Tiếng rũ tuyết / chạm gió nhẹ. */
  snowShake() {
    this.noise(0.22, 0.04, 2100, 0.8, 0);
  }

  /** Khúc "Đêm thánh vô cùng" (1818, đã hết bản quyền) kiểu hộp nhạc. Gọi hàm trả về để dừng. */
  musicBox(onNote: () => void, onEnd: () => void): () => void {
    const beat = 0.4;
    let i = 0;
    let timer = 0;
    let stopped = false;
    let paused = this.hidden;

    const finish = (notifyEnd: boolean) => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      if (this.activeMusicBox === handle) this.activeMusicBox = null;
      if (notifyEnd) onEnd();
      this.startMusic();
    };

    const next = () => {
      if (stopped || paused) return;
      if (i >= TUNE.length) {
        finish(true);
        return;
      }
      const [semitone, beats] = TUNE[i++];
      const f = 523.25 * 2 ** (semitone / 12);
      this.tone(f, 1.1, 0.06, 'sine');
      this.tone(f * 2, 0.5, 0.018, 'triangle');
      this.tone(f / 2, 1.2, 0.02, 'sine');
      onNote();
      timer = window.setTimeout(next, beats * beat * 1000);
    };

    const handle: MusicBoxHandle = {
      pause: () => {
        if (stopped || paused) return;
        paused = true;
        clearTimeout(timer);
      },
      resume: () => {
        if (stopped || !paused) return;
        paused = false;
        next();
      },
      stop: () => finish(false),
    };

    const prev = this.activeMusicBox;
    this.activeMusicBox = handle;
    prev?.stop();
    this.music?.pause();

    if (!paused) next();
    return () => handle.stop();
  }

  /** Tiếng lò sưởi nổ lách tách ấm áp. */
  hearth() {
    this.noise(0.08, 0.04, 900, 2.2, 0);
    this.noise(0.06, 0.035, 1600, 2.5, 0.07);
    this.tone(329.63, 0.45, 0.04, 'sine', 0.04);
  }
}
