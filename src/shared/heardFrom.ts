// The fixed answers to "How did you hear about Cookoff Champs?" (MKT-149).
// Deliberately no free text. The same six values are in the CHECK in
// migrations/0010_heard_from.sql; the worker test keeps the two in step.
export const HEARD_FROM = ["facebook", "instagram", "youtube", "google", "friend", "other"] as const;

export type HeardFrom = (typeof HEARD_FROM)[number];

export function isHeardFrom(value: unknown): value is HeardFrom {
  return typeof value === "string" && (HEARD_FROM as readonly string[]).includes(value);
}
