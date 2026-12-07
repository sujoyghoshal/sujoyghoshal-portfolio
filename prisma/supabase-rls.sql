-- Run after Prisma migrations if the application is hosted on Supabase.
-- Prisma connects with a trusted server database role with BYPASSRLS.
-- App sessions are Auth.js sessions, so Supabase API roles receive no table access.
BEGIN;

DO $$
DECLARE
    table_name text;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        '_prisma_migrations', 'users', 'accounts', 'sessions', 'verification_tokens',
        'auth_tokens', 'email_login_codes', 'profiles', 'project_categories',
        'projects', 'services', 'team_members', 'testimonials', 'skills',
        'experiences', 'education', 'certifications', 'achievements', 'social_links',
        'site_settings', 'inquiries', 'inquiry_notes', 'inquiry_events', 'quotations',
        'quotation_items', 'milestones', 'client_projects', 'payments', 'invoices',
        'webhook_events', 'notifications', 'activity_logs', 'rate_limits'
    ] LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
        EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', table_name);
        EXECUTE format('DROP POLICY IF EXISTS app_server_only ON public.%I', table_name);
        EXECUTE format(
            'CREATE POLICY app_server_only ON public.%I AS RESTRICTIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)',
            table_name
        );
    END LOOP;
END $$;

COMMIT;
