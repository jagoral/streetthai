import type { WideEvent, WideEventFields, WideEventLogger } from "@streetthai/logging";
import { Elysia, NotFound, status } from "elysia";
import { apiErrorBodySchema, toApiError } from "./errors.ts";

/**
 * The API's one boundary: starts a wide event per request, lets handlers add fields to it through
 * `wideEvent.set`, translates every error to the wire contract, declares the 422 and 500 responses
 * on every route, and emits the event once the response is sent.
 */
export function apiBoundary(logger: WideEventLogger) {
  const events = new WeakMap<Request, WideEvent>();
  const unmatched = new WeakSet<Request>();

  return new Elysia({ name: "@streetthai/api/boundary" })
    .onRequest(({ request }) => {
      const evt = logger.startEvent("api.request");
      evt.set({ method: request.method, path: new URL(request.url).pathname });
      events.set(request, evt);
    })
    .derive(({ request }) => ({
      wideEvent: {
        set: (fields: WideEventFields) => events.get(request)?.set(fields),
      },
    }))
    .onError(({ error, request }) => {
      if (error instanceof NotFound) unmatched.add(request);
      const apiError = toApiError(error);
      events.get(request)?.setError(apiError);
      return status(apiError.status, apiError.toBody());
    })
    .onAfterResponse(({ request, set, route, path }) => {
      const evt = events.get(request);
      if (evt === undefined) return;
      events.delete(request);
      evt.set("status", typeof set.status === "number" ? set.status : 200);
      if (!unmatched.has(request)) evt.set("route", route ?? path);
      evt.emit();
    })
    .guard({ schema: "merge", response: { 422: apiErrorBodySchema, 500: apiErrorBodySchema } })
    .as("global");
}
