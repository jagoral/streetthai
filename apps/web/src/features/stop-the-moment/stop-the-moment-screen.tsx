import type { SpokenLine, Voice } from "@streetthai/content";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createTimePlayer } from "./time-player.ts";

export const stopTheMomentTitle = "Stop the moment";

export interface StopTheMomentScreenProps {
  readonly lines: Readonly<Record<Voice, SpokenLine>>;
}

/** A bare page that tests one thing: how a voice sounds when a finger moves time. */
export function StopTheMomentScreen({ lines }: StopTheMomentScreenProps) {
  const [voice, setVoice] = useState<Voice>("female");
  return (
    <main className="stop-moment">
      <h1>{stopTheMomentTitle}</h1>
      <p>
        Pull the slider with your finger. The voice goes as fast as you pull. Stop, and it is
        silent.
      </p>
      <fieldset className="stop-voices">
        <legend className="sr-only">Voice</legend>
        {voices.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={id === voice} onClick={() => setVoice(id)}>
            {name}
          </button>
        ))}
      </fieldset>
      <TimeLine key={voice} line={lines[voice]} />
    </main>
  );
}

const voices = [
  { id: "female", name: "Woman" },
  { id: "male", name: "Man" },
] as const satisfies readonly { readonly id: Voice; readonly name: string }[];

const speeds = [
  { speed: 1, name: "Real speed" },
  { speed: 0.5, name: "Half speed" },
] as const;

interface TimeLineProps {
  readonly line: SpokenLine;
}

function TimeLine({ line }: TimeLineProps) {
  const { clip, syllables } = line;
  const timing = clip?.timing;
  const from = Math.max(0, (timing?.starts[0] ?? 0) - 0.06);
  const to = (timing?.ends.at(-1) ?? 1) + 0.08;
  const [place, setPlace] = useState(from);
  const [state, setState] = useState<"ready" | "running" | "failed">("ready");
  const url = clip?.url ?? "";
  const player = useMemo(
    () => createTimePlayer({ url, onPlace: setPlace, onEnd: () => setState("ready") }),
    [url],
  );
  useEffect(() => () => player.end(), [player]);

  const wake = useCallback(
    () =>
      player.start().then(
        () => true,
        () => {
          setState("failed");
          return false;
        },
      ),
    [player],
  );
  const pull = (wanted: number) => {
    setState("ready");
    setPlace(wanted);
    player.moveTo(wanted);
  };
  const run = async (speed: number) => {
    if (!(await wake())) return;
    if (place > to - 0.1) {
      player.moveTo(from);
      await new Promise((resolve) => setTimeout(resolve, 260));
    }
    player.run(to, speed);
    setState("running");
  };

  return (
    <section>
      <p className="stop-words" lang="en">
        {syllables.map(({ soundSpelling, joinsNext }, index) => (
          <span
            key={`${soundSpelling}-${index}`}
            data-now={isNow(place, timing?.starts[index], timing?.ends[index])}
          >
            {joinsNext ? `${soundSpelling}-` : soundSpelling}
          </span>
        ))}
      </p>
      <p>Have you eaten yet?</p>
      <input
        type="range"
        aria-label="Time"
        min={from}
        max={to}
        step={0.002}
        value={place}
        onPointerDown={() => void wake()}
        onKeyDown={() => void wake()}
        onChange={({ target }) => pull(target.valueAsNumber)}
      />
      <div className="stop-speeds">
        {speeds.map(({ speed, name }) => (
          <button key={speed} type="button" onClick={() => void run(speed)}>
            {name}
          </button>
        ))}
        <button
          type="button"
          disabled={state !== "running"}
          onClick={() => {
            player.stop();
            setState("ready");
          }}
        >
          Stop
        </button>
      </div>
      {state === "failed" && (
        <p role="alert">The voice did not load. Please open the page again.</p>
      )}
    </section>
  );
}

function isNow(place: number, start: number | undefined, end: number | undefined): boolean {
  return start !== undefined && end !== undefined && place >= start && place < end;
}
