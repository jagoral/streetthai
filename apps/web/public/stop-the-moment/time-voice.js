/** Says a clip at the place where the finger is: as fast as the finger moves, always at the same pitch, silent when it stops. */
class TimeVoice extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "place", defaultValue: 0, minValue: 0, maxValue: 60, automationRate: "k-rate" },
    ];
  }

  constructor({ processorOptions }) {
    super();
    this.clip = processorOptions.clip;
    this.hop = Math.round(sampleRate * 0.016);
    this.window = Float32Array.from(
      { length: this.hop * 2 },
      (_, index) => 0.5 - 0.5 * Math.cos((Math.PI * index) / this.hop),
    );
    this.reach = Math.round(sampleRate * 0.0075);
    this.out = new Float32Array(this.hop * 2);
    this.read = this.hop;
    this.at = 0;
    this.last = 0;
    this.loudness = 0;
    this.blocks = 0;
  }

  /** Finds the grain near `wanted` that goes on most smoothly from the grain before. */
  nearest(wanted) {
    const { clip, hop, reach } = this;
    const next = this.last + hop;
    if (Math.abs(next - wanted) <= 2) return next;
    let best = wanted;
    let most = -Infinity;
    for (let shift = -reach; shift <= reach; shift += 3) {
      let same = 0;
      let power = 1e-6;
      for (let index = 0; index < hop; index += 4) {
        const sample = clip[wanted + shift + index] ?? 0;
        same += sample * (clip[next + index] ?? 0);
        power += sample * sample;
      }
      const score = same / Math.sqrt(power);
      if (score > most) {
        most = score;
        best = wanted + shift;
      }
    }
    return best;
  }

  grain(place) {
    const { clip, hop, out, window } = this;
    out.copyWithin(0, hop);
    out.fill(0, hop);
    const target = place * sampleRate;
    if (Math.abs(target - this.at) > 0.5 * sampleRate) {
      this.at = target;
      this.last = Math.round(target) - hop;
      this.loudness = 0;
      return;
    }
    const step = Math.max(-2 * hop, Math.min(2 * hop, (target - this.at) * 0.5));
    this.at += step;
    const speed = Math.abs(step) / hop;
    const loud = Math.max(0, Math.min(1, (speed - 0.06) / 0.14));
    this.loudness += (loud - this.loudness) * 0.6;
    if (this.loudness < 0.01) {
      this.last = Math.round(this.at) - hop;
      return;
    }
    const start = this.nearest(Math.round(this.at));
    for (let index = 0; index < hop * 2; index++)
      out[index] += (clip[start + index] ?? 0) * window[index] * this.loudness;
    this.last = start;
  }

  process(_, [[channel]], { place }) {
    for (let index = 0; index < channel.length; index++) {
      if (this.read >= this.hop) {
        this.grain(place[0]);
        this.read = 0;
      }
      channel[index] = this.out[this.read++];
    }
    if (++this.blocks % 6 === 0) this.port.postMessage(this.at / sampleRate, []);
    return true;
  }
}

registerProcessor("time-voice", TimeVoice);
