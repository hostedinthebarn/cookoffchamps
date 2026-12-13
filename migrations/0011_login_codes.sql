-- A 6-digit sign-in code beside each login link (SW-148). The code is stored as
-- a keyed hash; code_tries counts the tries made against it, so it stops working
-- after a few. Rows without a code (older ones, and co-organizer invites) have a
-- NULL hash and sign in by link only. Additive: the version before this one runs
-- unchanged on the new columns, so this is applied before the deploy.
ALTER TABLE login_tokens ADD COLUMN code_hash TEXT;
ALTER TABLE login_tokens ADD COLUMN code_tries INTEGER NOT NULL DEFAULT 0;
