export function createClink(signal: AbortSignal): () => void {
  let air: AudioContext | undefined;
  signal.addEventListener("abort", () => void air?.close());
  return () => {
    try {
      air ??= new AudioContext();
      for (const tone of tones) ring(air, tone);
    } catch {
      air = undefined;
    }
  };
}

interface Tone {
  readonly pitch: number;
  readonly afterSeconds: number;
  readonly loudness: number;
}

const tones: readonly Tone[] = [
  { pitch: 2350, afterSeconds: 0, loudness: 0.05 },
  { pitch: 3720, afterSeconds: 0.004, loudness: 0.03 },
  { pitch: 2790, afterSeconds: 0.072, loudness: 0.032 },
  { pitch: 4380, afterSeconds: 0.076, loudness: 0.016 },
];

function ring(air: AudioContext, { pitch, afterSeconds, loudness }: Tone): void {
  const [source, volume] = [air.createOscillator(), air.createGain()];
  const start = air.currentTime + afterSeconds;
  source.frequency.value = pitch;
  volume.gain.setValueAtTime(loudness, start);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
  source.connect(volume).connect(air.destination);
  source.start(start);
  source.stop(start + 0.13);
}
