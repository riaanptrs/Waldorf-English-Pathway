# Operational monitoring (Axiom Personal)

Status (2026-12-27): OptiLife Tech Personal organization, dedicated US East 1 dataset and scoped encrypted Supabase secrets are configured. Quota migration 20261227161527 is already applied in production. Edge Function v3 deployed; live synthetic smoke event returned HTTP 200 and dataset has ingested events. Temporary service-only synthetic probe was removed and deployed source checked. The smoke probe verified actual quota and Axiom delivery with synthetic identity, not real client authentication; unauthenticated requests returned HTTP 401. Client changes remain draft and are not active in the released website/app. Guardian opt-in and updated privacy notice are included in this branch; client browser and signed-in end-to-end validation remain rollout gates. No paid log drain or paid plan is required within free quotas. Keep existing native Supabase logs and audit/diagnostic tools. Do not deploy paid services, publish an Android release, or activate external logging without validation.

1. Create Axiom dataset `waldorf-english` in a Personal organization. Create an API token with only ingest permission on that dataset. Verify retention, regional processing and privacy notice; keep separate tokens for each project.
2. In the corresponding Supabase project's Edge Function Secrets, set `AXIOM_TOKEN` to that token; set `AXIOM_INGEST_HOST` to the chosen documented HTTPS region base if not using api.axiom.co. Never place tokens in Git, the app or the browser. Do not enable a paid Supabase log drain. Remove the token to disable forwarding immediately.
3. Apply the included SQL migration and deploy `operational-logs` (custom JWT verification calls Auth getUser endpoint for every request; gateway legacy JWT check is disabled to support new keys). Verify with test sessions before merging/releasing client changes.
4. Run `node --test supabase/functions/operational-logs/sanitize.test.mjs`. Confirm malformed entries, unverified users and quotas reject. Verify test event arrival in Axiom; ensure no raw URLs, tokens, emails, IDs, content, drafts, health/diet details, receipt contents, stack traces or free-form messages appear. Check the correct dataset and no cross-project delivery. Recheck the existing app test suite and release process before rollout.

The endpoint accepts 1–5 sanitized events per request, max 4 KiB body; service-role-only DB quotas are 40 events/account/day and 1,000/project/day. Clients send best effort, do not retry while rate-limited, and only send authenticated technical diagnostics. Logged events are client-reported, not authoritative audit records. Support references are random run identifiers, not the student/user ID. Anonymous or pre-auth failures remain in native Supabase Auth logs; browser third-party media failures are limited by cross-origin restrictions. No session replay, tracking location or raw content. Storage/processing terms and applicable notices must be reviewed before enabling the token.

Axiom query example (select dataset in UI):
```apl
['waldorf-english']
| where kind in ('exception', 'warning', 'request_failed')
| sort by _time desc
| take 100
```

Local lesson progress and guardian audit data are unchanged. The integration only detects failures in eligible signed-in browser sessions; it does not implement cloud synchronization for lessons.

## Support dashboard

Open https://app.axiom.co/optilife-tech-beth/dashboards/uid/waldorf-support. The dashboard separates synthetic pipeline checks from client-reported incidents. Use Axiom Query to search a support reference:

```apl
['waldorf-english']
| where source == 'client_reported' and support_ref == '000000000000'
| sort by _time desc
| take 100
```

Replace the example with the randomly generated reference shown to the guardian in the portfolio. The guardian must enable diagnostics in their tab, and can disable them there. No lesson progress keys or existing account consent version are modified. Never use a zero error counter as proof of availability; client-side reporting excludes unauthenticated errors and is best effort. Use the private Supabase audit for registration and attempts.
