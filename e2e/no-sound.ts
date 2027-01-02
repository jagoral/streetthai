import type { BrowserContext } from "@playwright/test";

/**
 * Keeps every page of a browser silent, while clips still play and end as always. Playwright mutes only Chromium without
 * a window. WebKit, Firefox and a window play the recordings out loud to whoever sits at the computer.
 */
export async function playNoSound(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function playSilently() {
      this.volume = 0;
      return play.call(this);
    };
    const silences = new WeakMap<BaseAudioContext, GainNode>();
    const silenceOf = (air: BaseAudioContext) => {
      const silence = silences.get(air) ?? new GainNode(air, { gain: 0 });
      if (!silences.has(air)) Reflect.apply(connect, silence, [air.destination]);
      silences.set(air, silence);
      return silence;
    };
    const { connect } = AudioNode.prototype;
    AudioNode.prototype.connect = new Proxy(connect, {
      apply: (target, from, [to, ...rest]) =>
        Reflect.apply(target, from, [
          to instanceof AudioDestinationNode ? silenceOf(to.context) : to,
          ...rest,
        ]),
    });
  });
}
