import { Link, type LinkProps } from "@tanstack/react-router";
import { useId } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import {
  answersLabel,
  answersPicture,
  answersTask,
  answersTitle,
  opensLaterThan,
} from "../answer-drill/answers-words.ts";
import { pricesLabel, pricesPicture, pricesTitle } from "../price-drill/prices-words.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";

export interface PracticeWaysProps {
  hasPrices: boolean;
  hasAnswers: boolean;
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  /** How many phrases the Learner met. */
  met: number;
  focusReturn: FocusReturn;
}

/**
 * The listening exercises on Learn: two quiet ways under the steps of today, on every day. On a desktop they are one line
 * under the player.
 */
export function PracticeWays({
  hasPrices,
  hasAnswers,
  access,
  met,
  focusReturn,
}: PracticeWaysProps) {
  const headingId = useId();
  if (!hasPrices && !hasAnswers) return null;
  return (
    <section
      aria-labelledby={headingId}
      data-slot="practice-ways"
      className="@container shrink-0 pt-3 sideways:flex sideways:items-center sideways:gap-3 sideways:pt-2 lg:flex lg:items-center lg:gap-5 lg:pt-6"
    >
      <h2
        id={headingId}
        className="pb-1.5 text-ui-sm font-medium text-muted-foreground sideways:pb-0 lg:pb-0 lg:text-ui-md lg:font-normal"
      >
        Practise listening, if you like
      </h2>
      <ul className="flex flex-wrap gap-2 *:flex *:flex-1 sideways:flex-1 lg:gap-2.5 lg:*:flex-none">
        {hasPrices && (
          <li>
            <PracticeWay
              name="prices"
              link={{ to: "/prices" }}
              title={pricesTitle}
              hint="Pick the price"
              label={pricesLabel(access)}
              picture={pricesPicture}
              focusReturn={focusReturn}
            />
          </li>
        )}
        {hasAnswers && (
          <li>
            <PracticeWay
              name="answers"
              link={{ to: "/answers" }}
              title={answersTitle}
              hint={opensLaterThan(met) ? "after six phrases" : answersTask}
              label={answersLabel(access, met)}
              picture={answersPicture}
              focusReturn={focusReturn}
            />
          </li>
        )}
      </ul>
    </section>
  );
}

interface PracticeWayProps {
  name: string;
  link: LinkProps;
  title: string;
  label: string;
  picture: string;
  /** What the Learner does there, or when it opens. */
  hint: string;
  focusReturn: FocusReturn;
}

function PracticeWay({ name, link, title, label, picture, hint, focusReturn }: PracticeWayProps) {
  return (
    <Link
      {...link}
      {...useOpener(focusReturn, openerIn("home", name))}
      aria-label={label}
      className="flex min-h-13 flex-1 items-center gap-2.5 rounded-[1.25rem] bg-card py-1.5 pr-3 pl-1.5 @max-[21rem]:pl-4 text-card-foreground touch-control transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill lg:pr-5 lg:in-data-[slot=day-done]:gap-4 lg:in-data-[slot=day-done]:py-2.5 lg:in-data-[slot=day-done]:pr-7 lg:in-data-[slot=day-done]:pl-2.5"
    >
      <TopicPicture
        topic={picture}
        drawing="small"
        className="size-10 rounded-[0.875rem] @max-[21rem]:hidden lg:in-data-[slot=day-done]:size-16 lg:in-data-[slot=day-done]:rounded-[1.125rem]"
      />
      <span className="min-w-0 text-ui-md leading-5 font-medium lg:in-data-[slot=day-done]:text-ui-lead">
        {title}
        <span className="block text-ui-sm leading-4.5 font-normal text-muted-foreground">
          {hint}
        </span>
      </span>
    </Link>
  );
}
