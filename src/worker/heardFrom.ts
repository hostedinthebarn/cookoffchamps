// "How did you hear about Cookoff Champs?" (MKT-149): one optional answer per
// event, from a fixed list, set by the event's creator once the results are out.
// It lives on the event row and goes with it. It is never exported to analytics
// or ads, and nothing is emailed because of it; the privacy page says so.

import { requireCreator } from "./access";
import { requireSession } from "./auth";
import type { Env } from "./env";
import { HttpError, json, readJson } from "./http";
import { isHeardFrom } from "../shared/heardFrom";

/** PUT /api/events/:id/heard-from {value} — creator only, after the reveal. */
export async function setHeardFrom(request: Request, env: Env, eventId: string): Promise<Response> {
  const email = await requireSession(request, env);
  const event = await requireCreator(env, eventId, email);
  if (event.status !== "revealed") {
    throw new HttpError(409, "You can answer this after the reveal", "notRevealed");
  }
  const body = await readJson(request);
  if (!isHeardFrom(body.value)) {
    throw new HttpError(400, "Pick one of the listed answers", "badHeardFrom");
  }
  // The status is repeated in the write, so an undone reveal in between can't
  // leave an answer on an event that isn't revealed.
  const res = await env.DB.prepare("UPDATE events SET heard_from = ? WHERE id = ? AND status = 'revealed'")
    .bind(body.value, eventId)
    .run();
  if (!res.meta.changes) throw new HttpError(409, "You can answer this after the reveal", "notRevealed");
  return json({ heardFrom: body.value });
}
