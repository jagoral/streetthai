import { streetWords } from "./street-words.ts";

export interface SoundButtonProps {
  isOn: boolean | undefined;
  onTurn: () => void;
}

export function SoundButton({ isOn, onTurn }: SoundButtonProps) {
  return (
    <button
      type="button"
      className="sound"
      data-on={isOn ?? "not-yet"}
      aria-label={isOn === true ? streetWords.sound.off : streetWords.sound.on}
      onClick={onTurn}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" />
        {isOn === true ? (
          <path className="line" d="M15.5 9.2a4 4 0 0 1 0 5.6M18.1 6.6a7.7 7.7 0 0 1 0 10.8" />
        ) : (
          <path className="line" d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
      {isOn !== true && <span>{streetWords.sound.on}</span>}
    </button>
  );
}
