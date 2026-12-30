// The funnel counter (MKT-258): landing, sign-in and event created, per source and UTC day, in
// funnel_counts. Same rules as ref_counts: only the fixed list of refs below is accepted, nothing
// about the visitor is stored, and a failed write never stops the request.

import type { Env } from "./env";
import { guideRefs, printableRefs } from "../shared/foodTypes";
import { LANDING_REF } from "../shared/refs";

/**
 * The surfaces that link back to the home page with a ?ref=: the results page and
 * the reveal (SW-59), the QR codes on the printables (SW-62), the guides' closing links (SW-63)
 * the social posts, one ref per platform: fb, ig, yt, pin (BIZ-57), and links from our blog
 * (the parent site): blog (BLOG-35), and the landing pages' Start buttons: welcome (MKT-290).
 */
export const REFS = new Set([...printableRefs(), ...guideRefs(), "results", "reveal", "fb", "ig", "yt", "pin", "blog", LANDING_REF]);

export type FunnelStep = "landing" | "signin" | "event_created";

/** The ref if it is on the list, else null. Anything else, from a link or a request body, is dropped. */
export function knownRef(value: unknown): string | null {
  return typeof value === "string" && REFS.has(value) ? value : null;
}

/** The query parameter that carries a ref from the sign-in screen, through the emailed link, to the create form. */
export const FROM_PARAM = "from";

/** `path` with ?from=<ref> added, or unchanged when there is no ref. Keeps any query and #fragment. */
export function withFrom(path: string, ref: string | null): string {
  if (!ref) return path;
  const url = new URL(path, "https://x.invalid");
  url.searchParams.set(FROM_PARAM, ref);
  return url.pathname + url.search + url.hash;
}

/** Adds one to today's count for a step. `ref` null counts under '' (no known source). Never throws. */
export async function countStep(env: Env, step: FunnelStep, ref: string | null): Promise<void> {
  try {
    await env.DB.prepare(
      "INSERT INTO funnel_counts (step, ref, day, hits) VALUES (?, ?, ?, 1) ON CONFLICT (step, ref, day) DO UPDATE SET hits = hits + 1",
    )
      .bind(step, ref ?? "", new Date().toISOString().slice(0, 10))
      .run();
  } catch (err) {
    console.error(err);
  }
}
