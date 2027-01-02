import { createFileRoute, ScriptOnce } from "@tanstack/react-router";
import { startedKey } from "../db/learner-voice-store.ts";
import { FirstVisitStart } from "../features/first-visit/visit-start.tsx";
import { readInArea } from "../lib/area.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new_/start")({
  head: () => pageTitle("Your first talk"),
  component: StartRoute,
});

function StartRoute() {
  return (
    <>
      {import.meta.env.SSR && <ScriptOnce>{begunMark}</ScriptOnce>}
      <FirstVisitStart load={loadVisit} />
    </>
  );
}

const loadVisit = () =>
  import("../features/first-visit/visit-open.tsx").then(({ VisitOpen }) => VisitOpen);

const begunMark = `try{if(${readInArea(startedKey)})document.documentElement.dataset.begun=""}catch(e){}`;
