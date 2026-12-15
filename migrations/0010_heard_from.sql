-- "How did you hear about Cookoff Champs?" (MKT-149). One optional answer per
-- event, from a fixed list, set by the event's creator after the reveal. It is a
-- column on the event, not a table, so a DELETE of the event row removes it (the
-- privacy page says "deleted with the event"). It is linked to the organizer's
-- account through the event, so the page never calls it anonymous. No free text.
ALTER TABLE events ADD COLUMN heard_from TEXT
  CHECK (heard_from IS NULL OR heard_from IN ('facebook', 'instagram', 'youtube', 'google', 'friend', 'other'));
