-- The funnel between an app link and an event (MKT-258): how many people arrived, asked for a
-- sign-in link, and created an event, per source and UTC day. Like ref_counts (0005), nothing
-- about the visitor is stored: no ID, email or IP, and no link from a click to the person or
-- the event it led to. `ref` is '' when the step happened without a known ?ref=. Landing rows
-- always carry a ref; the Worker counts a landing only when one arrives. Additive: the version
-- before this one runs unchanged, so this is applied before the deploy.
CREATE TABLE funnel_counts (
  step  TEXT NOT NULL CHECK (step IN ('landing', 'signin', 'event_created')),
  ref   TEXT NOT NULL,
  day   TEXT NOT NULL,
  hits  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (step, ref, day)
);
