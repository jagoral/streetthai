import { Link } from "@tanstack/react-router";
import { LogoMark } from "../../../components/logo-mark.tsx";
import { legalLinks } from "../landing-frame.tsx";
import { streetWords, type countedWords } from "./street-words.ts";
import { Unbroken } from "./unbroken.tsx";

export interface StreetQuestionsProps {
  words: ReturnType<typeof countedWords>;
}

export function StreetQuestions({ words }: StreetQuestionsProps) {
  return (
    <section id="street-questions">
      <h2 className="title">{streetWords.before}</h2>
      <dl>
        {words.questions.map(({ ask, answer }) => (
          <div key={ask}>
            <dt>{ask}</dt>
            <dd>
              <Unbroken text={answer} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StreetFoot() {
  return (
    <footer id="street-foot">
      <span className="foot-logo">
        <LogoMark />
        StreetThai
      </span>
      <nav aria-label="Legal">
        {legalLinks.map(({ to, label }) => (
          <Link key={to} to={to}>
            {label}
          </Link>
        ))}
      </nav>
      <svg id="street-empty-glass" viewBox="0 0 120 190" aria-hidden="true" />
    </footer>
  );
}
