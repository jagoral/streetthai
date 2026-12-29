import { Link } from "@tanstack/react-router";
import { LogoMark } from "../../../components/logo-mark.tsx";
import { legalLinks } from "../landing-frame.tsx";
import { TopicName } from "./street-scenes.tsx";
import type { StreetContent } from "./street-content.ts";
import { streetWords, type countedWords } from "./street-words.ts";

export interface StreetQuestionsProps {
  topics: StreetContent["topics"];
  words: ReturnType<typeof countedWords>;
}

export function StreetQuestions({ topics, words }: StreetQuestionsProps) {
  return (
    <section id="street-questions">
      <h2 className="title">{streetWords.before}</h2>
      <dl>
        {words.questions.map(({ ask, answer }) => (
          <div key={ask}>
            <dt>{ask}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
      <h3 id="all-topics" tabIndex={-1}>
        {words.all}
      </h3>
      <ul id="street-topics">
        {topics.map(({ title, isFree }) => (
          <li key={title}>
            <TopicName title={title} isFree={isFree} />
          </li>
        ))}
      </ul>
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
