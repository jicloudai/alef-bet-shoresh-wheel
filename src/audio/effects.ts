let ctx: AudioContext | null = null;

function tone(freqs: number[], dur: number, type: OscillatorType, vol: number) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    freqs.forEach((f, i) => {
      const osc = ctx!.createOscillator(), gain = ctx!.createGain(), t = t0 + i * dur;
      osc.type = type; osc.frequency.value = f;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(ctx!.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    });
  } catch { /* no Web Audio: play silently */ }
}
export const effects = {
  tick: () => tone([1400], 0.03, 'square', 0.03),
  good: () => tone([660, 880, 1175], 0.09, 'triangle', 0.18),
  bad: () => tone([220, 180], 0.12, 'sawtooth', 0.06),
  pop: () => tone([900, 1300], 0.05, 'triangle', 0.16),
};
// browsers start audio suspended until the first tap
addEventListener('pointerdown', () => { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no Web Audio */ } }, { once: true, capture: true });
