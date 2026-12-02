# Ariadne App — Agent Context

This file provides context for AI coding agents (Claude, Cursor, Copilot, etc.) working in this repo.

---

## Mixpanel Analytics

**Token:** `fd4826c41ed1184899b0350f4507593d`  
**Project:** The Knox Index  
**SDK:** `mixpanel-browser` (web), `mixpanel-react-native` (native)

### Platform Split

The codebase uses Expo's platform-specific file resolution:

| File | Used on |
|---|---|
| `lib/analytics.web.ts` | Web (Vercel) — uses `mixpanel-browser` |
| `lib/analytics.ts` | Native (iOS/Android) — uses `mixpanel-react-native` |

Both files export the same public API:
```typescript
track(event: string, properties?: Properties): void
identify(userId: string): void
setSuperProperties(props: Properties): void
startTimer(label: string): void
elapsedMs(label: string): number
stopTimer(label: string): number
```

### Ad-blocker Bypass (Web)

The GTM Custom HTML tag that calls `mixpanel.init()` sets `api_host` to `window.location.origin + '/api/mp'`.

Expo Router generates its own Vercel routing config at build time (`.vercel/output/config.json`), which overrides `vercel.json` rewrites. For this reason the proxy is exposed directly at `/api/mp/*` — Expo API routes are always reachable at `/api/*` without any rewrite needed.

The proxy handler lives at `app/api/mp/[...path]+api.ts` and forwards all methods to `https://api.mixpanel.com`.

**Do not change `api_host` to point directly at `api.mixpanel.com`** — direct calls are blocked by common ad-blockers and privacy extensions.

### Tracking Plan (12 Areas)

| Area | Key Events |
|---|---|
| 1. Session lifecycle | `session_started`, `session_ended`, `session_resumed` |
| 2. Data load performance | `data_loaded` (time_to_load_ms), `data_load_failed` |
| 3. Politician engagement | `politician_selected`, `politician_dwell` (dwell_ms), `standings_group_changed` (group, old_group, rank, total) |
| 4. Filter interactions | `filter_changed` (filter_type, old_value, new_value, result_count), `rising_topics_mode_changed` (mode, old_mode), `fastest_growing_mode_changed` (mode, old_mode), `content_measure_changed` (measure `'tags'` \| `'views'`, old_measure, dimension — the Content card's Posts / Views toggle), `filter_sheet_opened` (section `'period'` \| `'platform'` \| `'sort'`), `filter_sheet_applied` (changed, changed_count), `filter_sheet_register_tapped` (waitlist) — the mobile Filters sheet |
| 5. Sort interactions | `sort_changed` (sort_key, old_sort_key, page — `'affiliation'` on the affiliation page) |
| 6. Post card & video | `post_card_opened`, `video_opened`, `tiktok_link_tapped` |
| 7. Registration funnel | `cta_bar_shown`, `cta_bar_tapped`, `unlock_modal_opened`, `registration_submit_attempted`, `registration_succeeded`, `registration_failed`, `locked_insights_cta`, `waitlist_modal_opened`, `waitlist_joined` |
| 8. Error recovery | `error_recovered` (recovery_ms), `posts_error_shown`, `posts_error_recovered` |
| 9. Scroll depth | `section_reached` (section, method) |
| 10. Navigation | `date_range_changed`, `wing_changed`, `index_switched` (from_tenant, to_tenant) |
| 11. Header search | `search_result_selected` (result_type, politician_id, group_key, locked, position, query_length), `search_register_tapped` (query_length) |
| 12. Status pages | `not_found_shown` (path), `no_access_shown` (subject), `status_page_cta_tapped` (page, action, subject) |

### Super Properties

Set on every event via `setSuperProperties`:
- `platform` — `'web'` | `'ios'` | `'android'`
- `screen_category` — `'dashboard'`

### Do Not Track

`ignore_dnt: false` — the SDK respects the browser's Do Not Track header. Do not change this without legal review. The Knox Index has a UK audience and may fall under UK GDPR / UK PECR obligations.

### Adding New Events

1. Call `track('event_name', { ...props })` from the relevant component or hook
2. Keep event names `snake_case`
3. Include contextual props (e.g., `politician_id`, `party`, `sort_key`) — avoid PII
4. Document new events in the tracking plan table above

---

## Stack

- **Framework:** Expo SDK 52 / expo-router 4
- **Deployment:** Vercel (web), EAS (native)
- **Language:** TypeScript strict
- **Styling:** React Native StyleSheet + Expo Linear Gradient + glassmorphism patterns
- **Error tracking:** Sentry (`lib/sentry.ts`, reads `EXPO_PUBLIC_SENTRY_DSN`)
- **Data:** BigQuery via `/api` routes; GCS bucket for post data

## Multi-tenant dashboards

One deployment serves several dashboards, one per path on `index.knox.digital`:

| Host | Tenant | `dashboard.id` | Grouping | Access |
|---|---|---|---|---|
| `index.knox.digital/uk` | The Knox Index | 1 | Party | Public |
| `index.knox.digital/worldleaders` | World Leaders | 2 | Region | Waitlist: guest view open; full view `@knoxdigi.com` / `@knox.digital` auto, others approved by hand |

- The registry is `lib/tenants.ts`. Adding a subdomain = one entry there + a
  Vercel domain. Full guide: `docs/tenants.md`
- The path names the index on every site: `/uk` and `/worldleaders` are the
  dashboards; account pages are `/account/<slug>` on the index the tab came
  from (and move to the other index if the person is only there); `/` goes to
 the tab's last index. Affiliation pages (one party on UK, one region on
 World Leaders) are `/affiliation/<groupKey>` and resolve their index the
 same way. Build links with `homeHref()` / `accountHref()` /
 `affiliationHref()` from `lib/indexPaths.ts`. The page sends its index as `?tenant=` and
  `x-knox-tenant`; `guardTenant` still applies that index's access rules
- One Knox Factor per person: someone on several indexes keeps the scores of
  their home index (lowest dashboard id) everywhere (`lib/sharedScores.ts`)
- The PREVIEW bar and its Full access only work on Vercel preview builds:
  `app.config.js` writes `VERCEL_ENV` into the build, and the server checks
  `VERCEL_ENV` too
- The DASHBOARD ID identifies a tenant (`?tenant=2`, `x-knox-tenant: 2`,
  `tenant_access.tenantId`). `tenantById()` also accepts the slug
- Server routes MUST call `guardTenant(request)` before querying, and pass
  `tenant.dashboardId` into the SQL builders — `accountWeb()` / `postWeb()`
  take it explicitly and have no default
- `Politician.groupKey` is the colour + grouping key for the ACTIVE tenant
  (party key or region key); `partyLabel` is always the real party
- Client copy, grouping and map come from `useTenant()`; never trust the client
  for data scope
- Access modes (`lib/tenants.ts`): `public` (UK), `waitlist` (World Leaders)
  and `authenticated`. On a waitlist index anyone gets the guest view (top 5,
  Yesterday and Last 7 days, no post feed, no growth or topics), exactly like
  a signed-out UK visitor. The full view needs an allowed domain or an
  `approved` access doc; joining needs a verified sign-in first, then the
  profiling form files a `pending` doc, approved in the admin panel. Guest
  limits are client-side, as on the UK index

### Access storage (Firestore + Brevo, not BigQuery)

- The gate (`lib/tenantAccess.ts`) is backed by **Firestore**, keyed by
  Firebase uid. One doc `tenantAccess/<uid>__<tenantId>` holds
  `{ firebaseUid, tenantId, status, requestedAt, decidedAt, decidedBy }` and
  **no identifying fields** — no email or name. `decidedBy` is the admin's uid
- The person's details (name, company, LinkedIn, …) live only in **Brevo**,
  tied back by the `FIREBASE_UID` contact attribute (`lib/brevoProfile.ts`).
  The admin panel and decision emails read the email live from Firebase Auth
  by uid; they never store it
- A request is filed only for a **signed-in** caller (`POST /api/tenant/access`
  401s guests; any email in the body is ignored). The approval email's link
  carries the uid, not the email (`lib/accessLink.ts`)
- Identity is resolved in one place: `lib/sessionIdentity.ts`
- **Setup / ops:** Firestore must be enabled on the Firebase project, and its
  security rules must DENY client access to `tenantAccess` and `users` (the
  Admin SDK bypasses rules; writes are server-side only). Brevo needs a
  `FIREBASE_UID` contact attribute. Migrate the old BigQuery `tenant_access`
  rows with `scripts/migrate-access-to-firestore.mjs` (dry run, then
  `--commit`) BEFORE this reaches a shared deployment, or existing approved
  users lose access until they are migrated. BigQuery still runs the
  dashboards; only access records left it
- `npm run check:tenants` guards host routing, access rules, gate leaks and
  region coverage; `npm run check:access` guards the approval token. Run them
  with the other checks

### Affiliation page

- `/affiliation/<groupKey>`: the account page widgets fed with one group's
 members added up. Data from `GET /api/affiliation-page?group=&range=&platform=`
 (`lib/affiliationPage.ts` holds the pure maths)
- Group Knox Factor = the mean of its members' Knox Factors; the standings
 rank groups by that mean. KPIs are the members' range totals summed; the
 radar is the mean of member scores per platform
- The leader is the member typed `party_leader` / `prime_minister` with the
 most followers; none on World Leaders (no account types there)
- The member leaderboard is the dashboard `RankBoard` (`showSearch={false}`)
 with the same guest limit as the dashboard

### Adding and removing people

- Membership is one row per person per dashboard in
  `metadata.person_x_dashboard`. TikTok also needs the account in
  `ariadne_tiktok_demo.account_x_dashboard`; X needs a confirmed
  `metadata.account_link` row
- When someone leaves (a leader leaves office, an MP loses their seat), do not
  delete their rows. Set `ended_at` (the date they left) and `end_reason` on
  their `person_x_dashboard` row for that dashboard. If the date is not
  confirmed, use the day you marked it and say so in `end_reason`
- A row with `ended_at` set drops that person from that dashboard on every
  platform: the site gates (`accountWeb()`, `postWeb()`, `xBaseCtes()`) and the
  n8n 'Brief writer (all dashboards)' all skip it. Their other dashboards are
  unaffected
- When a new leader takes over, add their `person_x_dashboard` row (and the
  TikTok `account_x_dashboard` row) and update `metadata.person.display_job_title`

### Subjects (topics)

- The final topic list is `metadata.topic`: parent topics (`parent_topic` NULL)
  and subtopics. X tags use it directly
- TikTok still tags with the old `ariadne_tiktok_demo.topic` list. Until
  KitSoft move it onto the final list, the site matches old names to final
  ones itself: same name, or the hand-made list in `lib/topicAliases.ts`. An
  old topic that matches nothing shows as 'Other topics'
- Backend topic fixes (the misfiled FOREIGN_AFFAIRS subtopics, retagging) are
  KitSoft's: the site does not write to the topic tables
- Subject charts count parent topics. On the account page a subtopic gets its
  own slice once the period has 10+ tagged posts and the subtopic is on 3+
  posts and 15%+ of the tags (`lib/accountPage.ts` STANDOUT_*)

## Branches and staging

| Branch | Who | Preview |
|---|---|---|
| `staging-rowen` | Rowen's staging. Every change lands here first | `theknoxindex-git-staging-rowen-steveaarons-projects.vercel.app` |
| `dev` | Shared integration branch (KitSoft merge here too) | `theknoxindex-git-dev-steveaarons-projects.vercel.app` |
| `main` | Production, `index.knox.digital`. Steve merges `dev` into it | Live |

- Work on `staging-rowen`, check it on its preview, then merge it into `dev`
- Never push straight to `main`
- Email links (sign-in, waitlist, approvals) follow the site the request came
  from (`emailOrigin` in `lib/accessEmails.ts`), so each preview links to itself
- A new preview address must be added to Firebase's authorised domains before
  Google sign-in and email links work on it

## Key Conventions

- One job per component/hook; compose upward for complexity
- Analytics calls are always try/catch wrapped — never allowed to crash the app
- `fetchWithRetry` (`data/fetchWithRetry.ts`) for all API calls — retries 3× on network errors and 5xx
- Dark glassmorphist design language; tactile haptics via `expo-haptics`
