-- 001_seed_buildings.sql
-- Luther College's buildings. Run after every migration. Safe to run again.
-- Other campuses are added with scripts/add-campus.mjs, not with a seed file.

INSERT INTO buildings (name, campus_id)
SELECT seed.name, campuses.id
FROM campuses
CROSS JOIN (VALUES
  ('Main'),
  ('Union'),
  ('Loyalty'),
  ('Koren'),
  ('Larsen'),
  ('CFA (Center for the Arts)'),
  ('CFL (Center for Faith and Life)'),
  ('Farwell'),
  ('Ylvisaker'),
  ('Brandt'),
  ('Dieseth'),
  ('Miller'),
  ('Olin'),
  ('Valders'),
  ('SHL (Sampson Hoffland Laboratories)'),
  ('Jenson Hall'),
  ('Gerdin Fieldhouse')
) AS seed(name)
WHERE campuses.slug = 'luther'
ON CONFLICT (campus_id, name) DO NOTHING;
