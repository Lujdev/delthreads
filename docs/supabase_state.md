# Supabase State (delthreads)

Project:
- Name: `delthreads`
- Project ID: `mjdbhgzpcyycynuchvzs`

Applied migrations:
- `20260220163129_init_threads_cleanup_schema`
- `20260220163147_harden_rls_and_function_search_path`
- `20260220183738_add_manual_delete_runs_table`

Created tables:
- `public.connected_accounts`
- `public.oauth_tokens`
- `public.delete_jobs`
- `public.delete_job_runs`
- `public.manual_delete_runs`

Security status:
- RLS enabled on all tables above.
- Security advisors currently return no lints.

Operational note:
- `oauth_tokens` is intentionally blocked for authenticated users via RLS policy.
- Token writes/reads are performed by server-side `service_role` only.
