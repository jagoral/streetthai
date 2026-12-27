/** A clip as uncompressed sound: one channel, `soundRate` samples a second. */
export type ReadSound = (mp3: Uint8Array) => Promise<Int16Array>;

export const soundRate = 24_000;

/** The seconds between two levels of `loudness`. */
export const step = 0.005;

/** The level of a clip without sound, in dB. */
export const silence = -100;

/** The loudness around each `step`, in dB, without the hum under the voice. */
export function loudness(samples: Int16Array): readonly number[] {
  const energy = new Float64Array(samples.length + 1);
  for (const [at, value] of withoutHum(samples).entries()) {
    energy[at + 1] = (energy[at] ?? 0) + value * value;
  }
  const [hop, half] = [step * soundRate, (window * soundRate) / 2];
  return Array.from({ length: Math.ceil(samples.length / hop) }, (_, index) => {
    const from = Math.max(0, index * hop - half);
    const to = Math.min(samples.length, index * hop + half);
    const power = ((energy[to] ?? 0) - (energy[from] ?? 0)) / (2 * half);
    return Math.max(silence, 10 * Math.log10(power));
  });
}

/** A Butterworth filter of the fourth order that keeps what is above `humBelow`. */
function withoutHum(samples: Int16Array): Float64Array {
  let sound = Float64Array.from(samples, (sample) => sample / 32_768);
  const turn = (2 * Math.PI * humBelow) / soundRate;
  for (const width of [0.5412, 1.3066]) {
    const alpha = Math.sin(turn) / (2 * width);
    const scale = 1 + alpha;
    const gain = (1 + Math.cos(turn)) / 2 / scale;
    const [back1, back2] = [(-2 * Math.cos(turn)) / scale, (1 - alpha) / scale];
    let [in1, in2, out1, out2] = [0, 0, 0, 0];
    sound = sound.map((value) => {
      const out = gain * (value - 2 * in1 + in2) - back1 * out1 - back2 * out2;
      [in2, in1, out2, out1] = [in1, value, out1, out];
      return out;
    });
  }
  return sound;
}

/** In seconds. */
const window = 0.015;

/** In Hz. */
const humBelow = 70;
