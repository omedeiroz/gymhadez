// Descanso contado pelo relógio, não por ticks: se o iPhone pausar o app, a conta continua certa.
{
  let ctx, lock;
  const Sound = {
    unlock() { try { ctx ||= new (self.AudioContext || self.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch {} },
    beep(f = 880, at = 0, len = .16) {
      if (!ctx || ctx.state !== 'running') return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
    },
    done() { [0, .22, .44].forEach((t, i) => Sound.beep(i === 2 ? 1320 : 880, t, i === 2 ? .4 : .16)); }
  };
  const Awake = {
    async on() { try { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } catch {} },
    off() { lock?.release?.().catch(() => {}); lock = null; }
  };
  Object.assign(self, { Sound, Awake });
}
