-- Manual rollback, never applied during Phase 1 review.
-- This removes OS data only. Export OS rows before applying if they must be retained.
DROP TABLE IF EXISTS public.os_prospects;
DROP TABLE IF EXISTS public.os_activity_events;
DROP TABLE IF EXISTS public.os_daily_metrics;
DROP TABLE IF EXISTS public.os_revenue_snapshots;
DROP TABLE IF EXISTS public.os_sync_runs;
-- Policies and indexes on those five tables disappear with their tables.
-- Separately remove ONLY the deployed os-ingest function through Cloud function tools.
-- Remove ONLY the BluePipeOS lazy import and /os Route from src/App.tsx, and src/os.
-- No monthly, Auth, storage, owner, public page or navigation changes are part of rollback.
