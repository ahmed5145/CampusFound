-- 011_isolate_campuses.sql
-- Makes a shared database safe for more than one campus, and records returned items.
-- Safe to run before deploying the matching app code.

BEGIN;

-- Buildings: two campuses can both have a "Main" or an "Olin".
UPDATE buildings
SET campus_id = (SELECT id FROM campuses WHERE slug = 'luther')
WHERE campus_id IS NULL;

ALTER TABLE buildings ALTER COLUMN campus_id SET NOT NULL;
ALTER TABLE buildings DROP CONSTRAINT IF EXISTS buildings_name_key;
ALTER TABLE buildings ADD CONSTRAINT buildings_campus_name_key UNIQUE (campus_id, name);

-- Moderators belong to one campus. Existing rows are Luther's.
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS campus_id UUID REFERENCES campuses(id) ON DELETE RESTRICT;

UPDATE admin_users
SET campus_id = (SELECT id FROM campuses WHERE slug = 'luther')
WHERE campus_id IS NULL;

ALTER TABLE admin_users ALTER COLUMN campus_id SET NOT NULL;
ALTER TABLE admin_users DROP CONSTRAINT IF EXISTS admin_users_email_key;
ALTER TABLE admin_users ADD CONSTRAINT admin_users_campus_email_key UNIQUE (campus_id, email);

-- Used by scripts/add-campus.mjs to check moderator addresses.
ALTER TABLE campuses ADD COLUMN IF NOT EXISTS email_domain TEXT;
UPDATE campuses SET email_domain = 'luther.edu' WHERE slug = 'luther' AND email_domain IS NULL;

-- Returned items, so "how many went back to their owner" has an answer.
ALTER TABLE listings ADD COLUMN IF NOT EXISTS returned_at TIMESTAMPTZ;
ALTER TABLE listings DROP CONSTRAINT chk_status;
ALTER TABLE listings ADD CONSTRAINT chk_status CHECK (status IN ('active', 'removed', 'returned'));

ALTER TABLE moderation_events DROP CONSTRAINT chk_moderation_action;
ALTER TABLE moderation_events ADD CONSTRAINT chk_moderation_action CHECK (
  action IN (
    'listing_removed',
    'listing_restored',
    'listing_returned',
    'report_resolved',
    'report_dismissed',
    'report_reopened'
  )
);

COMMIT;
