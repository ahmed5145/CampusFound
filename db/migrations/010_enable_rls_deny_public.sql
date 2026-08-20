-- 010_enable_rls_deny_public.sql
-- Lock down direct PostgREST access via the anon/authenticated roles.
-- The Next.js app uses SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.
-- With RLS enabled and no policies, anon/authenticated cannot read or write rows.

ALTER TABLE IF EXISTS public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.moderation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.campuses ENABLE ROW LEVEL SECURITY;

-- Force RLS for table owners as well (defense in depth for non-service roles).
ALTER TABLE IF EXISTS public.buildings FORCE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.listings FORCE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.reports FORCE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.moderation_events FORCE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.admin_users FORCE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.campuses FORCE ROW LEVEL SECURITY;

-- Revoke broad table grants that Supabase often applies by default.
REVOKE ALL ON TABLE public.buildings FROM anon, authenticated;
REVOKE ALL ON TABLE public.listings FROM anon, authenticated;
REVOKE ALL ON TABLE public.reports FROM anon, authenticated;
REVOKE ALL ON TABLE public.moderation_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_users FROM anon, authenticated;
REVOKE ALL ON TABLE public.campuses FROM anon, authenticated;

-- Ensure the service role retains full access (bypasses RLS; grants still required for clarity).
GRANT ALL ON TABLE public.buildings TO service_role;
GRANT ALL ON TABLE public.listings TO service_role;
GRANT ALL ON TABLE public.reports TO service_role;
GRANT ALL ON TABLE public.moderation_events TO service_role;
GRANT ALL ON TABLE public.admin_users TO service_role;
GRANT ALL ON TABLE public.campuses TO service_role;
