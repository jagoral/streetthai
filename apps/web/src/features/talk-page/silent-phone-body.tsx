import type { Told } from "@streetthai/talk";
import { TalkFoot } from "../daily-talk/talk-foot.tsx";
import { GroundText, TalkGround } from "../daily-talk/talk-screen.tsx";
import { HeardCard } from "./heard-card.tsx";
import { voicesOf } from "./turn-words.ts";

export interface SilentPhoneBodyProps {
  at: number;
  told: readonly Told[];
  onBack: (how: "hears" | "reads") => void;
}

/** Somebody tapped the same Play again and again, so perhaps their phone is silent. */
export function SilentPhoneBody({ at, told, onBack }: SilentPhoneBodyProps) {
  const who = voicesOf(told).at(-1)?.who.pronoun ?? "it";
  return (
    <>
      <TalkGround
        screen="silent phone"
        card={who !== "it" && <HeardCard at={at} told={told} isSilentAtFirst />}
      >
        <GroundText size="question">{`Can't hear ${who}?`}</GroundText>
        <p className="text-ui-lead text-balance text-muted-foreground">
          Is your phone on silent, or very quiet?
        </p>
      </TalkGround>
      <TalkFoot
        form="step"
        go={`I can hear ${who} now`}
        other="Write what people say"
        onEvent={({ type }) => onBack(type === "go" ? "hears" : "reads")}
      />
    </>
  );
}
