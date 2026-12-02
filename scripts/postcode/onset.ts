// The attack detector shared by the mix and the self-check, so both agree on where a
// sound "hits" (docs/remotion/动效.md §7): 700 Hz high-pass, then the energy of the
// next 2 ms vs. the previous 15 ms, in dB.
//  · gen-audio-postcode.ts places every sound effect so this attack lands on its frame
//    (the bank's manifest "align" marks the loudest point, which for a whoosh or a
//    glass pop can be 50–120 ms after the attack);
//  · check-postcode.ts measures the rendered stems with it.

export const highpass700 = (x: Float32Array, sr: number) => {
  const out = new Float32Array(x.length);
  const g = Math.tan((Math.PI * 700) / sr);
  const k = Math.SQRT2;
  let ic1 = 0;
  let ic2 = 0;
  for (let i = 0; i < x.length; i++) {
    const a1 = 1 / (1 + g * (g + k));
    const v3 = x[i] - ic2;
    const v1 = a1 * ic1 + g * a1 * v3;
    const v2 = ic2 + g * a1 * ic1 + g * g * a1 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    out[i] = x[i] - k * v1 - v2;
  }
  return out;
};

// Onset strength (dB) at sample i.
export const onsetRatio = (x: Float32Array, sr: number) => {
  const hp = highpass700(x, sr);
  const cum = new Float64Array(hp.length + 1);
  for (let i = 0; i < hp.length; i++) cum[i + 1] = cum[i] + hp[i] * hp[i];
  const next = Math.round(0.002 * sr);
  const prev = Math.round(0.015 * sr);
  return (i: number) => {
    if (i < 1 || i + next > hp.length) return -Infinity;
    const a = (cum[i + next] - cum[i]) / next;
    const b0 = Math.max(0, i - prev);
    const b = (cum[i] - cum[b0]) / (i - b0);
    return 10 * Math.log10((a + 1e-12) / (b + 1e-12));
  };
};

// Every attack: local maxima of the onset strength ≥ minDb within ±30 ms (scanned every
// 12 samples), with the peak |x| of the next 10 ms as its level.
export type Attack = { i: number; ratio: number; level: number };
export const attacks = (x: Float32Array, sr: number, minDb = 10): Attack[] => {
  const ratio = onsetRatio(x, sr);
  const step = 12;
  const near = Math.round((0.03 * sr) / step);
  const w = Math.round(0.01 * sr);
  const st: number[] = [];
  for (let i = 0; i < x.length; i += step) st.push(ratio(i));
  const out: Attack[] = [];
  for (let k = 1; k < st.length - 1; k++) {
    if (st[k] < minDb) continue;
    let isMax = true;
    for (let j = Math.max(0, k - near); j <= Math.min(st.length - 1, k + near); j++) if (st[j] > st[k] || (st[j] === st[k] && j < k)) isMax = false;
    if (!isMax) continue;
    let e = 0;
    for (let j = 0; j < w && k * step + j < x.length; j++) e = Math.max(e, Math.abs(x[k * step + j]));
    out.push({ i: k * step, ratio: st[k], level: e });
  }
  return out;
};

// The attack of one sound effect: its first attack within 10 dB of its loudest sample
// (skips a quiet click where a recording was cut, or the hiss before a pop). null when
// the sound only swells (map_line_whoosh_02 / _03).
export const mainAttack = (x: Float32Array, sr: number): number | null => {
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  // 20 ms of silence in front, so a sound that starts on its attack still has a "before"
  const pad = Math.round(0.02 * sr / 12) * 12;
  const y = new Float32Array(pad + x.length);
  y.set(x, pad);
  const a = attacks(y, sr).find((h) => h.level >= peak * 10 ** (-10 / 20));
  return a ? Math.max(0, a.i - pad) : null;
};
