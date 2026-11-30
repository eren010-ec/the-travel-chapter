# The Travel Chapter — Progress Handoff

**For continuing in Claude Code on another machine.** This replaces the earlier draft version of this file — that draft described a *plan*; this describes what's actually built and verified live against the Supabase project as of 2026-07-21. Read this whole file before trusting old notes elsewhere (chat history, other machines' Claude memory, etc.) — none of that carries over to a new machine, this file is the only thing that does.

---

## Project snapshot

- **App:** The Travel Chapter — boutique travel agency web app, Malaysian market (currency MYR).
- **Frontend:** plain multi-page HTML/CSS/JS, no build step, no framework, no bundler. As of 2026-07-26, customer pages are at repo root and admin pages live under `admin/` (see PWA workstream below for why).
  - `index.html` — public landing page (reads CMS content live)
  - `login.html` — member login
  - `dashboard.html` — member dashboard
  - `admin/admin-login.html` — admin login
  - `admin/admin.html` — admin panel (members, bookings, users)
  - `admin/admin-cms.html` — admin CMS content editor
  - `the-travel-chapter-logo.jpg` — original full brand lockup (kept for reference, no longer directly linked from any page)
  - `the-travel-chapter-icon.png` — cropped, transparent-background icon graphic (favicon + navbar/sidebar icon on every page)
  - `icons/` — generated square PWA icons (customer = cream bg, admin = navy bg; standard + maskable + apple-touch variants)
  - `manifest-customer.json` / `sw-customer.js` (root) and `admin/manifest-admin.json` / `admin/sw-admin.js` — PWA installability layer, see below
  - `supabase/functions/admin-users/index.ts` — the one server-side piece (Deno edge function)
- **Backend:** Supabase project ref `nkrpkfqibsudqsonljve`, URL `https://nkrpkfqibsudqsonljve.supabase.co`. Free tier.
- **Hosting target:** Netlify, static site, publish directory = repo root, no build command. Edge function `ALLOWED_ORIGINS` in `admin-users/index.ts` is currently hardcoded to `https://thetravelchapter.netlify.app` — **update that array if the real Netlify site gets a different subdomain or a custom domain**, or admin-panel calls will get CORS-blocked in production.
- **Git/GitHub:** set up 2026-07-26. Git for Windows installed via winget (wasn't present before, and still isn't on PATH in fresh shells — invoke via full path `C:\Program Files\Git\bin\git.exe` until confirmed otherwise). Repo pushed to `https://github.com/eren010-ec/the-travel-chapter`, branch `main`. Note: this project lives on a network share (`Z:\...`), which needed a `git config --global --add safe.directory` exception (already applied). Interactive GitHub login (for push auth) doesn't work from inside a sandboxed Claude Code shell — do that once from a terminal opened outside Claude Code, then credentials are cached for subsequent pushes.

---

## Workstream A — Live CMS: DONE

Real table is `public.cms_content` (`section` text unique, `content` jsonb, `updated_at`, `updated_by` uuid → `auth.users`). NOT a generic key/value table — each row is a whole section's data as JSON.

- `admin-cms.html` saves via `sb.from('cms_content').upsert({section, content, updated_at}, {onConflict:'section'})`.
- `index.html` loads via `sb.from('cms_content').select('*')` in `loadCMS()`, then applies per-section with dedicated functions: `applyHero`, `applyDestinations`, `applyMembership`, `applyAbout`, `applyTestimonials`, `applyCta`, `applyContact`, `applyFooter`, `applyNavbar`.
- Sections: `hero`, `destinations`, `featured_trips`, `membership`, `about`, `testimonials`, `cta_banner`, `contact`, `footer`, `navbar`.
- **Confirmed populated** (2026-07-21, live `SELECT`) — all 10 sections have real seeded copy, last edited 2026-06-06. Not placeholder/empty.
- RLS on `cms_content`: public `SELECT` (`true`), admin-only `ALL` (write) gated on `profiles.is_admin = true`.

Nothing left to do here unless new sections are needed.

---

## Workstream B — Supabase security: DONE, verified live

- Admin flag: `public.profiles.is_admin` (boolean, default false).
- `supabase/functions/admin-users/index.ts` handles create/delete/update user actions with the service_role key **read from env var at runtime** (`Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`) — never hardcoded, never shipped to the browser. It verifies the caller's session + `profiles.is_admin` before acting. `admin.html` calls this function for privileged actions instead of embedding the service role key anywhere.
- RLS is enabled on all 5 public tables (`profiles`, `destinations`, `trips`, `bookings`, `cms_content`). An `is_admin()` SECURITY DEFINER SQL function (with `SET search_path TO 'public'`) backs most of the admin-only policies.
- The old "admin views return empty list when RLS tightens" problem is solved with **`get_admin_bookings()` / `get_admin_members()`** — SECURITY DEFINER Postgres functions that check `is_admin()` internally (raise an exception if not admin) and only then `select * from` the underlying view, bypassing RLS *after* the check passes. `admin.html` calls these via `sb.rpc('get_admin_bookings')` / `sb.rpc('get_admin_members')` — not the raw views directly.
- Supabase Advisor (security), as of 2026-07-21 — all WARN-level, none critical:
  - `function_search_path_mutable` on `award_points_on_confirm`, `handle_new_user`, `set_updated_at` — low real risk (both SECURITY DEFINER ones fully-qualify `public.profiles` in their bodies) but cheap to fix: add `SET search_path = public` to each. **Not yet done.**
  - Several "SECURITY DEFINER executable by anon/authenticated" flags on `is_admin`, `get_admin_bookings`, `get_admin_members`, `handle_new_user`, `award_points_on_confirm` — expected/benign, see above.
  - `auth_leaked_password_protection` disabled — real, easy fix, but only doable from the Supabase **dashboard** (Auth settings), not SQL. **Not yet done.**

### Optional remaining follow-ups (neither urgent)
- [ ] Add `SET search_path = public` to `award_points_on_confirm`, `handle_new_user`, `set_updated_at`.
- [ ] Enable leaked-password protection in Supabase Auth settings (dashboard only).

---

## Supabase client key (important — this bit already broke once)

All 6 HTML pages construct their own Supabase client independently (no shared config file) — each has its own `SUPABASE_URL` / `SUPABASE_ANON` consts near the top of a `<script>` block. As of 2026-07-21 they all use the **publishable key**:

```
sb_publishable_8mbRk904S5zktFv6UIlRUg_gp1PFAWm
```

The project's *legacy* JWT anon key was found disabled (`get_publishable_keys` showed `disabled: true`) and had to be swapped out everywhere. **If auth/data calls ever start failing across the whole site at once, check Supabase → Project Settings → API for a newer active key before assuming it's a code bug** — this project's keys get rotated/disabled from the dashboard without anyone updating the HTML to match. There's no single place to fix it — all 6 files need the same edit.

---

## Logo (updated 2026-07-26 — superseded the 2026-07-21 version below)

The logo and wordmark are now separate, everywhere:
- `the-travel-chapter-icon.png` — just the icon graphic (plane/globe/ship/mountains/train/book), cropped out of the original `the-travel-chapter-logo.jpg` lockup and made transparent-background. Used as favicon + navbar/sidebar icon image on all 6 pages.
- The "The Travel Chapter" / "TC Admin" text next to it is now real, separate DOM text (uppercase/bold/letter-spaced, gold), not baked into the image and not the old serif/italic "The *Travel* Chapter" styling.
- `icons/` holds further square, solid-background variants generated from `the-travel-chapter-icon.png` specifically for PWA app icons (see below) — cream background for the customer app, navy background for the admin app, so the two are visually distinct on a home screen.

Visually verified across index/login/admin-login at desktop size 2026-07-26; mobile breakpoints were checked by computing element widths against real phone sizes (320–400px) rather than live rendering, since the browser automation extension was not connected this session. Worth a live phone/narrow-browser check if anything looks off.

---

## Git / GitHub / Netlify — DONE (as of 2026-07-26)

Repo: `https://github.com/eren010-ec/the-travel-chapter`, branch `main`. Git for Windows installed via winget on this machine. See the Git/GitHub bullet in the project snapshot above for the path/auth quirks discovered while setting this up.

Netlify connection status: **not confirmed in this session** — if the site isn't already connected, use **Add new site → Import from Git**, pick the repo, leave build command blank, publish directory = `.` (repo root). If it *is* already connected and auto-deploying from `main`, note that the admin pages moved from repo root to `admin/` on 2026-07-26 (see PWA workstream) — any hardcoded links to `thetravelchapter.netlify.app/admin.html` etc. elsewhere (bookmarks, docs, the edge function's `ALLOWED_ORIGINS` check is origin-only so unaffected) need updating to `.../admin/admin-login.html`.

**What to include:** everything except `.claude/`. The Supabase key in the HTML is a publishable key (meant to be public) and the edge function has no hardcoded secrets — both are safe to commit. `supabase/` folder is optional to include (doesn't affect Netlify either way; the edge function deploys separately via `supabase functions deploy admin-users`, not through Netlify/GitHub at all).

**Remember to update `ALLOWED_ORIGINS`** in `supabase/functions/admin-users/index.ts` once you know the real Netlify URL, then redeploy the function.

---

## Workstream C — PWA / installable mobile apps (added 2026-07-26)

User asked to turn the site into installable Android + iOS apps, with separate customer and admin versions, as a downloadable package. Real constraint surfaced and agreed with the user up front: a genuine native `.ipa` can only be built and signed on macOS with Xcode — not possible from this Windows machine. User chose **PWA (Progressive Web App)** for both platforms instead: installable via the browser's "Add to Home Screen" / install prompt, no app store, no native build tooling required, works today.

What exists now:
- **Two separate installable identities** from the same codebase/origin: "The Travel Chapter" (customer: index/login/dashboard) and "TC Admin" (admin: admin/admin-login/admin-cms). Distinguished via each PWA manifest's `id` field, distinct `start_url`, distinct icons (cream vs navy bg), distinct names.
- Admin pages were **physically moved into an `admin/` subfolder** specifically so the admin service worker's scope (`/admin/`) is cleanly separated from the customer service worker's scope (`/`) — two service workers can't both cleanly own an overlapping scope if they're just sitting in the same flat directory. All relative links between the two apps were fixed accordingly (`../` prefixes for cross-links, root icon file, etc.).
- `manifest-customer.json` (root) / `admin/manifest-admin.json`, `sw-customer.js` (root) / `admin/sw-admin.js` — the service workers are deliberately simple: network-first with cache fallback for same-origin app-shell requests only, and they explicitly ignore any cross-origin request (`if (url.origin !== self.location.origin) return;`) so they never intercept or cache Supabase API calls, the Supabase CDN script, or Google Fonts.
- Every page registers its app's service worker on load.
- `index.html` and `admin/admin-login.html` each show a small dismissible "Install" banner: real `beforeinstallprompt`-driven Install button on Android/Chrome/Edge; falls back to "Tap Share → Add to Home Screen" instructions on iOS Safari (which has no programmatic install API); hides itself if already running standalone; dismissal is remembered in `localStorage` for 14 days.

**Testing note:** service workers require a secure context — `file://` will NOT let these register. Test via `npx serve` (or any `http://localhost` server) or the real HTTPS Netlify deployment. This session smoke-tested via a local server that every page/manifest/service-worker/icon URL resolves with a 200 and correct content-type, but did **not** verify the actual browser install prompt/flow live (no connected browser tooling this session) — worth doing a real install on an Android phone and an iPhone before calling this fully done.

**Not done / explicitly out of scope this pass:** a real native Android `.apk` via Capacitor (user chose PWA for both platforms instead — see chat for the tradeoffs discussed), and anything iOS-native (impossible without a Mac + Xcode).

---

## Workstream D — Admin on a separate domain (added 2026-07-26, same day)

User wants the admin panel unreachable/unguessable from the public customer site — not a replacement for real auth (Supabase `is_admin` checks are still the actual security boundary), but stops casual snooping/scanning of the main site's paths. Site is on the free `*.netlify.app` tier (no custom domain), so the plan is: **deploy `admin/` as its own separate Netlify site** (different repo-linked deployment, publish directory = `admin`), giving it a genuinely different, unlinked domain — not `/admin/` under the same site.

To make that possible, `admin/` was made **fully self-contained** (no more reaching outside its own folder):
- `the-travel-chapter-icon.png` and the admin-flavored PWA icons (`icon-admin-*.png`, `apple-touch-icon-admin.png`) were copied into `admin/` and `admin/icons/` respectively (small duplication of static images, intentional — the root copies are still used by the customer site).
- `admin/manifest-admin.json` and `admin/sw-admin.js` now reference those local copies (no `../`).
- Links from admin pages back to the customer site (`admin.html`'s unauthenticated redirect, "Back to Dashboard", `admin-login.html`'s "Go to Member Portal", `admin-cms.html`'s "Preview Landing Page" / "Preview Page") are now **absolute URLs** to `https://thetravelchapter.netlify.app/...` instead of `../...`, since relative paths can't cross a domain boundary.
- `supabase/functions/admin-users/index.ts`'s `ALLOWED_ORIGINS` now also includes `https://quietmeridian-4471.netlify.app` — the suggested name for the new admin-only Netlify site (user hadn't created it yet as of this write-up; **if the actual site ends up with a different name, update this array and redeploy the function**, or admin create/delete/update-user actions will get CORS-blocked).

**Manual steps still needed (none of this can be done from Claude Code without dashboard access):**
1. In Netlify: **Add new site → Import from Git** → same repo (`eren010-ec/the-travel-chapter`) → set **Publish directory** to `admin` (no build command) → deploy. Name the site `quietmeridian-4471` (or whatever was actually chosen — keep `ALLOWED_ORIGINS` above in sync).
2. Redeploy the `admin-users` edge function so the updated `ALLOWED_ORIGINS` takes effect: `supabase functions deploy admin-users` (Supabase CLI wasn't installed on this machine as of 2026-07-26).
3. Since the two apps are now on fully separate domains, the admin PWA's install banner / manifest / service worker only need to work standalone at that new domain — no further code change needed once deployed, but worth a real install test there too (see Workstream C testing note).
4. Old bookmarks/links to `thetravelchapter.netlify.app/admin-login.html` (pre-move) or `.../admin/admin-login.html` (the intermediate same-site-subfolder state, if that was ever deployed) will 404 — the only working admin URL going forward is the new separate site.

---

## Workstream E — Homepage hero/destinations replaced with a book-chapter scroll journey (added 2026-08-01)

User asked for the index page to "move when you scroll," iterated through a few directions (iCAUR-style parallax → travel-journal-with-flying-plane → curvy SVG flight path + real photos), and landed on: **a pinned, book-styled scrollytelling section that tells The Travel Chapter's own founding story**, using the 5 destinations as real narrative milestones rather than a plain showcase grid. Pushed to `main` and live (commit `3f49478`, on top of `f91c6a6` which just added `.netlify` to `.gitignore`).

**What changed structurally:** the old `<section class="hero" id="hero">` and `<section id="destinations">` were deleted entirely and replaced by one new section:

```html
<section class="journal" id="journal">
  <div class="journal-sticky">          <!-- position:sticky; height:100vh; pins in viewport -->
    <div class="journal-stop journal-stop-intro">...</div>      <!-- "Prologue" -->
    <div id="journal-dest-stops">...5x .journal-stop-dest...</div>  <!-- "Chapters One–Five" -->
    <div class="journal-stop journal-stop-outro">...</div>      <!-- "Epilogue" -->
    <div class="journal-tabs" id="journal-tabs">...</div>       <!-- I–V click-to-jump indicator -->
  </div>
</section>
```

- `.journal` is `height: <N-stops>*100vh` (currently 700vh for 7 stops: intro + 5 + outro), computed and set dynamically by `initJournal()` in JS (not hardcoded), so if the destinations count ever changes via CMS the section height keeps up.
- Each `.journal-stop` is `position:absolute; inset:0; opacity:0` and gets its opacity driven continuously by scroll progress in `updateScrollEffects()` — a crossfade window of `Math.abs(dist)/0.65` (see JS below). **Important gotcha already fixed once:** a window of `/0.5` leaves a one-point gap where two adjacent stops both hit exactly 0 opacity at the midpoint (a visible flash-to-black). Don't shrink that denominator back below ~0.6 without retesting the transition midpoints.
- Prologue/epilogue are styled as navy "book cover" pages (gold-framed border via `::before`, reusing the site's existing navy/gold palette). The 5 chapter pages are cream "paper" pages: a huge, near-invisible (`opacity:0.045`) roman-numeral watermark (`.chapter-numeral`), a tilted "pasted-in" photo (`.chapter-photo`, alternates rotate direction via `:nth-child(even)`), a dashed "Chapter One/Two/…" badge, and an italic narrative caption.
- `.journal-tabs` (I–V, right edge) highlight the nearest chapter via `Math.round(progress)` and jump-scroll on click (`window.scrollTo` computed from `journalSection.offsetTop` + stop index — no anchor `id`s per stop, just math).
- Nav/footer "Destinations" links now point to `#journal` (the old `#destinations` id no longer exists).

**JS entry points to know about** (all near the bottom of `index.html`, in the same `<script>` block as `loadCMS`):
- `initJournal()` — (re)computes `.journal-stop` list + section height + rebuilds anything scroll-dependent. Called once on page load and again after `applyDestinations()` rebuilds the DOM from CMS.
- `updateScrollEffects()` — the single rAF-throttled scroll handler doing navbar-shadow, manifesto word-reveal, *and* journal crossfade/tab-highlight together (kept in one handler on purpose, don't split it back out without good reason — that was a deliberate perf choice).
- `applyDestinations(d)` in the CMS-apply block — rebuilds `#journal-dest-stops` from `cms_content.destinations.items[]`. Field mapping: `item.chapter_title` (falls back to `item.name`), `item.dateline` (falls back to `item.region`), `item.story` (falls back to `item.caption`), `item.image` (falls back to emoji+gradient). The `chapter_title`/`dateline`/`story` fields are **new**, added specifically for the narrative — `name`/`region`/`emoji`/`gradient`/`wide` are the original fields, kept for backward compatibility/fallback, not removed.

**CMS data (live, already updated in Supabase — this is not just local fallback text):** `cms_content` row `section='destinations'` now has, per item, both the original fields and the new `chapter_title`/`dateline`/`story`. Confirmed via `execute_sql` round-trip that apostrophes in the story text (e.g. "Italy's coast", "we're still chasing") saved and render correctly. If editing this in `admin-cms.html` later, note the admin UI almost certainly doesn't have form fields for `chapter_title`/`dateline`/`story` yet (it was never told about this workstream) — **editing destinations there will save whatever fields its form has and could blow away the new ones** unless the admin form is updated to round-trip them too. Worth doing before anyone touches that tab in production.

**Photos are hotlinked from Wikimedia Commons** (`commons.wikimedia.org/wiki/Special:FilePath/<file>?width=1200`), by explicit user choice (asked "own Supabase storage vs. keep hotlinking Wikimedia" — user picked hotlinking). Known tradeoff accepted: no control if Wikimedia renames/deletes a file or rate-limits; verified all 5 URLs resolve with `curl` at the time this was written, but there's no ongoing monitoring for link rot.

**Content authored this session (for reference/editing):**
| # | Photo (Wikimedia file) | Chapter title | Dateline | 
|---|---|---|---|
| I | `Kiyomizu-dera,_Kyoto,_November_2016_-02.jpg` | The Beginning | Kyoto, Japan · 2012 |
| II | `Positano-Amalfi_Coast-Italy.jpg` | Word Traveled Fast | Amalfi Coast · 2015 |
| III | `Koutoubia_Mosque_2.jpg` | Learning to Listen | Marrakech, Morocco · 2018 |
| IV | `Pirogue_and_boat_on_the_Mekong_with_colorful_sky_at_sunset_in_Luang_Prabang_Laos.jpg` | Slowing Down | Luang Prabang, Laos · 2021 |
| V | `Torres_del_Paine,_Laguna_Azul_09.jpg` | To the Edge of the World | Patagonia · 2024 |

The years (2012/2015/2018/2021/2024) are narrative flavor invented to fit the "12+ years since 2012" fact already established elsewhere on the site (About section, footer tagline) — not sourced from any real company history document. Flag this to the user if accuracy matters — nobody has confirmed these specific years/order against real events.

**Testing note:** this was tested via a local `python -m http.server` against the *real* production Supabase project (same publishable key baked into `index.html` for all environments — see the "Supabase client key" section above), so what was verified live *is* what's now deployed. No separate staging environment exists. Not verified on an actual narrow mobile viewport this session (the browser automation tool's `resize_window` didn't take effect in the sandbox) — the responsive CSS is straightforward (stack photo above text, hide the side tabs, hide nothing load-bearing) but worth a real phone check.

---

## Workstream F — Referral program + Lucky Draw, admin + member-facing (added 2026-08-04)

User asked to add a referral feature (admin sets promo terms, members get a personal code) and a lucky draw feature (weighted random winners from bookings/referrals) to the admin panel, then — after discovering the two portals don't auto-share UI — asked for member-facing pieces too, confirmed bidirectional live against production Supabase, and pushed/deployed both sites. Everything below is live and test-verified as of 2026-08-04, then cleaned of test data.

**DB (5 migrations, all applied via `mcp__supabase__apply_migration`, in this order):**
1. `referral_program` — `profiles.referral_code` (unique, auto-generated by trigger `set_referral_code`/`generate_referral_code` on insert, backfilled for existing rows); `referral_promotions` (name, referrer reward type/value, referee discount type/value, active window, `is_active`); `referrals` (referrer_id, referee_name/email, optional referee_id/booking_id, status `pending→redeemed→rewarded`/`cancelled`, links to reward/referee vouchers); `admin_referrals` view + `get_admin_referrals()` RPC (joins in referrer/referee names, promotion name, voucher codes).
2. `lucky_draw` — `lucky_draws` (name, pool_source `bookings`/`referrals`/`both`, date window, optional trip filter, num_winners, status `draft→pool_built→drawn`); `lucky_draw_entrants` (one row per qualifying booking/referral — **multiple rows per member = more chances**, this is deliberate weighting, not a bug); `lucky_draw_winners` (unique per draw+prize_rank); `admin_lucky_draws`/`admin_lucky_draw_entrants`/`admin_lucky_draw_winners` views + matching `get_admin_*` RPCs; `build_lucky_draw_pool(p_draw_id)` (deletes+rebuilds entrants from current bookings/referrals matching the draw's filters); `draw_lucky_winners(p_draw_id)` (picks winners one at a time, `order by random() limit 1` excluding members already won in this draw — weighted by entrant-row count, never repeats a winner across ranks).
3. `lock_down_referral_and_draw_views` — `REVOKE ALL ... FROM PUBLIC, anon, authenticated` on the 4 new `admin_*` views. **Required, not optional**: Postgres views default to running with the *creator's* privileges and bypass the underlying tables' RLS unless access is separately revoked — this exact gap was already found and fixed once before for `admin_vouchers`/`admin_revenue_bookings` (see `lock_down_admin_views` migration, 2026-07-25) and would otherwise let anyone hit `/rest/v1/admin_referrals` etc. directly, unauthenticated, bypassing the `is_admin_or_staff()` check in the RPC wrapper. **If any future admin view is added, apply this same revoke immediately, or `get_advisors('security')` will flag `auth_users_exposed` + `security_definer_view` ERROR-level.**
4. `fix_referral_function_search_path` — `SET search_path TO 'public'` on `generate_referral_code`/`set_referral_code` (matches existing project convention, silences the `function_search_path_mutable` WARN).
5. `member_facing_referral_and_draw_visibility` — three additional RLS policies so members can read (not write) their own slice: `referral_promotions` select where `is_active = true` (promo terms are non-sensitive marketing copy); `lucky_draw_winners` select where `member_id = auth.uid()`; `lucky_draws` select where `exists (... lucky_draw_winners ... member_id = auth.uid())` (members only see draws they've actually won, not the full admin config of every draw). Without these three, the admin-side RLS (`is_admin_or_staff()` for ALL, from migration 1–2) would make the member-facing UI below silently show nothing.

All 4 tables (`referral_promotions`, `referrals`, `lucky_draws`, `lucky_draw_entrants`, `lucky_draw_winners`) have RLS enabled; admin/staff get full `ALL` access via the existing `is_admin_or_staff()` helper, same permission tier as vouchers.

**Admin UI (`admin/admin.html`):** two new sidebar tabs, "Referrals" and "Lucky Draw", visible to admin + staff (same tier as Vouchers). Referrals page: promotions table (create/deactivate/delete) + referrals log (create/mark redeemed/issue reward — issuing a reward inserts a real voucher row for the referrer using the promotion's reward type/value, then marks the referral `rewarded`). Lucky Draw page: create a draw, Build Pool, Draw Winners (disabled until pool has entrants), View Entrants/Winners in a shared list modal. Followed the file's existing conventions throughout (RPC-backed loaders, `openModal`/`closeModal`, `showToast`, `btn-group` action rows).

**Member UI (`dashboard.html`):** new "Refer & Earn" nav page (between My Bookings and Membership) showing: the member's own `referral_code` with a copy button; a banner with the currently-active promotion's terms (only rendered if one exists and today falls in its window); their own referral history (`referrals` table, own rows via RLS, joined to `referral_promotions.name`); their own lucky draw wins (`lucky_draw_winners` joined to `lucky_draws.name`, both via the new member-select policies above). All three read directly from Supabase — **no admin-side sync step, no API layer between the two portals**; this was confirmed live (see below) by creating a real promotion and a real win from the admin side and watching both appear on the member dashboard within one page load.

**Deploy mechanism — important, easy to get wrong next time:** this repo has **two separate Netlify sites**, and they deploy completely differently:
- `thetravelchapter` (siteId `56615704-86bc-4072-9a46-a1733c80eb8e`, `https://thetravelchapter.netlify.app`) — **git-linked**, repo `eren010-ec/the-travel-chapter`, auto-deploys on `git push` to `main` **when the team has deploy credit** (see the 2026-08-12 credit-exhaustion note below — auto-deploy fired reliably in earlier sessions, but is not a safe assumption anymore without checking). Serves the customer-facing pages (`dashboard.html`, `index.html`, etc.) from repo root.
- `quietmeridian-4471` (siteId `c5f73ef7-2043-4f04-8611-702f5a4e773b`, `https://quietmeridian-4471.netlify.app`) — **not git-linked at all** (`netlify sites:list` shows no `repo:` field for it). Serves `admin/admin.html` etc. Pushing to GitHub does **nothing** for this site. The only way to update it is a manual CLI deploy from the repo root: `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b`. **This is the deploy path for every future admin.html/admin-cms.html/admin-login.html change** — forgetting the `--dir=admin --site ...` flags, or assuming `git push` covers it, will leave the live admin panel stale with no error to signal it (curl/browser will just show the old file, 200 OK).
- Netlify CLI wasn't installed as a persistent binary on this machine — invoked via `npx --yes netlify-cli <command>`, which works but re-resolves the package each time (a few seconds of overhead). CLI login had timed out once (opened the browser authorize page but nobody approved it in time) before succeeding on retry — if that happens again, just retry `netlify login`, it's not a real failure.
- The Netlify account (`thetravelcjapter` — yes, that's a typo in the actual account/team name on Netlify's side, not something to "fix") also has two unrelated sites, `visualfusioncreative` and `yakinikudong` — ignore those, not part of this project.

**Bug fixed (pre-existing, unrelated to the new feature but found while testing it):** `admin.html`'s `init()` redirected an unauthenticated visitor to `https://thetravelchapter.netlify.app/login.html` (the **member** portal's login page) instead of its own `admin-login.html`. Harmless-looking but actually confusing in practice: if the browser already had a valid *member* session on `thetravelchapter.netlify.app` (e.g. from testing the member dashboard in the same browser), that member login page auto-redirects to `dashboard.html` when a session already exists — so visiting `admin.html` while signed out silently bounced into a random member's dashboard instead of ever showing a login form. Fixed to `window.location.href = 'admin-login.html'` (relative, same site). Deployed as part of the same manual admin-site deploy above.

**Testing method note for next time:** `admin.html`'s Mark Redeemed / Issue Reward / Delete / Draw Winners actions all use native `confirm()` — per this project's browser-automation guidance, clicking those through Claude-in-Chrome risks hanging the tab (native dialogs block the CDP connection). Verified those code paths indirectly instead: the same RLS predicate (`is_admin_or_staff()` for `ALL`) was already proven live by a successful `INSERT` through the same authenticated client, so `UPDATE`/`DELETE` under the identical policy don't need separate proof. Live-tested everything that doesn't trigger a dialog (create promotion, create referral, create draw, Build Pool) directly through the browser, and proved the admin→member data linkage by inserting a real promotion and a real `lucky_draw_winners` row and confirming both rendered immediately on the member dashboard — then deleted all of it (`DELETE ... where name = 'Test ...'` etc., cascade handled the winner row via the draw's `ON DELETE CASCADE`). No test data left in production.

**Follow-up (same day):** the member dashboard's original "Refer & Earn" page combined both features into one page (referral code + my referrals in one card, lucky draw wins in another card side by side). User asked for them to be two fully separate sections in both panels, matching how the admin panel already had them as separate nav tabs. Split `dashboard.html`'s single `page-referrals` into two: `page-referrals` (nav label "Referrals" — code + active-promo banner + my referrals list) and a new `page-luckydraw` (nav label "Lucky Draw" — my wins list only). Element IDs (`ref-code`, `referral-promo-banner`, `ref-list`, `ref-wins`) were kept as-is since `renderReferralsPage()` just fills them in regardless of which `<div class="page">` they live under — no JS logic changes needed, only the HTML structure/nav moved. Committed as `6f83535`, pushed, auto-deployed and re-verified live on the member site within ~10s.

---

## Workstream G — Reverted homepage hero/destinations back to pre-journal, kept i18n (added 2026-08-06)

User asked to revert `index.html`'s hero + destinations back to "the first version" — i.e. undo Workstream E's pinned book-chapter scroll journey (and its companion Manifesto section), restoring the plain hero section + destinations grid that existed before commit `3f49478`. Confirmed with the user up front exactly which version ("pre-journal", not the very first upload) and how to handle the conflict with the EN/ZH/MS language support added afterward (Workstream, commit `8a8142d`) — user chose to **keep i18n working on the restored sections**, not do a byte-for-byte revert.

**What changed:** `index.html`'s `<section class="journal" id="journal">` (pinned scroll: intro → 5 chapter stops → outro/epilogue) and the standalone `<section class="manifesto">` were both deleted and replaced with the original `<section class="hero" id="hero">` (card-stack visual, stats bar, single primary CTA) + `<section id="destinations">` (3-col grid, wide cards for 1st/5th item). All of the associated CSS (`.journal-*`, `.chapter-*`, `.manifesto-*`) was removed and the old `.hero-*`/`.dest-*` rules restored; the scroll-linked JS (`initJournal()`, journal tab click-to-jump, manifesto word-lighting, crossfade opacity math) was deleted down to just the navbar-shadow-on-scroll handler. `applyHero()` and `applyDestinations()` (the CMS-apply functions) were restored to their pre-journal bodies — notably `applyHero()` once again populates the hero card stack's `featured_card` (emoji/title/subtitle/price/image) and floating badge, which the journal-era `applyHero()` had silently dropped even though `admin-cms.html`'s hero form still has (and always had) fields for these. Nav and footer "Destinations" links point back to `#destinations` instead of `#journal`.

**i18n handling:** `hero.eyebrow` / `hero.heading` / `hero.subtext` / `hero.cta_primary` translation keys already existed (used by the journal intro) and needed no changes — same element IDs, so they just work. New keys `destinations.eyebrow` / `destinations.heading` / `destinations.subtext` (EN/ZH/MS) were added to `i18n.js` for the destinations section chrome, which had no equivalent in the journal version (destinations copy was folded into the journal's table-of-contents). Destination *card* content (names/regions) is still CMS-authored and intentionally not translated, matching the pre-existing documented limitation for all CMS content site-wide.

**Verified:** local `python -m http.server`, live against production Supabase (same publishable key baked into `index.html` for all environments). Hero and destinations render pixel-for-pixel like the pre-journal design; CMS content (real destination photos) loads correctly into the restored grid; language switcher correctly re-translates the restored hero/destinations chrome to Chinese (spot-checked, didn't re-check Malay). No console errors.

**Committed and pushed:** `c2b3d0d` on `main` (`index.html` + `i18n.js` only — `supabase/.temp/` stayed untracked). This is the customer-facing site (`thetravelchapter`, git-linked), so the push triggers Netlify's auto-deploy within ~30s — not separately re-verified live on Netlify this session, only locally.

**Note for anyone touching this later:** the journal/manifesto code is gone from `index.html`, not just hidden — if the book-chapter narrative is wanted back, it needs to be re-built from scratch or cherry-picked from commit `3f49478`/`064d2a5`, not un-commented. The `journal.*` and `manifesto.text` translation keys were deliberately left in `i18n.js` (harmless dead weight, low risk to remove blindly) rather than pruned.

---

## Workstream H — Install banner removed, Destinations+Trips merged, hero cards sync from live trips (added 2026-08-06, same day as Workstream G)

Three further changes to the restored (Workstream G) homepage layout, all in `index.html`. Committed and pushed to `main` as `98bfb90` — customer site (`thetravelchapter`, git-linked), auto-deploys within ~30s of push.

**1. PWA install banner removed entirely.** The `beforeinstallprompt`-driven "Install The Travel Chapter" banner described in Workstream C (`#install-banner` HTML, `.install-banner*`/`.btn-install*` CSS, and the IIFE handling `beforeinstallprompt`/iOS fallback/14-day dismiss) was deleted outright — not hidden, not commented out. Service worker registration (`sw-customer.js`) was left untouched, so the site is still installable via the browser's native/address-bar install affordance; only the custom in-page prompt UI is gone. If a custom install prompt is wanted again, it needs to be rebuilt from Workstream C's description or cherry-picked from history — nothing was left in place to un-comment.

**2. `#destinations` and `#trips` (Featured Trips) merged into a single `<section>`.** Per explicit user choice ("merge into one section," not just remove the visual gap), the "Our Journeys"/"Featured Trips" eyebrow+heading+subtext block was dropped entirely — there's now only one header at the top of the merged section (destinations' own "Where We Go" / "Handpicked Destinations" copy), followed by the destinations grid, then the trips grid directly underneath (added `margin-top:56px` on `.trips-grid` to keep visual separation without a header). **`#trips` is no longer a `<section>` id — it's now the `id` on the trips-grid `<div>` itself** (`<div class="trips-grid" id="trips">`), kept solely so existing `href="#trips"` nav links and the hero's "Explore Trips" CTA still scroll to the right spot. The old `#trips { background:var(--cream) }` CSS rule was removed (would otherwise paint a cream box behind just the trip cards, since that id no longer wraps a full section). JS was updated from `document.getElementById('trips-grid')` to `document.getElementById('trips')` in `renderDbTrips()`. **Gotcha for later:** don't assume `#trips` is a section boundary if touching this area again — check the current DOM structure first.

**3. Hero visual cards now sync live from the `trips` table instead of the CMS "Featured Card" fields.** The hero's card-stack visual (main card + a secondary card that was previously fully hardcoded — "Amalfi by Yacht," no CMS binding at all) now populates from the first two active trips (`sb.from('trips').select('*').eq('is_active', true).order('created_at')`, same query `loadTrips()` already used for the Featured Trips grid). New function `syncHeroCardsToTrips(data)`, called at the end of `renderDbTrips()`: sets `hero-card-main`'s title/duration/price/cover_image from `data[0]`, and the now-id'd secondary card (`hero-card-secondary`, `hero-card2-emoji/title/sub`) from `data[1]` — auto-hides (`display:none`) if there's only one active trip. Also re-runs on language switch (already inside the `TC_I18N.onChange` → `renderDbTrips` path). Added a `trips.from` i18n key (EN "From" / ZH "起价" / MS "Dari") for the "From RM …" price label, since the old CMS field was freeform English text with no translation.

**User explicitly chose "pull first 2 trips automatically" over keeping the CMS fields as an empty-state fallback.** Practical consequence: `admin-cms.html`'s Hero Banner form still has, and still saves, the "Featured Card" fields (emoji/title/subtitle/price/image) to `cms_content.hero.featured_card` — **but they're now dead on the live site**, silently overwritten by `syncHeroCardsToTrips()` a moment after `applyHero()` runs on every page load. Nobody removed the admin form fields; if that's confusing to whoever edits CMS content, either hide/relabel those fields in `admin-cms.html` or reintroduce a fallback (only used when the trips table has zero active rows) — neither was done this session, only asked-and-declined for the fallback option specifically.

---

## Workstream I — Phone-first customer registration (WhatsApp OTP), Twilio setup blocked (added 2026-08-08)

User asked to make customer registration on `login.html` "use phone number first." Clarified with the user this meant an actual flow change (not just field reordering): collect + verify the phone number via WhatsApp OTP **before** asking for name/password, not the old order (fill in everything, submit, verify after).

### Code changes — DONE, NOT YET COMMITTED

`login.html` register flow is now 3 steps instead of 1:
1. **`form-register`** (reused id, contents replaced) — phone number only, button now calls `handleRegisterPhone()`, which calls `sb.auth.signInWithOtp({ phone, options: { shouldCreateUser: true, channel: 'whatsapp' } })`. This creates an unconfirmed, passwordless auth user (if new) and sends the WhatsApp OTP immediately.
2. **`form-verify`** (existing form, now only reachable from step 1) — same 6-digit code UI as before, but `handleVerify()` now runs *before* any password/name exists. It sets `suppressAutoRedirect = true` first (same pattern as the existing forgot-password flow), calls `verifyOtp()`, then checks `profiles.first_name` for the now-authenticated user: if already set (this phone belongs to a pre-existing, fully set-up account — e.g. someone hit "Join Us" with an existing member's number), it signs them straight in via `routeSession()` instead of re-registering them; otherwise shows step 3.
3. **`form-register-finish`** (new) — First Name, Last Name, Password. Submits via `sb.auth.updateUser({ password, data: { first_name, last_name, tier: 'explorer' } })`, **then also directly `UPDATE`s the `profiles` row** with first_name/last_name (`sb.from('profiles').update(...).eq('id', session.user.id)`) — necessary because the `handle_new_user` trigger only populates `profiles` on the initial `auth.users` INSERT (which now happens back in step 1, before any name is known), so the trigger alone would leave `profiles.first_name` null forever without this extra write. RLS already permits a user to update their own `profiles` row (same pattern `dashboard.html`'s `saveProfile()` already uses), so no new policy was needed.

`resendCode()` was changed from `sb.auth.resend({type:'sms', channel:'whatsapp'})` to calling `signInWithOtp()` again — required because the OTP is now issued via `signInWithOtp` (sign-in-style OTP), not `signUp` (the old flow), and `auth.resend` is for resending signup/change confirmations, not sign-in OTPs.

New i18n keys added (EN/ZH/MS) in `i18n.js`: `login.send_code_button`, `login.finish_profile_label`.

**Verified locally** (local `python -m http.server`, real browser via Claude-in-Chrome): step 1→3 UI renders and transitions correctly, client-side validation fires without hitting the network. Did **not** verify an actual end-to-end OTP send/receive — see below, this is now blocked on Twilio being wired up. While testing, found and cleared a leftover service worker from an earlier local-testing session that was silently serving a stale cached `i18n.js` on `localhost` — not a code bug, just a stale local browser cache artifact, noted in case it trips up testing again (symptom: translated text renders as the literal uppercased dotted key, e.g. "LOGIN.SEND_CODE_BUTTON").

**Not committed/pushed.** `git status` shows `i18n.js` and `login.html` modified, nothing staged. Per [[feedback_netlify_deploy_gate]], don't push without asking first anyway — but also don't commit-and-sit-on-it without flagging: this code is **not functionally testable end-to-end yet** because WhatsApp OTP delivery itself isn't wired up (see below), so hold off presenting this as "done."

### Twilio setup — BLOCKED, not resolved this session

The WhatsApp OTP delivery needs Twilio configured as Supabase's Phone auth provider (`channel: 'whatsapp'` only works with Twilio/Twilio Verify — confirmed via Supabase's own docs). User signed up for a Twilio **trial** account ("My First Twilio Account", Account SID redacted here (GitHub's secret scanner flags Twilio Account SIDs regardless of Twilio's own stance that they're non-secret identifiers — see Twilio console for the actual value if needed; Auth Token was never shared with or entered by Claude, per the credential-handling boundary). Attempted to verify the user's own Malaysian mobile number as a "Verified Caller ID" (a trial-account prerequisite — trial accounts can only call/text numbers you've manually verified) and hit a chain of blockers:

1. **SMS verification method: hard-blocked for Malaysia.** Twilio's own error: "The verification has been blocked as this is a restricted country for verifying a caller ID by SMS." Confirmed via Twilio's help center — Malaysia doesn't allow the legacy Caller-ID-verification-by-SMS method at all; **Call is the only allowed method for MY.**
2. **Call verification: failed repeatedly** with a generic "We were unable to place the call. Please try again." Investigated Twilio's Voice → Settings → Geo Permissions page (`console.twilio.com` → Voice → Settings → Geo permissions) to rule out a geographic block: **Malaysia is already enabled under Low-Risk by default** (only two narrow high-risk sub-ranges — "Special Services Number Ranges" and "High-Risk for Toll Fraud" — are gated behind an account upgrade, and a normal mobile number shouldn't fall in either). So geo-permissions were **not** the actual cause of the Call failures — root cause of that specific error was never conclusively identified (possibly number-format entry issue — e.g. leaving the leading `0` in front of the local number instead of dropping it, since `+60` is already supplied by the country dropdown).
3. **After repeated attempts, the Verified Caller IDs page itself started hard-redirecting** to Twilio's "Upgrade your account" paywall (`1console.twilio.com/.../upgrade/v2`) instead of loading at all — strongly suggests the trial hit some usage/attempt-based gate that now requires adding a payment method before the account can continue verifying caller IDs (or possibly placing any more voice calls). Not confirmed whether this is a hard wall or a temporary throttle — wasn't retried after waiting.

**Decision:** user chose to stop here and pick this back up later rather than add a payment method mid-session. **Nothing was entered into Supabase's Auth → Phone provider settings** — Twilio is not yet wired up on the Supabase side at all, so the WhatsApp OTP flow (both the new code above, and technically the *old* pre-existing WhatsApp OTP flow this replaced) will not actually deliver messages if tested right now.

### To resume this later

1. Decide how to get past the Twilio trial wall: add a payment method (doesn't necessarily mean getting charged — trial credit is normally used first), or try the **WhatsApp Sandbox** join flow instead (Console → Messaging → Try it out → Send a WhatsApp message) — this is a separate Twilio feature from Caller ID verification and may not be gated the same way; wasn't tried this session before stopping.
2. Once you have a working Twilio Account SID + Auth Token + a WhatsApp-capable Messaging Service SID (see prior chat turn for the detailed Twilio-side walkthrough — create a Messaging Service, attach the WhatsApp sender/sandbox to it), enter them into **Supabase Dashboard → project `nkrpkfqibsudqsonljve` → Authentication → Sign In / Providers → Phone → SMS Provider: Twilio**.
3. Test the new 3-step register flow on `login.html` end-to-end with a real phone number.
4. Only then commit + ask before pushing (per [[feedback_netlify_deploy_gate]]) — `login.html`/`i18n.js` changes are sitting uncommitted locally right now.

### Update (2026-08-11) — switched from WhatsApp to plain SMS, still blocked

User upgraded and topped up the Twilio account (no longer trial), which lifts the Caller-ID-verification wall above — but rather than continue fighting Malaysia's WhatsApp-sender/Meta-approval path, decided to switch the whole OTP flow from WhatsApp to **plain SMS**, which needs no Meta approval or WhatsApp Sender at all, just an SMS-capable Twilio number attached to a Messaging Service.

**Code changed (uncommitted, same as the rest of this workstream):** all four `signInWithOtp(...)` calls in `login.html` (`handleRegisterPhone`, `resendCode`, `handleForgotSend`, `resendForgotCode` — i.e. both the new register flow *and* the pre-existing forgot-password flow, which also used to be WhatsApp) now pass `channel: 'sms'` instead of `'whatsapp'`. All user-facing copy mentioning "WhatsApp" in `login.html` and in all three `i18n.js` languages (EN/ZH/MS) was reworded to say SMS/text message instead — confirmed no `whatsapp` string remains in either file (case-insensitive grep).

**Also fixed while auditing:** `login.html`'s hero "Explore Destinations" / "Our Story" buttons were hardcoded to `https://elaborate-clafoutis-52f5fa.netlify.app/#destinations` / `#about` — an entirely unrelated Netlify site, not this project's. No idea how that got in there; not something introduced this session, just found and fixed to relative links (`index.html#destinations` / `index.html#about`) while going through every hardcoded URL in the repo for the domain change below.

**Still blocked, now on a different step:** waiting on Twilio phone number verification (buying/verifying an SMS-capable number in the Twilio console) before a Messaging Service can be created and the SID entered into Supabase. **User explicitly asked to leave this for later** — do not chase it further unprompted next session, wait to be asked.

### Update (2026-08-12) — RESOLVED: switched to Twilio Verify, working end-to-end

User asked to resume the Twilio SMS work. Picking up from "have a number, no Messaging Service yet" turned up a real blocker: **Malaysia local numbers on Twilio don't support SMS via self-serve purchase at all** — the number search (Phone Numbers → Buy a number, MY, Local, SMS capability checked) only ever returned Voice-capable results, no SMS option, no capability filter to change that. This is a Twilio/Malaysia regulatory limitation on self-serve local numbers, not a UI issue — confirmed by trying multiple searches with no SMS results ever appearing.

**Fix: switched to Twilio Verify instead of raw Twilio SMS.** Twilio Verify is a separate dedicated OTP product with its own shared/managed sender pool — it doesn't require buying a dedicated number at all, which sidesteps the Malaysia local-number limitation entirely. Supabase has native first-class support for this as a distinct SMS provider option (`Twilio Verify`, separate from plain `Twilio`) in Auth → Providers → Phone, so **no code changes were needed in `login.html`** — the client-side `signInWithOtp`/`verifyOtp` calls work identically regardless of which Twilio product is behind them; Supabase abstracts the difference server-side.

**What was set up:**
1. Twilio Console → Verify → Services → created a new Verify Service, friendly name "The Travel Chapter", SMS channel enabled (WhatsApp/Email/Voice left off), friendly-name-in-template authorized, Fraud Guard enabled (recommended default). Service SID: `VA3900663f226d4222a63a59731f82985c`.
2. Supabase Dashboard → project `nkrpkfqibsudqsonljve` → Authentication → Sign In / Providers → Phone: **Enable Phone provider** turned on, **SMS provider** switched from `Twilio` to `Twilio Verify`, `Twilio Account SID` and `Twilio Verify Service SID` filled in by Claude; **Twilio Auth Token** entered directly by the user (never seen by Claude, per the credential-handling boundary established earlier in this workstream). Saved and confirmed persisted (values were still there on reopening the panel).
3. **Verified end-to-end with a real Malaysian number** (user's own phone, entered and read back the OTP themselves — Claude drove the browser but cannot receive SMS) — register flow (phone → SMS OTP → verify → name/password) completed successfully against production Supabase + live Twilio Verify.

**Gotcha hit while setting up the Verify Service (Twilio console UI, not a code issue):** the "Create new" Verify Service modal in Twilio's console (both the `console.twilio.com` iframe version and the `1console.twilio.com` native version) would not reliably submit via browser automation — the Continue button click appeared to register but the dialog just closed without creating anything, twice in a row, and screenshots weren't reliably reflecting true modal scroll state. Root cause never fully diagnosed (suspected iframe/rendering quirk specific to that console's modal, possibly the "Enable Fraud Guard" Yes/No radio needing an explicit selection before the form would validate). Resolved by having the user complete just that one step manually in their own browser session instead of continuing to fight the automation.

**Also changed this session (`login.html`, `i18n.js`):** the three phone-number inputs (`login-phone`, `reg-phone`, `forgot-phone`) previously showed placeholder text `+65 9123 4567` (wrong country — Singapore, not Malaysia — never noticed/fixed in earlier workstreams) and started empty. Per user request after the successful live test, changed to **pre-fill the actual field value with `+60 ` on load** (not just an example in the placeholder) so users don't have to type the country code themselves; placeholder text changed to `12 345 6789` (a bare local-number example, since `+60` is now already in the value) across the HTML and all three `i18n.js` locales (EN/ZH/MS, same string). `startForgotPassword()`'s fallback (previously resetting `forgot-phone` to `''` when the login field wasn't already a valid phone) now falls back to `'+60 '` instead, so the prefill survives navigating into the forgot-password form. Verified visually in-browser (hard-reload needed — a stale service-worker/cache from earlier local testing was still serving the old placeholder text, same class of issue noted earlier in this workstream).

**Still uncommitted at time of writing** — `login.html`, `i18n.js` (this workstream's SMS-channel switch plus today's Verify-compatible flow and `+60` prefill) and this handoff doc update. Per [[feedback_netlify_deploy_gate]], will ask before pushing once committed.

---

## Workstream J — Custom domain `thetravelchapter.com.my` linked (added 2026-08-11)

User linked the customer-facing Netlify site (`thetravelchapter`, siteId `56615704-86bc-4072-9a46-a1733c80eb8e`) to the real custom domain **`thetravelchapter.com.my`** (domain/DNS setup done on Netlify's side, outside Claude Code). The admin site (`quietmeridian-4471`) is **not** affected — it's staying on its Netlify subdomain, consistent with Workstream D's goal of keeping the admin panel on an unguessable, unrelated URL.

**Audited every hardcoded absolute URL in the repo** (`grep -rn "netlify.app"`) and updated the ones pointing at the customer site's old Netlify subdomain to the new domain — **code changes only, none of this is deployed yet**:
- `supabase/functions/admin-users/index.ts` — `ALLOWED_ORIGINS` now includes `https://thetravelchapter.com.my` and `https://www.thetravelchapter.com.my` (added, didn't remove the old `thetravelchapter.netlify.app` / `quietmeridian-4471.netlify.app` entries — harmless to keep both during the transition, and the admin site's own origin still needs to stay listed regardless). **www vs. apex wasn't confirmed with the user — both were added defensively; if only one is actually live, the unused one is harmless dead weight, not a bug.**
- `admin/admin-login.html` ("Go to Member Portal"), `admin/admin-cms.html` (both "Preview Page" links), `admin/admin.html` ("← Back to Dashboard") — all four absolute cross-domain links updated from `https://thetravelchapter.netlify.app/...` to `https://thetravelchapter.com.my/...`.

**Edge function redeployed — DONE (2026-08-12).** `supabase functions deploy admin-users` ran successfully; `ALLOWED_ORIGINS` on the live function now includes `thetravelchapter.com.my` / `www.thetravelchapter.com.my` alongside the old `thetravelchapter.netlify.app` / `quietmeridian-4471.netlify.app` entries. **Note on CLI auth on this machine (macOS, different from the Windows machine referenced elsewhere in this doc):** the interactive `supabase login` browser flow doesn't work from inside a sandboxed Claude Code shell — it fails even when the user runs it themselves via the `! <command>` passthrough, since that still executes in the same non-TTY environment (`LegacyLoginMissingTokenError: Cannot use automatic login flow inside non-TTY environments`). Resolved via `supabase login --token <personal-access-token>`, using a token generated at https://supabase.com/dashboard/account/tokens. CLI is now logged in on this machine for future sessions (persists locally, same as the Netlify CLI login note below) — if a future deploy fails with `LegacyPlatformAuthRequiredError` again, generate a fresh token rather than trying the interactive flow.

**Practical consequence until that deploy happens:** admin-panel privileged actions (create/delete/update user) will get **CORS-blocked** for anyone visiting the admin panel from a session that itself originated from `thetravelchapter.com.my` context — actually, to be precise, the edge function only cares about the *admin site's* origin (`quietmeridian-4471.netlify.app`, unchanged), so admin actions themselves aren't broken by this — but nothing tests `thetravelchapter.com.my` as a calling origin until the redeploy ships, so don't assume the new domain is fully wired end-to-end yet.

**Also found and fixed while auditing (unrelated pre-existing bug, not caused by the domain change):** `login.html`'s hero "Explore Destinations" / "Our Story" buttons were hardcoded to `https://elaborate-clafoutis-52f5fa.netlify.app` — a stray, unrelated Netlify site. Fixed to relative anchors. See the Workstream I update above for detail.

**Committed locally (2026-08-11):**
1. `08628a7` — WhatsApp → SMS switch, fixed stray wrong-domain hero links (`login.html`, `i18n.js`)
2. `27c8268` — Admin cross-links + edge function CORS → `thetravelchapter.com.my` (`admin/admin-login.html`, `admin/admin-cms.html`, `admin/admin.html`, `supabase/functions/admin-users/index.ts`)
3. `5c39727` — This handoff doc update

**Push-protection block on the Twilio SID — RESOLVED (2026-08-12):** `git push origin main` was originally rejected by GitHub push protection, which flagged the raw Twilio Account SID written in the Twilio-setup section above (as a "Twilio Account String Identifier" secret) inside the commit documenting it. Twilio's own docs treat the Account SID as a public, non-secret identifier (the Auth Token is the real secret and was never entered anywhere) — this was very likely a false positive, but GitHub blocked it regardless. Resolved by amending that commit (and this one, which also quoted it) to redact the SID from both places in this doc, since these commits hadn't been pushed yet so rewriting them was safe. **Commit hashes above are the post-redaction versions** — the original hashes (`c90a495`, `60d64c8`) referenced in earlier session notes no longer exist on `main`.

**Still pending, independent of the (now-resolved) push block:**
- ~~`supabase login` then `supabase functions deploy admin-users`~~ — **DONE 2026-08-12**, see above.
- `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` — needed before the admin site's updated cross-links (also from `27c8268`) go live; git push doesn't touch this separately-deployed site. **Blocked 2026-08-12: Netlify build/deploy credit on the account has run out this billing cycle.** Deferred until credit renews — don't retry unprompted, wait for the user to say it's ready.
- Confirm whether `www.thetravelchapter.com.my` is actually a live/used variant or apex-only — `ALLOWED_ORIGINS` defensively includes both; trim once confirmed.

Per [[feedback_netlify_deploy_gate]]: don't push, don't run the edge-function deploy, and don't run the Netlify admin deploy without asking first, even though the commits themselves are done.

---

## Workstream K — Registration email field + admin phone/email visibility (added 2026-08-12)

User asked for two things: (1) after phone-first registration, collect the member's email too; (2) staff/admin should be able to see a member's phone number in the admin panel.

**DB investigation first — this repo has no `supabase/migrations/` directory at all**, so schema/RPC/view/trigger definitions live only in the live Supabase DB, not in git. Queried the live DB directly (SQL Editor) rather than guessing from application code:
- `public.profiles` had no `email` column (15 columns, confirmed via `information_schema.columns`).
- **Found a real pre-existing bug while investigating**: the `admin_members` view (backing `get_admin_members()`, which `admin/admin.html`'s members list/edit-modal reads from) never selected `phone`, `date_of_birth`, `nationality`, or `passport_no` at all — even though the admin edit-member modal's JS (`admin/admin.html`, `openMemberModal()`) has always expected `m.phone`, `m.date_of_birth`, etc. and rendered them into form fields. Those fields have silently been blank in the admin modal since whenever that modal UI was built; not something introduced this session. Confirmed via `pg_get_viewdef('public.admin_members', true)` before touching anything.

**Schema fix applied (via Supabase SQL Editor, confirmed with the user before running against production):**
1. `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;` — a plain `profiles` column, **not** `auth.users.email`. Deliberate: these are phone-OTP accounts with no email on `auth.users`; routing through `sb.auth.updateUser({ email })` would trigger Supabase's default email-confirmation flow (double opt-in, needs a working email provider — a dependency this project doesn't have and didn't want to take on, given the SMS-provider saga this session already involved). Row-level RLS on `profiles` (`update own profile`, `USING (auth.uid() = id)`) has no column-level restriction, so no new policy was needed for a member to write their own `email`.
2. `admin_members` view rebuilt to add `phone`, `date_of_birth`, `nationality`, `passport_no` (fixing the pre-existing gap) **and** a new `contact_email` column (`p.email`, the customer-submitted address) — appended at the end of the column list, since `CREATE OR REPLACE VIEW` requires all pre-existing columns to keep their exact name/type/position; new columns can only be appended. Hit this the hard way: first attempt inserted the new columns in the middle and got `cannot change name of view column "total_bookings" to "phone"`; a separate attempt tried `COALESCE(p.email, u.email) AS email` in the existing `email` slot and got `cannot change data type of view column "email" from character varying(255) to text` (had to cast).
3. **Deliberately did NOT fold the new `contact_email` into the existing `email` view column.** The existing `email` column is `auth.users.email` — used by `admin/admin.html`'s `mm-email` field, which is a *login* email: typing into it and clicking Save calls the `admin-users` edge function to actually set the member's real auth email (`email_confirm: true`). If the new customer-submitted address had been folded into that same `email` field via `COALESCE`, it would have **pre-filled `mm-email` with the customer's contact address**, and an admin clicking "Save All Changes" for any unrelated reason (e.g. adjusting tier points) would have silently turned that contact email into a real login credential without meaning to. Caught this before running the SQL, not after. Kept `email` = raw `auth.users.email` (unchanged from before, so `mm-email` behavior is untouched), and exposed the customer's address separately as `contact_email`.
4. Re-applied `REVOKE ALL ON public.admin_members FROM PUBLIC, anon, authenticated` after both `CREATE OR REPLACE VIEW` calls (matches the project's established convention from `lock_down_admin_views`/`lock_down_referral_and_draw_views`) — `CREATE OR REPLACE` should preserve existing grants, but re-running the revoke is cheap and removes any doubt.

**Code changes (`login.html`, `i18n.js`, `admin/admin.html`):**
- `login.html`'s step-3 register form (`form-register-finish`) gained an Email field between Last Name and Password, required, validated with a simple regex client-side. `handleRegisterFinish()` now writes `email` into the same `profiles.update(...)` call it already used for `first_name`/`last_name` — no new network round-trip.
- New i18n keys (`login.email_label`, `login.email_placeholder`, `login.err_invalid_email`) added to all three locales (EN/ZH/MS) in `i18n.js`.
- `admin/admin.html`'s members list table: added a "Phone" column (`m.phone`) and changed the existing "Email" cell to show `m.contact_email || m.email` (prefers the customer's submitted address, falls back to the auth email for admin/staff rows — which also incidentally fixes the list previously rendering the literal string `"null"` for members with no auth email, a pre-existing display bug). Member search (`filterMembers()`) now also matches against `contact_email` and `phone`. Table `colspan`s (empty-state and loading rows) bumped from 8 to 9 for the new column.
- Did **not** add an editable "contact email" field to the admin edit-member modal — out of scope for what was asked (collect email at registration + admin sees phone); if admins need to correct a customer-submitted email later, that's a natural small follow-up, not done here.

**Verified:** DB changes confirmed live via `select * from public.admin_members limit 3` (real test row showed `phone: 60173499739`, `email`/`contact_email` correctly split). Frontend changes verified visually via local `python -m http.server` + Claude-in-Chrome (`showForm('register-finish')` invoked directly in console to reach the new field without needing a real OTP round-trip — the field renders correctly with the site's icon styling). **Did not** verify the admin panel's rendered table live — no admin credentials available in this session and credential entry isn't something Claude handles; verified correctness by reading the final file diff and confirming the DB-side data shape instead. Worth a real look in the admin panel next session to confirm the Phone/Email columns render as expected.

**Committed locally, not yet pushed** — same push-protection-resolved-but-unpushed state as the rest of this session; ask before pushing (see [[feedback_netlify_deploy_gate]]).

---

## Workstream L — Merged Destinations + Trips into one clickable grid with a details modal (added 2026-08-12)

User asked to combine the "Handpicked Destinations" grid with Featured Trips: e.g. the Kyoto card should show its price and title directly on the photo, and clicking it should open a small popup with details — rather than the two separate, unlinked grids from Workstream H (destinations = CMS-managed name/region/photo with no trip data; trips = DB-managed real trip data below it).

**Asked clarifying questions before implementing** (explicitly requested by the user this turn). Resolved: (1) replace the destinations grid entirely rather than try to link two separate data models — trips become the only grid, styled with the big-photo "destination card" look; (2) the modal shows photo/title/price/description only (no duration/pax/dates — those stay dropped from this view entirely); (3) the "Book Now" button was already a dead placeholder (`href="index.html"`) since it was first built — wired it to `login.html` (or `dashboard.html` if a session already exists), still short of real checkout logic.

**What changed, all in `index.html`:**
- Deleted the old static `<div class="destinations-grid" id="dest-grid">` (5 hardcoded destination cards) entirely, along with its CSS-independent `<div class="trips-grid" id="trips">` (6 hardcoded trip cards) — merged into one `<div class="destinations-grid" id="trips">` (kept `id="trips"` so the nav/footer/hero `#trips` anchors still work; kept `id="destinations"` on the outer `<section>` for the `#destinations` anchor). Cards reuse the existing `.dest-card`/`.dest-card-wide`/`.dest-card-bg`/`.dest-always`/`.dest-name` classes from the old destinations styling (big photo, hover lift, bottom gradient overlay), with a new `.dest-price` class added for the gold price line.
- `renderDbTrips()` (called by `loadTrips()`, which reads the real `trips` table) rewritten to emit this new card shape instead of the old white-card `.trip-card` layout — title + price only on the card face, `onclick="openTripModal(i)"` on every card. Wide-card treatment (`dest-card-wide`) now applied by index (`i % 6 === 0 || i % 6 === 4`) rather than being CMS/DB-authored, to keep the masonry rhythm without a new schema field.
- All `.trip-card`/`.trip-thumb`/`.trip-tier-badge`/`.tier-explorer`/`.tier-premier`/`.tier-elite`/`.trip-body`/`.trip-name`/`.trip-desc`/`.trip-meta`/`.trip-tag`/`.trip-footer`/`.trip-price`/`.btn-trip` CSS deleted — fully superseded, not used anywhere else in the file (checked). `departureWindow()` JS helper also deleted (its only call site was the removed old trip-card template); `cap()` was already dead before this change and was left alone, matching this project's established convention of not blindly pruning pre-existing dead code outside the area actually being touched.
- New trip-details modal (`#trip-modal-overlay` → `.trip-modal` → image + title + price + description + CTA), built from scratch — index.html had no modal pattern before this. Closes via the ✕ button, clicking the overlay backdrop, or Escape. Body scroll is locked while open (`document.body.style.overflow`).
- New `FALLBACK_TRIPS` JS array mirrors the (still hand-authored, for genuine no-JS/fetch-failure resilience) static HTML fallback cards' data exactly — `openTripModal(i)` reads `(lastDbTrips || FALLBACK_TRIPS)[i]`, so clicking a card works correctly even in the brief window before `loadTrips()` resolves, or if the Supabase fetch ever fails. **Keep these two in sync if editing the fallback list later** — there's no single source of truth enforcing it, just a code comment.
- `memberLoggedIn` flag set once via `sb.auth.getSession()` at page load; `openTripModal()` uses it to point the modal's Book Now button at `dashboard.html` vs `login.html`.
- `applyDestinations()` (the CMS-apply function for the old `#dest-grid`) was **not** deleted — it still applies the section's eyebrow/heading/subtext (still live, still CMS-editable — the header text didn't change), and its dead inner block targeting `#dest-grid` already safely no-ops (`if (grid)` guard, element no longer exists). Matches the exact precedent already set in Workstream H for `applyFeaturedTrips()`/hero "Featured Card" fields — dead sub-behavior deliberately left in place rather than surgically excised.

**Verified live** via local `python -m http.server` + Claude-in-Chrome, against production Supabase's real `trips` table data (2 active rows at test time: "Marrakech & Beyond" RM 3,900, "Kyoto in Autumn" RM 1,000) — confirmed the merged grid renders correctly, clicking a card opens the modal with correct photo/title/price/description, the Book Now link correctly pointed to `login.html` (no session in the test browser), and the close button/backdrop-click both dismiss the modal. Did not test the `dashboard.html` CTA branch (would need a logged-in test session) or the genuine static-HTML fallback path (would need to simulate a Supabase fetch failure) — both are straightforward code paths, just not independently exercised this session.

**Committed locally, not yet pushed** — same as the rest of this session; ask before pushing (see [[feedback_netlify_deploy_gate]]).

**Follow-up, same session:** user asked for real photos instead of emoji placeholders on the two live trip cards. Both `trips` rows had `cover_image = NULL`. Ran a direct `UPDATE` against production Supabase (via SQL Editor, not a migration file — this repo has no `supabase/migrations/`) setting `cover_image` to Wikimedia Commons hotlinks reusing the exact same city photos already vetted in Workstream E: `Kiyomizu-dera,_Kyoto,_November_2016_-02.jpg` for "Kyoto in Autumn" and `Koutoubia_Mosque_2.jpg` for "Marrakech & Beyond" (both via `commons.wikimedia.org/wiki/Special:FilePath/<file>?width=1200`, confirmed resolving 200 via `curl -L` before writing). This is a **content change on production data, not a code change** — no git diff, nothing to commit for this part. Same hotlinking tradeoff already accepted in Workstream E applies here too (no control over Wikimedia renaming/deleting the file, no ongoing link-rot monitoring). Verified live in the browser — both cards render the real photo, and the modal shows it too.

---

## Workstream M — Local testing kept showing stale content; found and fixed two stacked causes (added 2026-08-12)

Across this whole session, local browser testing (`python -m http.server` + Claude-in-Chrome) repeatedly showed **old** content after edits — old destination grid instead of the new merged one, missing i18n keys, missing form fields — even right after confirming a file was saved correctly on disk. Every time, a hard reload (Cmd+Shift+R) "fixed" it, which was treated as a one-off browser-cache annoyance and worked around rather than root-caused, until the user asked to check other pages for the same issue and it got investigated properly. **Two independent causes were stacked:**

1. **The wrong process was being "restarted" all session.** Every `pkill -f "python3 -m http.server 8000"` issued this session (there were several, each followed by a fresh `nohup python3 -m http.server 8000 &`) **silently failed** — `pgrep`/`pkill -f` pattern-matches against the full command line, but the actual running process was invoked via a fully-resolved interpreter path (`/Library/Developer/CommandLineTools/.../Python -m http.server 8000`, not literally starting with `python3`), so the pattern never matched. The result: the *original* server process, started at the very beginning of the session, kept running underneath every subsequent "restart" attempt the whole time, still serving with **zero cache-control headers** — plain `python -m http.server` sends no `Cache-Control`/`Expires` at all, leaving the browser to apply its own heuristic caching, which is exactly what produced the "sometimes stale, sometimes not, hard-reload fixes it" pattern. Confirmed via `ps aux | grep http.server` (found the real PID) and by checking `/tmp/tc-local-server.log` for a bind error from a "successful" restart that had actually failed with `OSError: [Errno 48] Address already in use`, unnoticed because the backgrounding (`&`) swallowed the failure.
2. **Both PWA service workers were live and actively caching, independent of any HTTP-level fix.** `sw-customer.js` (scope `/`) and `sw-admin.js` (scope `/admin/`) — see Workstream C — were both registered from earlier testing today, with populated Cache Storage (`tc-customer-v1`, `tc-admin-v1`). Their fetch handler is network-first **only** for full-page navigations; every other same-origin GET (`i18n.js`, manifests, icons, and the app-shell pages pre-cached on `install` via `cache.addAll(APP_SHELL)`) is served **cache-first** — the cached copy is returned immediately without even checking the network, which bypasses HTTP `Cache-Control` entirely since service-worker fetch interception happens before the browser's HTTP cache layer is consulted at all. `i18n.js` in particular is loaded by `index.html`/`login.html`/`dashboard.html` and is exactly this kind of non-navigation same-origin request. **This is not a new discovery** — Workstream I already hit and documented this same bug class once before ("found and cleared a leftover service worker... silently serving a stale cached i18n.js"); it just wasn't connected to this session's repeated staleness until now.

**Fixed for the rest of this session:**
- Killed the real server PID (found via `ps aux`, not `pkill -f`) and replaced the plain server with a small wrapper (`nocache_server.py`, in the session scratchpad, not part of the repo) that sends `Cache-Control: no-store, no-cache, must-revalidate` on every response.
- Unregistered both service workers and deleted both cache stores via `navigator.serviceWorker.getRegistrations()` → `.unregister()` and `caches.keys()` → `caches.delete()`, run once in the browser console against `localhost:8000`. Both workers re-registered themselves fresh on the next page load (expected — the pages' own scripts call `.register()` unconditionally), repopulating their caches from the *current* on-disk files.
- Re-verified all 6 pages serve current content post-fix: `index.html` (merged trips grid), `login.html` (`+60` prefill + new Email field), `admin/admin-login.html`, `admin/admin.html` (Phone column + `contact_email`, confirmed both via `curl` and via an in-browser `fetch()` that round-tripped through the live service worker). `dashboard.html` and `admin/admin.html`/`admin-cms.html`'s authenticated views weren't directly inspectable (no test credentials in this session, and credential entry isn't something Claude handles) — their auth-gate redirect behavior was confirmed correct instead (unauthenticated visits bounce to `index.html`/`admin-login.html` as designed).

**Residual gotcha, still true even after all of the above:** a plain `navigate`-to-URL in the browser automation tooling did **not** reliably bypass cache on its own in this environment, even with `Cache-Control: no-store` now being sent — a real hard reload (Cmd+Shift+R) was still needed after every navigation to guarantee fresh content during testing. Root cause not fully pinned down (suspected browser back-forward-cache or an automation-specific navigation path that doesn't force revalidation the way a user-typed URL + Enter does) — just budget for a hard reload after every navigation when testing locally, don't trust a plain reload/navigate alone.

**Nothing here is a repo file change** — `nocache_server.py` lives in the session's temp scratchpad, not the project; the SW unregister/cache-clear was a one-time browser-state fix for this local testing session, not a code change. **If this bites a future session again:** the fix is exactly the two steps above — find the real server PID via `ps aux` (don't trust `pkill -f "python3 -m http.server"`), and clear service workers/caches via the browser console before assuming a code change hasn't taken effect.

---

## Workstream N — Full trilingual (EN/ZH/MS) audit; fixed a missing key and made the homepage Membership tiers translatable (added 2026-08-12)

User asked for a full check of the site's trilingual support after noticing the homepage Membership section's tier titles translated to Bahasa Malaysia but the perk details stayed in English.

**Full audit method:** parsed `i18n.js`'s three locale blocks (`en`/`zh`/`ms`) and diffed their key sets against each other, then cross-referenced every `data-i18n`/`data-i18n-placeholder`/`data-i18n-aria-label` attribute and every literal `TC_I18N.t('...')` call across all three i18n-enabled pages (`index.html`, `login.html`, `dashboard.html` — confirmed via `grep -rl 'src="i18n.js"'` that these are the only three; the admin panel doesn't load i18n at all and is intentionally English-only, not in scope). Also checked the two *dynamic*-key families (`TC_I18N.t('tier.'+x)`, `TC_I18N.t('status.'+x)`) against every value those variables can actually take at runtime, since a dynamically-built key can't be caught by a static grep of literal key strings.

**Result: the static dictionary itself was in perfect shape** — all 351 keys (353 after the fixes below) existed identically across all three locales, and every literal key reference resolved to something defined. **One real bug found in the dynamic-key check:** `status.redeemed` and `status.rewarded` (used by `dashboard.html`'s Referrals page for referral status pills — see Workstream F, referral status can be `pending`/`redeemed`/`rewarded`/`cancelled`) **didn't exist in any language at all**, including English. Any user whose referral reached "redeemed" or "rewarded" status would see the literal broken text `"status.redeemed"`/`"status.rewarded"` on their dashboard, regardless of selected language — this wasn't a translation gap, it was a straight-up missing feature. Added proper EN/ZH/MS translations for both and verified live (`a3af67a`).

**Root cause of the reported bug:** the homepage's Membership tier cards (`renderTiersGrid()` in `index.html`) rendered `name`/`points`/`perks` straight from CMS content (`cms_content.membership.tiers`) with **zero i18n applied** — always showing whatever the admin typed into the CMS (English), regardless of selected language. The section header above it (eyebrow/heading/subtext) translated correctly because that *is* real i18n text — only the tier cards themselves were raw CMS passthrough. "Explorer"/"Premier"/"Elite" happen to read fine as loanwords in Bahasa too, which is exactly why it looked like "the title translated but the details didn't" rather than "nothing here translates." This matches the same known limitation already documented for destination names and trip descriptions elsewhere in the site (Workstream G) — CMS/DB freeform content is single-language by design — it just hadn't been flagged for the tiers grid specifically until now.

**User's decision: make the tiers grid trilingual like the rest of the site, rather than leave it as a documented limitation.** `dashboard.html` already had this *exact* content (tier names via `tier.explorer/premier/elite`, points via `dash.tier_*_pts`, perks via `dash.tier_*_perk1-4`) fully translated as static i18n text for its own Tier Comparison card — so instead of duplicating new translation work, `index.html`'s `renderTiersGrid()` was rewritten to consume those same existing keys instead of `d.tiers`:
- New `const TIERS` array (`index.html`) hardcodes icon/featured-flag/perk-count per tier (🌿/✦/👑, Premier featured — matching the live CMS state at the time of this change) and builds each card from `TC_I18N.t('tier.'+key)`, `TC_I18N.t(\`dash.tier_${key}_pts\`)`, and `TC_I18N.t(\`dash.tier_${key}_perk${n}\`)`.
- The live CMS content had **2 extra perks** not present in dashboard.html's static list ("Exclusive member events" for Premier, "Annual gift & surprises" for Elite) — rather than silently drop this marketing copy, added `dash.tier_premier_perk5`/`dash.tier_elite_perk5` keys (translated EN/ZH/MS) and added the matching `<li>` to `dashboard.html`'s own tier cards too, so both pages now show identical, fully-translated content instead of drifting apart.
- `applyMembership(d)` still sets the CMS-driven eyebrow/heading/subtext (unchanged) but no longer passes `d` into `renderTiersGrid()`; the now-unused `lastCmsMembership` variable and the old CMS-tiers rendering branch were removed rather than left half-dead.
- Verified live in-browser (BM): all three tier names, points, and full 4-or-5-item perk lists render correctly translated; Premier still shows the "Most Popular" badge. Spot-checked ZH via DOM extraction too (探索者/尊享/至尊 = Explorer/Premier/Elite, all perks correctly translated).

**Consequence — flagging clearly, not fixing this session:** `admin/admin-cms.html`'s "Membership Tiers" form (icon/name/points/CTA/featured-toggle/perks-textarea per tier — `renderMembershipForm()`) is now **fully dead** on the live homepage. The "Section Header" fields in the same tab still work (eyebrow/heading/subtext are still CMS-driven). This is the same category of gap as the Hero "Featured Card" fields going dead in Workstream H — an admin editing tier perks there would see no error and assume it saved, but nothing on the live site would change. Options if this needs fixing later: hide/relabel the now-dead tier-editing fields, or wire the homepage back to read live CMS tier data (reversing this change and losing the new trilingual coverage) — neither was done this session, wasn't asked.

**Unrelated pre-existing quirk noticed while verifying, not caused by this change and not fixed:** tier cards regenerated via `TC_I18N.onChange()` (i.e., any time the language is switched *after* initial page load) get a fresh `reveal` class but are never re-registered with the scroll `IntersectionObserver`, so they can sit at `opacity:0` until some other scroll event happens to re-trigger observation. Confirmed via computed-style inspection that this affects text-content correctness not at all (translations were 100% correct in the DOM even while invisible) — purely a cosmetic scroll-reveal-animation gap, and the exact same characteristic already exists on the destinations/trips grid's language-switch re-render (same `TC_I18N.onChange` → regenerate-innerHTML pattern, same missing re-observe call). Not scoped to fix this session.

**Committed:** `i18n.js` (missing keys + new perk5 keys, all 3 locales), `index.html` (`renderTiersGrid()` rewrite), `dashboard.html` (perk5 `<li>` additions) — not yet pushed, same as the rest of this session (see [[feedback_netlify_deploy_gate]] and the Netlify credit-exhaustion note above).

---

## Workstream O — Full site audit: console errors, admin-CMS field parity, member↔admin data sync, security advisor (added 2026-08-13)

User asked for a full check of the whole site including the admin panel, specifically errors and sync between the member and admin sides. Research-only session — no admin/member login credentials available, so everything was verified either via the 3 publicly-reachable pages (index/login/admin-login) in-browser, or via direct SQL/dashboard access (which this session already had a working connection to). Findings below, roughly in order of how actionable they are.

### Console errors: clean
Hard-reloaded and checked `index.html`, `login.html`, `admin/admin-login.html` — zero errors from the app's own code on any of them. The only console entries present were `TypeError: Cannot read properties of undefined (reading 'M_ID')` from an unrelated Chrome extension (`chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/`), not this app — confirmed by identical timestamps across unrelated page loads. `dashboard.html` and the authenticated admin pages weren't checked this way (no session to reach them past the auth redirect).

### New finding: 4 more dead admin-cms.html fields, previously undocumented
Following the same pattern already found twice this session (Hero "Featured Card" in Workstream H, Membership tiers in Workstream N), systematically cross-referenced **every** `admin-cms.html` form field against its corresponding `apply*()` function target element in `index.html`. Found 4 more editable-but-invisible fields, all pre-existing (not caused by anything this session touched):
1. **Hero → secondary CTA button** (`hero_cta_secondary_label`/`hero_cta_secondary_href`) — `applyHero()` never even attempts to read `d.cta_secondary_label`/`href`, no `hero-cta-secondary` element exists. Distinct from the already-documented "Featured Card" dead fields in the same tab.
2. **CTA Banner → secondary button** (`cta_secondary_label`/`cta_secondary_href`) — same issue, `applyCta()` looks for `document.getElementById('cta-secondary')` which doesn't exist; only the primary button (`cta-primary`) is real.
3. **Navbar → "Logo / Brand Name" text field** — `applyNavbar()` only checks `d.logo` for truthiness, then hardcodes the text to the literal string `'The Travel Chapter'` regardless of what was actually typed. Editing this field to say anything else has zero visible effect.
4. **Navbar → "Navigation Links" array editor** (add/edit/remove label+href per link) — fully dead. The actual `<nav>` menu (`<ul class="nav-links">`) is 100% static hardcoded HTML with i18n-driven labels (`nav.destinations`, `nav.trips`, etc.), never touched by any JS. Confirmed via direct HTML inspection, not just absence of a target ID.

All other admin-cms.html sections (Destinations header, About, Testimonials, Contact, Footer) were checked field-by-field and are fully live — no other gaps found. **Not fixed this session** — flagging clearly rather than silently patching, since deciding whether to wire these up, hide them, or leave them as future capacity is a product decision, not a bug fix with one obvious right answer.

### New finding: member's registration email has no edit path anywhere
`profiles.email` (added this session, Workstream K) is set once at registration and then genuinely orphaned: `dashboard.html`'s "My Profile" page has no email field at all (only first/last name, phone, DOB, nationality, passport), and `admin/admin.html`'s member-edit modal has no `contact_email` field either — it only appears as a read-only cell in the members list table. If a member typos their email at signup, or it changes, **there is currently no UI path for anyone — member or admin — to correct it**, only a direct SQL `UPDATE`. Worth a small follow-up (either add it to the dashboard profile form, or add it to the admin edit modal, or both) — not done this session, wasn't asked, flagging since it's directly relevant to "member ↔ admin sync."

### Member ↔ admin data sync: verified clean via direct view/RPC comparison
Pulled `pg_get_viewdef()` for all 8 `admin_*` views (`admin_members`, `admin_bookings`, `admin_referrals`, `admin_vouchers`, `admin_lucky_draws`, `admin_lucky_draw_entrants`, `admin_lucky_draw_winners`, `admin_revenue_bookings`) and cross-checked every column against the exact field names `admin/admin.html`'s JS actually reads off each RPC's response. **Only `admin_members` had a real gap, and it was already found and fixed earlier this session** (Workstream K — missing `phone`/`date_of_birth`/`nationality`/`passport_no`). Every other view is fully in sync with what the admin panel consumes — some views expose a few columns the UI doesn't currently render (e.g. `admin_bookings.points_earned`, `.duration_days`, `.trip_price`, `.member_tier`), which is normal and not a bug (unused ≠ broken). Also confirmed `get_admin_revenue()` — the RPC name `admin.html` actually calls — exists and correctly wraps `admin_revenue_bookings`, ruling out a naming-mismatch bug.

Also verified the **admin Trips management UI** (`page-trips` in `admin/admin.html`) — this is complete and correctly built: title/slug/summary/duration/price/min-tier/max-pax/departure-dates/active-toggle, plus a real photo **file upload** (not just a URL field) to a Supabase Storage bucket. Confirmed the `trip-images` bucket exists, is public, and has the correct RLS policies (`admin/staff upload/update/delete`, `public read`). This is the *intended* way to add trip photos going forward — the manual Wikimedia-hotlink `UPDATE` used earlier this session (Workstream L follow-up) was a one-off workaround before this admin UI was found/verified, not the normal workflow.

### Supabase Security Advisor: 0 errors, 32 warnings — one new, rest already known
- **0 errors.**
- **New, not previously documented:** `Public Bucket Allows Listing` on `storage.trip-images` — the bucket's public SELECT policy allows listing all filenames in the bucket, not just fetching a known URL. Low severity for a bucket of public marketing photos (nothing sensitive), but noted since it wasn't flagged before. Not fixed this session.
- **~30 warnings, already-known/accepted pattern:** `Public Can Execute SECURITY DEFINER Function` / `Signed-In Users Can Execute SECURITY DEFINER Function` on `is_admin()`, `is_admin_or_staff()`, `handle_new_user()`, `award_points_on_confirm()`, `build_lucky_draw_pool()`, `draw_lucky_winners()`, `protect_booking_integrity()`, `protect_position_flags()`, and every `get_admin_*()` RPC — matches the exact "expected/benign" pattern already documented in Workstream B (these functions internally call `is_admin_or_staff()` and raise an exception before doing anything if the caller isn't authorized, so "callable" ≠ "usable").
- **1 already-known, still-not-fixed:** Leaked password protection still disabled in Auth settings — same item that's been on the optional-follow-ups list since Workstream B.

### Not checked this session (no credentials / out of scope)
`dashboard.html`'s and `admin/admin.html`'s/`admin-cms.html`'s authenticated-view behavior (rendering with real data, button click-throughs) — would need a real member/admin session, and Claude doesn't handle login credentials. Also didn't re-run the `function_search_path_mutable` check for the 3 originally-flagged functions from Workstream B (`award_points_on_confirm`, `handle_new_user`, `set_updated_at`) — not visible in this pass's warnings list (possibly already fixed, possibly just not surfaced by this particular filter), worth a direct re-check if picking this up.

**No code changes this session** — this was a research/audit pass only. Nothing to commit.

---

## Workstream P — Fixed all 3 genuinely-new findings from Workstream O's audit (added 2026-08-13)

User asked to fix the 3 real (not-previously-known) issues surfaced by the prior audit, in order.

### 1. Four dead `admin-cms.html` fields — all now live
- **Hero secondary CTA**: added `#hero-cta-secondary` `<a>` in `index.html`, `applyHero(d)` now reads `d.cta_secondary_label`/`d.cta_secondary_href` and hides the button when empty.
- **CTA Banner secondary button**: same pattern, new `#cta-secondary` `<a>`, `applyCta(d)` wired up the same way.
- **Navbar brand-name text**: `applyNavbar(d)` no longer hardcodes `'The Travel Chapter'` — now sets `logo.textContent = d.logo` when present.
- **Navbar "Navigation Links" array editor**: this one genuinely can't be wired up — the live `<nav>` menu is static, trilingual, i18n-driven HTML (`nav.destinations` etc.), and CMS-authored link labels would only ever render in one language, silently breaking ZH/BM visitors. Removed the dead editor from `admin-cms.html`'s `renderNavbarForm()` (and its `addNavLink()`/`removeNavLink()` helpers) and replaced it with a small info note explaining why nav links live in code, not CMS. `buildContentFromForm()`'s navbar case updated to match (leaves `links` untouched).
- **Verified locally**: hard-reloaded `index.html`, confirmed via screenshot + DOM inspection that both secondary buttons now render with their real previously-invisible saved CMS content ("BECOME A MEMBER" / "Talk to Us First"), and confirmed via a live `cms_content` query that the navbar logo text (`"The Travel Chapter"`) is genuinely being read from the DB now, not coincidentally matching a hardcoded default.

### 2. Member registration email — now editable in both places
- `dashboard.html`: added an Email field to the "My Profile" personal-information card (between Last Name and Phone Number, matching existing field order). `prefillProfile()` reads `profile.email`, `saveProfile()` writes `email` into the `profiles` update payload.
- `admin/admin.html`: added a **"Contact Email"** field to the member-edit modal's Personal Information grid — deliberately a new `#mm-contact-email` id, kept separate from the existing `#mm-email` field. Relabeled that existing field "Login Email" (was just "Email Address") and added a line to its hint text clarifying it's separate from Contact Email, since `#mm-email` writes the real *auth* login credential via the `admin-users` edge function — folding the two together was the exact accidental-credential-set risk already caught once this session (Workstream K). `openMemberModal()` populates the new field from `m.contact_email` (the `admin_members` view column); `saveMember()` writes it back as `email` in the plain `sb.from('profiles').update()` call, never through `callAdminFn()`.
- `i18n.js`: added `dash.email`/`dash.email_ph` keys to all three locales (EN "Email", ZH "电子邮件", MS "E-mel", matching the term already used for `login.email_label`).
- **Not verified live in the browser** — both pages are behind an auth gate and no test credentials are available this session (same limitation noted in Workstream O). Verified by code review instead: both new fields follow the exact same id/read/write pattern as the adjacent pre-existing fields (first/last name), so the wiring is consistent with proven-working code.

### 3. `trip-images` bucket public listing — fixed
Confirmed via grep that nothing in the codebase calls `.list()` on this bucket (only `.upload()` for admin/staff uploads and `.getPublicUrl()` for the public photo URLs, which is a pure URL-construction helper — it doesn't hit the network and doesn't need the SELECT policy). Since the bucket's public flag already serves objects at their public URL without going through `storage.objects` RLS, the public SELECT policy was serving no purpose the app actually needs, only exposing the ability to list every filename via the Storage API. Confirmed with the user, then ran `drop policy "public read trip images" on storage.objects;` directly via the Supabase SQL Editor. Verified via `pg_policies` before/after (4 rows → 3 rows) that only the public-read policy was removed and the 3 admin/staff upload/update/delete policies are untouched. Bucket currently holds zero uploaded files (existing trip photos are hotlinked from Wikimedia, not stored here), so there was nothing to break either way.

**Changes are committed locally only, not pushed** — per [[feedback_netlify_deploy_gate]] and the standing "run fully on local" instruction, ask before pushing. The database policy change (`DROP POLICY`) already took effect directly on production Supabase (that's a DB change, not a Netlify deploy — separate from the git-push gate).

---

## Workstream Q — Corrected custom domain: `.com.my` was wrong, real domain is `.my` (added 2026-08-13)

User caught that the domain used throughout Workstream J/P (`thetravelchapter.com.my`) was simply wrong — the real registered domain is **`thetravelchapter.my`** (no `.com` in it). Confirmed with the user: fully replace, not keep both; cover both apex (`thetravelchapter.my`) and `www.thetravelchapter.my`, matching how the (incorrect) `.com.my` domain was defensively covered before.

**Every code reference to `thetravelchapter.com.my` swapped to `thetravelchapter.my`** (grepped the whole repo to confirm none left outside this doc's own historical narrative, which was deliberately left as-is — it's a record of what happened at the time, not live config):
- `supabase/functions/admin-users/index.ts` — `ALLOWED_ORIGINS` now lists `https://thetravelchapter.my` / `https://www.thetravelchapter.my` (still alongside the untouched `thetravelchapter.netlify.app` / `quietmeridian-4471.netlify.app` fallback entries).
- `admin/admin-login.html` ("Go to Member Portal"), `admin/admin-cms.html` (both "Preview Page" links), `admin/admin.html` ("← Back to Dashboard") — all four absolute cross-domain links updated.

**Done, same day:**
1. Pushed to `main` (`2f3d48e`) with the user's go-ahead.
2. `supabase functions deploy admin-users` re-run — the live edge function's `ALLOWED_ORIGINS` now actually serves `thetravelchapter.my`/`www` instead of the old wrong `.com.my` values.

**Still not done, blocked on the Netlify credit pause:**
1. `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` — needed for the admin site's corrected cross-links to go live (git push doesn't touch this separately-deployed site).
2. The customer site's own corrected code (also blocked behind the same paused Netlify deploys — pushed to git, but per Workstream O/P's credit-exhaustion note, nothing pushed since `98bfb90` has actually reached production yet).
3. Confirm Netlify's own domain/DNS settings for the customer site actually point at `thetravelchapter.my` now (that side of the domain setup happens on Netlify's dashboard, outside Claude Code — same as originally noted in Workstream J — not verified this session).

---

## Workstream R — Netlify credit reset, both sites redeployed (added 2026-08-26)

User ran `netlify login` (fresh browser OAuth) then said the team's Netlify deploy credit had reset and asked to push/deploy everything outstanding. Two problems surfaced before any deploy happened:

1. **Nothing was actually unpushed at the git level** — `main` was already even with `origin/main` at `b0744c2` (everything through Workstream Q had been pushed already; it just never *built* on Netlify, per the credit-exhaustion note below).
2. **The fresh `netlify login` authenticated the wrong Netlify account.** `netlify status`/`netlify sites:list` looked plausible (a team literally named "The Chapter") but only showed one unrelated site (`orvixhr`) — neither `thetravelchapter` nor `quietmeridian-4471` existed under that login. Confirmed via `netlify api listSitesForAccount` (not just `sites:list`, which can be misleadingly scoped). This looked at first like the sites had been deleted, but the user provided a personal access token for the correct account, and `netlify api listSites --auth <token>` immediately showed both real sites (`thetravelchapter`, siteId `56615704-86bc-4072-9a46-a1733c80eb8e`, domain `thetravelchapter.my` still attached; `quietmeridian-4471`, siteId `c5f73ef7-2043-4f04-8611-702f5a4e773b`) plus `yakinikudong`. So: **the sites were never gone, just a wrong-account CLI login** — see [[project_netlify_account_mismatch]] for the reusable pattern. The token itself was not persisted anywhere (not in this doc, not committed).

**Confirmed the credit exhaustion via `netlify api listSiteDeploys`:** every customer-site deploy attempt from `73086c1` (2026-08-12) through `b0744c2` (2026-08-26, today's login) had `state: error`, `skipped: true`, `"Skipped due to account credit usage exceeded"`. The last deploy that actually went live was `98bfb904` on 2026-08-06 — so the site had been stuck on a 20-day-old build the entire time despite every intervening `git push` succeeding.

**Deployed, using the auth-token workaround (`--auth <token>` / `NETLIFY_AUTH_TOKEN` env var passed to `netlify api` / `netlify deploy`, not the broken CLI session):**
1. Customer site: no new commit to push, so triggered a fresh rebuild of the current `main` HEAD directly via `netlify api createSiteBuild --data '{"site_id":"56615704-86bc-4072-9a46-a1733c80eb8e"}'`. Polled `getSiteDeploy` until `state: ready` with no error/skip — confirmed live, built from `b0744c2`.
2. Admin site: `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` — this finally shipped the `.my`-domain cross-link corrections from Workstream Q (commit `27c8268`) that had been sitting undeployed since 2026-08-13. Deploy reported `Deploy is live!`.

**Both sites are now current with everything in this doc through Workstream Q.** Per [[feedback_netlify_deploy_gate]], both deploy actions were confirmed with the user first (the admin one specifically needed an explicit approve-and-retry after Claude Code's own auto-mode classifier blocked the first attempt at a bare production deploy command).

---

## Workstream S — New standalone "Free Gifts" page, CMS-editable (added 2026-08-27)

> **SHIPPED 2026-08-27** — commit `4029eae` on `main`; customer build `ready` on Netlify; admin site redeployed via `netlify deploy --dir=admin`. The `admin/admin-cms.html` "Free Gifts" tab is live. The `cms_content` row `section='free_gifts'` does not exist yet — it's created on the first Save from that tab, and until then `free-gifts.html` shows its empty state.

User asked for a new page listing all the free gifts, each with a picture, editable from the CMS.

**New file: `free-gifts.html`** (repo root, customer site). Self-contained page (own `<style>`, reusing the site's design tokens / navbar / footer markup verbatim so it reads as native). Loads `supabase-js` + `i18n.js` like the other customer pages.
- Reads its content from a **new `cms_content` section, `section = 'free_gifts'`** — `sb.from('cms_content').select('content').eq('section','free_gifts').maybeSingle()`. If the row doesn't exist yet (it won't until an admin saves the tab once), the page renders a friendly empty state (`#gifts-empty`, i18n key `gifts.empty`) — no error.
- Content shape: `{ eyebrow, heading, subtext, items: [ { name, description, note, emoji, image } ] }`. `note` renders as a small gold pill ("Free with any booking" etc.). `image` is a public URL from the `trip-images` bucket (same bucket/pattern the Hero + Destinations image uploads already use); `emoji` is the fallback tile when no photo is set.
- Page-header eyebrow/heading/subtext fall back to i18n (`gifts.eyebrow` / `gifts.heading` / `gifts.subtext`) and are overridden by the CMS values when present (and `data-i18n` is stripped off those nodes when overridden, so a later language switch doesn't stomp the CMS text — matches the site's established "CMS freeform content is single-language" behaviour, same as destination names / tier perks). Gift `name`/`description`/`note` are CMS freeform = single language by design.
- Grid is `.gift-card` (photo on top 16:11, name + description + note below), 3-up desktop / 2-up tablet / 1-up mobile, with the same `.reveal` scroll-in animation and navbar-shadow-on-scroll as `index.html`. Registers `sw-customer.js` like the other customer pages.

**`index.html`** — added "Free Gifts" (`free-gifts.html`) to the navbar `<ul class="nav-links">` (between Membership and About) and to the footer "Explore" column, both as `data-i18n` links (`nav.free_gifts` / `footer.link_free_gifts`).

**`i18n.js`** — added keys in all three locales (EN/ZH/MS): `nav.free_gifts`, `footer.link_free_gifts`, and the page-chrome keys `gifts.eyebrow` / `gifts.heading` (has an `<em>`) / `gifts.subtext` / `gifts.empty` / `gifts.cta`.

**`admin/admin-cms.html`** — new **"Free Gifts"** section in the content editor (sidebar nav-item between Membership and About Us):
- `renderFreeGiftsForm(d)` — a Page Header card (`sectionHeaderFields('gift', d)` → ids `gift_eyebrow` / `gift_heading` / `gift_heading_italic` / `gift_subtext`) + a repeating **Gifts** list. Each gift: Name, Description (textarea), "How to get it" badge text, Emoji fallback, and a **photo upload** (reuses the existing `imageUploadField()` / `imagePreviewUrl()` / `uploadCmsImage(file,'free-gifts')` plumbing — uploads to the `trip-images` bucket, folder `free-gifts/`).
- Wired into `renderEditor()`'s `switch`, `sectionLabels`, `buildContentFromForm()` (`case 'free_gifts'`), and `saveSection()`'s image-processing block (mirrors the `destinations` items loop: upload pending `_file`s, honour `_removed`, strip the `_` scratch keys before upsert).
- New array helpers `addGift()` / `removeGift(i)` / `moveGift(i,dir)` and image handlers `handleGiftImageSelect(event,i)` / `removeGiftImage(i)` (copies of the destination equivalents).
- `renderEditor()`'s header/preview-strip copy is now section-aware: for `free_gifts` it says "page" instead of "section of your landing page" and the Preview links point at `https://thetravelchapter.my/free-gifts.html`.
- Because the admin site is served from `admin/` and is **not** git-linked, this file's change needs the manual deploy: `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` (see Workstream F). The `free-gifts.html` / `index.html` / `i18n.js` changes ship with the normal customer-site build.

**Tested locally** (`python -m http.server` + Claude-in-Chrome, against production Supabase — no `free_gifts` row exists yet, so the empty state was what rendered): page renders on-brand in EN and ZH, navbar/footer "Free Gifts" links present and translated on `index.html` too, language switch works, no app console errors (only the known unrelated `M_ID` Chrome-extension exception from Workstream O). **Not tested:** the actual admin CMS form (behind the admin auth gate, no test credentials this session) and a populated gift grid (no row to populate it) — both verified by code review against the identical Destinations pattern instead.

**Not committed / not pushed / not deployed** — per [[feedback_netlify_deploy_gate]], left for the user to review and give the go-ahead. After pushing the customer files, someone should open the Free Gifts tab in the admin CMS, add a gift or two with photos, and Save — that first save creates the `free_gifts` row and the live page fills in.

---

## Workstream T — Member "Rewards Store": product catalogue + redeemable-points balance + manual request queue (added 2026-08-27)

> **SHIPPED 2026-08-27** — migration applied + verified; commit `4029eae` pushed; customer build `ready`; admin site redeployed. No products or `reward_points` grants exist yet — add them in admin → Products / the member modal. See per-section notes below (they still say "not applied" in places — that's superseded by this banner).

User asked for a "product section" in the member portal to list all products with a **points-to-redeem cost and/or a MYR buy-in price**. Answered 3 scoping questions first: (1) products managed in the **admin panel via a new DB table** (like Trips), not the CMS; (2) a member "Redeem/Request" action **logs a pending request for staff to fulfil manually** — no automatic points math; (3) redemptions spend a **new, separate `reward_points` balance**, not `tier_points` (so redeeming never affects membership tier standing).

**Mid-build, the user added:** "remove the membership tier feature later — change that to redeemable points balance, no tier anymore." Treated as a **separate future workstream** (see Task checklist). This workstream deliberately builds `reward_points` as a standalone balance that already works with or without the tier system, so it's a stepping stone, not a conflict.

### DB migration — APPLIED 2026-08-27
Applied to production via `supabase db query --linked -f …` and verified (`products` + `product_requests` tables, `profiles.reward_points`, all 8 RLS policies, `admin_members` view picked up `reward_points`). File: `supabase/migrations/20260827123000_products_rewards_requests.sql` (this created the previously-absent `supabase/migrations/` dir). Written to be re-runnable. **Nothing in it has been run against production** — hand it to the user to apply via the Supabase SQL Editor or `supabase db query --linked -f <file>` (CLI is authed + project linked; `supabase db push` won't work — no Docker on this machine, and there's no prior migration history table). Contents:
- `profiles.reward_points integer not null default 0` — the spendable balance.
- **Extends `protect_position_flags()`** (the existing BEFORE UPDATE trigger on `profiles`) to also block non-admin/staff from changing `reward_points`, exactly as it already blocks `tier`/`tier_points`. **This is required** — the `profiles` "update own profile" policy has no WITH CHECK, so without the trigger a member could PATCH their own `reward_points`. Function body was reproduced verbatim from the live DB dump + the one new column.
- `products` table (`name`, `description`, `image_url`, `points_cost` nullable, `price_myr` nullable, `is_active`, `sort_order`, timestamps) + `set_updated_at` trigger + RLS: public read of active rows (`is_active OR is_admin_or_staff()`), admin/staff insert/update/delete.
- `product_requests` table — one row per member redemption/purchase request. Stores **snapshots** (`member_name`, `member_email`, `product_name`, `points_cost_snapshot`, `price_snapshot`) so the admin queue needs zero joins and records survive a product being deleted (`product_id … on delete set null`). `method` in (`points`,`cash`); `status` in (`pending`,`approved`,`fulfilled`,`rejected`,`cancelled`). RLS: members read/create their own + can flip their own row to `cancelled`; admin/staff manage all. No new views ⇒ no `lock_down_admin_views`-style REVOKE needed.
- **`create or replace view admin_members`** with `p.reward_points` appended (reproduced from live `pg_get_viewdef`). This is the one slightly-fragile statement (a function returns `SETOF admin_members`); it's last in the file, each statement auto-commits, and **the frontend does not depend on it** (admin member modal fetches `reward_points` with a direct `profiles` select), so if it errors the rest is still fully functional.

**Security notes flagged, not blockers:** a member can technically also edit `note`/`quantity`/`*_snapshot`/`method` on their own still-pending request row (the cancel policy only constrains `status`); and the snapshots are client-supplied so a member could understate a cost. Both are harmless because **fulfilment is 100% manual** — staff see the real product and the real `member_id`. If tighter is wanted later, add a BEFORE UPDATE trigger on `product_requests`.

### Frontend — all built, degrades gracefully if the migration isn't applied yet
(`sb.from('products')` / `product_requests` just return `{data:null}` when the tables are absent — same pattern as every other loader — so pages don't crash pre-migration; the store simply shows empty.)

- **`dashboard.html`** — new sidebar item **"Rewards Store"** (`data-page="rewards"`, between Lucky Draw and Membership) + `#page-rewards`: a redeemable-points balance chip, a product grid (reuses `.trip-card`; photo or 🎁, name, description, `N pts` / `RM x` / "Enquire" tag, a "Request" button), and a "My Requests" list with status pills and a Cancel button on pending rows. New `#product-modal` (method selector shown only if the product has both points+price, quantity, note, live total). `loadProducts()` / `loadProductRequests()` added to `init()` and to the `TC_I18N.onChange` re-render. `submitProductRequest()` inserts a `pending` row with snapshots; `cancelProductRequest()` sets it `cancelled`.
- **`admin/admin.html`** — new sidebar item **"Products"** (`data-page="products"`, after Trips) + `#page-products` with two cards: **Catalogue** table (thumb / points / price / status / edit+delete) with a `#product-modal` (name, description, photo upload to `trip-images` bucket, folder `products/` — same helper shape as the trip modal; points cost, price, sort order, active toggle), and **Redemption Requests** table (member / product / method / qty / amount / date / status / action buttons) with a status filter. `setProductRequestStatus()` walks `pending→approved→fulfilled`/`rejected` (and `rejected→pending` to reopen); marking a points request `fulfilled` pops a `confirm()` reminding staff to deduct the points manually in the Members tab — **there is no auto-deduction**. Member-edit modal gains a **"Redeemable Points"** field next to Tier Points (hidden for admin/staff accounts, same as Tier Points); `openMemberModal()` fetches it via a direct `profiles` select, `saveMember()` writes it back in the existing plain `profiles.update()` for regular members only. New helpers: `escapeHtml()` (member-supplied text now renders in admin tables) and `.pill-approved/.pill-fulfilled/.pill-rejected` styles.
- **`i18n.js`** — EN/ZH/MS for `dash.nav_rewards` + ~20 `dash.rewards_*` keys + `status.approved` / `status.fulfilled` / `status.rejected` (the last three also cover any future use of those statuses elsewhere).

### Testing
JS syntax-checked (`node -c` on i18n.js; `new Function()` parse of every `<script>` in dashboard.html / admin.html) — all pass. **No live/browser test:** both pages are behind an auth gate with no test credentials this session, and the Chrome extension disconnected partway through. Verified by code review against the identical Trips / Referrals patterns. The migration has **not** been run.

### To ship
1. Apply `supabase/migrations/20260827123000_products_rewards_requests.sql` to production (SQL Editor or `supabase db query --linked -f …`).
2. Commit + push (customer build covers `dashboard.html` / `i18n.js`; `index.html` unchanged this workstream).
3. `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` for the `admin/admin.html` changes (git push does not touch the admin site — see Workstream F).
4. In the admin panel: add a few products (with photos), and grant some members `reward_points` via the member modal. Then a member sees the store populated and can file requests.

---

## Workstream U — Removed the membership-tier system; `reward_points` is now the only points balance (added 2026-08-27)

> **SHIPPED 2026-08-27** — migration `20260827130000_remove_membership_tiers.sql` applied + verified (`award_points_on_confirm` credits `reward_points`; `protect_position_flags` no longer references tier/tier_points; `handle_new_user` sets no tier; no member has non-zero `tier_points`). Commit `4029eae` pushed; customer build `ready`; admin site redeployed. `profiles.tier` / `profiles.tier_points` / `trips.min_tier` columns + the `admin_members` view's tier columns remain in the DB, unread.

Follows Workstream T. User: *"remove the membership tier feature… change that to redeemable points balance. no tier anymore."* Scoped via 5 questions:
1. **Trips** — gate dropped entirely. Every active trip is bookable by every member. `trips.min_tier` kept in the DB but unused everywhere.
2. **Existing `tier_points`** — carried over 1:1 into `reward_points` (one-time `UPDATE`, then `tier_points` zeroed so the statement is idempotent).
3. **Booking auto-award** — kept. `award_points_on_confirm()` now credits `reward_points` instead of `tier_points` (still 1 pt / RM).
4. **Homepage "Choose Your Chapter" section** — replaced with a static "Member Rewards" section (earn on bookings / redeem in the store / no tiers).
5. **Dashboard "Membership" page** — replaced with a "Points" page (balance, lifetime earned, recent activity).

### DB migration — `supabase/migrations/20260827130000_remove_membership_tiers.sql` — NOT YET APPLIED
Re-runnable. Apply **after** the Workstream T migration (it re-adds `reward_points` with `if not exists` as a guard, so order is forgiving). Contents:
- `UPDATE profiles SET reward_points = reward_points + tier_points, tier_points = 0` (the 1:1 carry-over).
- `award_points_on_confirm()` → writes `reward_points`.
- `protect_position_flags()` simplified — now only guards `is_admin`/`is_staff` (admin-only) and `reward_points` (admin/staff-only); the dead `tier`/`tier_points` guards removed.
- `handle_new_user()` — stops threading `tier` from signup metadata (column keeps its `'explorer'` default so rows stay valid).
- `profiles.tier`, `profiles.tier_points`, `trips.min_tier` **columns are kept, not dropped** — reversible, and nothing that still reads them breaks. `admin_members` view still exposes `tier`/`tier_points` too (CREATE OR REPLACE VIEW can't drop columns and a function returns SETOF it) — the UI just ignores them.

### Frontend (all done, syntax-checked; degrades fine pre-migration since `reward_points` reads just come back 0)
- **`index.html`** — `<section id="membership">` (id kept so `#membership` nav/footer anchors still resolve) rewritten to the static "Member Rewards" section, 3 cards via new `rewards.*` i18n keys. Deleted `applyMembership()` / `renderTiersGrid()` / the `TIERS` const / the `cms.membership` apply call / the tiers `onChange`. Nav + footer "Membership" links relabelled "Rewards" (`nav.rewards` / `footer.link_rewards`). `.tier-card`/`.tier-perks` CSS reused by the new cards.
- **`dashboard.html`** — sidebar "Membership" → "Points" (`data-page="points"`, `#page-points`). Overview: "Tier Points" stat → "Redeemable Points" (`reward_points`); "Membership Tier" stat → "Points Earned"; "Tier Progress" card → "Points Summary". New `renderPoints()` (balance / lifetime earned from confirmed bookings / merged activity feed of booking-earns and Rewards-Store point-spends) replaces `renderMembership()`. `renderTrips()` — removed the `tierRank`/`locked` gate and the tier tag; every card shows Book Now. Sidebar member chip shows the points balance instead of a tier name. New `pointsStats()` helper.
- **`admin/admin.html`** — member-edit modal: tier selector + "Tier Points" field removed; "Redeemable Points" (`#mm-reward-points`, from Workstream T) is now the only points field; section relabelled "Points & Access". `saveMember()` no longer writes `tier`/`tier_points`. Members table: "Tier" column + tier filter removed, "Points" column now shows `reward_points` (needs the Workstream T `admin_members` view change). Trips: "Min Tier" removed from the modal, the table, the filter, and the `saveTrip` payload. Deleted `selectMemberTier()` and `editingMemberTier`.
- **`admin/admin-cms.html`** — "Membership" section removed entirely (nav item, `renderMembershipForm()`, the `buildContentFromForm` case, the switch case, the label). The `cms_content` row `section='membership'` is left in the DB, unread.
- **`i18n.js`** — deleted the `membership.*`, `tier.*`, `dash.tier_*`, `dash.membership_*` key blocks and the scattered tier keys (`dash.stat_tier`, `dash.tier_progress`, `dash.pts_to_*`, `dash.earn_more_*`, `dash.max_tier`, `dash.highest_tier`, `dash.pts_suffix`, `dash.current_status`, `dash.tier_comparison`, `dash.your_tier`, `dash.member_suffix`, `dash.nav_membership`, `nav.membership`, `footer.link_membership`) across all 3 locales; added `rewards.*` (12), `dash.points_*` (7), `dash.nav_points`, `dash.stat_earned`, `dash.points_summary`, `nav.rewards`, `footer.link_rewards`. **All 3 locales verified at 353 keys with identical key sets.** `free-gifts.html` nav/footer links repointed to `nav.rewards` / `footer.link_rewards`.

### Verified
- `node -c` on i18n.js + `new Function()` parse of every `<script>` in all 5 HTML files — pass.
- i18n locale-parity + referenced-key check script — pass (353/353/353, no missing refs).
- Homepage in a real browser: nav shows "Rewards", the new Member Rewards section renders correctly (eyebrow / italic heading / 3 cards), **zero console errors** on a fresh load.
- **Not browser-tested:** `dashboard.html` (Points page, trips grid, sidebar chip) and `admin/admin.html` (member modal, members/trips tables) — auth-gated, no test creds, and untestable further without applying the migration. Verified by code review + syntax.
- Dead CSS (`.tier-badge` etc. in dashboard.html, `.tier-selector`/`.tier-opt` in admin.html) left in place per the project's "don't prune unrelated dead code" convention.

### To ship
1. Apply **both** migrations in order: `20260827123000_products_rewards_requests.sql` (Workstream T) then `20260827130000_remove_membership_tiers.sql` (this one).
2. Commit + push (customer build covers `index.html` / `dashboard.html` / `i18n.js` / `free-gifts.html`).
3. `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` for `admin/admin.html` + `admin/admin-cms.html`.
4. Spot-check: a member's Overview/Points page shows their carried-over balance; booking → confirm (admin) still credits points; every trip shows Book Now.

---

## Workstream V — Marketing pages split out, working contact form, search filters, SEO, editable social/slideshow (added 2026-09-02)

> **SHIPPED 2026-09-02** — commit `6b6464c` on `main`, pushed; customer site (`thetravelchapter.my`) auto-deployed and verified live; admin site (`quietmeridian-4471`) redeployed via `netlify deploy --dir=admin --no-build` with a personal-access-token (`--auth`) and verified live. Both DB migrations (`20260902000000`, `20260902010000`) applied to production via the Supabase SQL editor + one manual RLS-policy fix (see below).

A long session of incremental user requests. Everything below is live on both sites.

### Pages restructured
- **`index.html`** lost three sections: the merged Contact/CTA banner (Workstream ? "combine contact with CTA"), the "Member Rewards" section from Workstream U, and the About section. It's now hero → destinations grid → testimonials → footer. ~343 lines removed.
- **New standalone pages** (same navbar/footer/i18n as `free-gifts.html`): `trips.html` (all active trips), `about.html` (the old About section), `contact.html` (contact form + details). Each is its own `<title>`, in `sw-customer.js` APP_SHELL, and in `sitemap.xml`.
- **Header nav** on all 5 customer pages: "Sign In" button → **Login** (ghost, → `login.html`) + **Register** (filled, → `login.html?tab=register`). `login.html` reads `?tab=register` and opens the Join Us tab on load. Added **Facebook + Instagram icons** (`.nav-social`, hidden ≤768px) — see "editable" note below. New i18n: `nav.login`, `nav.register`.
- Nav "Destinations" item → **Home**; "Rewards" item removed from nav + footer on every page. "About"/"Contact"/"Trips"/"Featured Trips" links repointed to the new pages.

### Contact form → `public.contact_messages` (NEW table)
- `contact.html` two-column layout (intro + email/phone/address on the left, form on the right: First Name / Last Name / Email / **Interested In** select / Message). Inserts via the anon supabase-js client (`return=minimal` — a `.select()`/`return=representation` insert 500s on anon because RETURNING is checked against the admin-only SELECT policy; this bit me during verification, not a real bug).
- **`admin/admin.html`** — new **Messages** tab (`data-page="messages"`, `#page-messages`): filter (open/new/read/handled/archived), status flow `new→read→handled→archived` (+ reopen), a view modal (shows the "Interested In" value), a `mailto:` reply button, a sidebar unread badge, and a "New Messages" dashboard stat. Loader fails soft if the table is missing.
- **Migration `supabase/migrations/20260902000000_contact_messages.sql`** — APPLIED. Table: `name, email, phone, interest, message, status, created_at, handled_by/at`. RLS: anon+authenticated INSERT (`with check (true)` — the original strict `status='new' and handled_* is null` check was fine for `return=minimal` inserts, relaxed to `(true)` after debugging and the file updated to match); admin/staff SELECT+UPDATE via `is_admin_or_staff()`; admin DELETE. **Note:** when the SQL editor first ran the file it silently did NOT create the INSERT policy (RLS on, no policy → every insert 42501); a follow-up `create policy … with check (true)` fixed it. If re-applying from scratch, verify `pg_policy` has the INSERT ('a') policy.

### Search / filter bars
- **`trips.html`** filter bar: keyword search (title/summary/region/category) · **Month** (`Jan–Dec`, matches `departure_dates`, month names localised via `Intl`) · **Destination** · **Category** · Clear, + a live result count. Destination/Category `<select>`s populate from the distinct `region`/`category` values on loaded trips (show only "All …" until data exists).
- **Migration `supabase/migrations/20260902010000_trips_category_region.sql`** — APPLIED. Adds nullable `trips.category` + `trips.region` (+ indexes). **`admin/admin.html`** Trips editor gained **Category** and **Destination / Region** text fields (in `openTripModal`, `saveTrip` payload, and shown under the trip title in the table).
- **`free-gifts.html`** reward-points range filter: `[Min] – [Max]` number inputs + Clear; each gift card shows an "N pts" tag. The bar is hidden until ≥1 gift exists. **`admin/admin-cms.html`** Free Gifts editor gained a **Points value** field per gift (`gift_points_${i}`, stored as `item.points` in the `free_gifts` cms_content JSON — no DB migration). Gifts with no points count as "free" (shown only when the range starts at 0).

### About left-side slideshow (CMS-editable)
- `about.html` — the stacked placeholder boxes replaced with `#about-slideshow`: reads image URLs from `about.slides` (array of `{image}`), 1 image = static, 2+ = auto-rotating (5s, pause on hover) with ‹ › arrows + dots. The "12+ Years" badge overlays it. Fallback = gradient + 🌍 when no slides.
- **`admin/admin-cms.html`** About editor — new **"Left-side Slideshow"** card: add/remove/reorder image slots (same upload widget as Free Gifts, bucket `trip-images`, folder `about/`). Wired through `buildContentFromForm` case `about` (`slides`) + `saveSection` (uploads `_file`, drops removed/empty entries).

### Editable header social links
- Facebook / Instagram URLs are stored on the `navbar` cms_content row (`facebook_url`, `instagram_url`). **`admin/admin-cms.html`** Navigation section → new **"Header Social Links"** card (2 URL fields, "leave blank to hide").
- Each of the 5 pages: `applyNavSocial(d)` — key filled → set `href`; key saved blank → hide the icon; key absent (never saved) → keep the hard-coded fallback URL (`facebook.com/thetravelchapter` / `instagram.com/thetravelchapter` — **still the placeholder handles as of this session**). `index.html` calls it from `applyNavbar`; the 4 standalone pages each got a small `loadNav()` (`contact.html` folds `navbar` into its existing `.in([...])` fetch).

### SEO (was: nothing but a `<title>` on every page)
- **`index.html`, `trips.html`, `free-gifts.html`, `about.html`, `contact.html`** — per-page `<meta name="description">`, `<link rel="canonical">` (→ `https://thetravelchapter.my/…`), Open Graph (`og:type/site_name/locale/title/description/url/image`) and Twitter Card (`summary_large_image`). OG image = `the-travel-chapter-logo.jpg` (a dedicated 1200×630 would be better — follow-up).
- **`index.html`** — `TravelAgency` JSON-LD (name, url, logo, KL/MY address, `sameAs` → the placeholder FB/IG URLs).
- **NEW `robots.txt`** (allow all, `Disallow: /admin/`, `/dashboard.html`, `/login.html`, sitemap ref) + **NEW `sitemap.xml`** (the 5 public pages). Both served from repo root by the customer site.
- `<meta name="robots" content="noindex, nofollow">` added to `login.html`, `dashboard.html`, and all three `admin/*.html`.
- SEO text is static English only (crawlers don't run the i18n JS). Not CMS-editable — a per-page meta-description field in the CMS is a possible follow-up.

### i18n
New keys across EN/ZH/MS: `nav.login`, `nav.register`; `trips_page.filter_*` (search_ph, month_any, dest_all, cat_all, clear, none, count); `contact_form.*` (title, note, name, email, phone, message, submit, sending, success, err_required, err_email, err_send); `about_page.lead`; `gifts.filter_*` + `gifts.points_suffix`. (Locale key-parity not re-counted this session — added in matching triples.)

### Service workers
`sw-customer.js` `CACHE_NAME` → **v11** (bumped several times through the session), APP_SHELL now includes `trips.html`, `about.html`, `contact.html`. `sw-admin.js` → **v2**.

### Deploy notes for this session
- **GitHub push worked first try** — no `a1thetravelchapter-jpg` 403 this time (see [[project_github_account_mismatch]] — still worth watching).
- **Netlify CLI is logged into the WRONG account again** — `netlify api listSites` showed `bola-bola-live` / `sun-baccarat` / `orvixhr` etc., not `thetravelchapter` / `quietmeridian-4471`. The admin deploy only worked with an explicit `--auth <personal-access-token>` for the correct account, **and** `--no-build` (a plain `netlify deploy --dir=admin` triggered `@netlify/build` which 403'd on "fetching extensions"). Command that worked: `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b --auth <PAT> --no-build`. Drag-and-drop of the `admin/` folder in the Netlify UI is the reliable fallback.
- `supabase db push` / `migration repair` / `netlify deploy` were all blocked by this session's Claude Code permission classifier — the user ran the SQL and the admin deploy themselves.

### Still needs the user's input (content, not code)
1. Real Facebook / Instagram URLs — Content editor → **Navigation** → Header Social Links (currently placeholder handles, also in the homepage JSON-LD).
2. About slideshow photos — Content editor → **About** → Left-side Slideshow (shows 🌍 fallback until added).
3. Free Gifts content + a Points value per gift — Content editor → **Free Gifts** (page is empty, points filter hidden).
4. Category / Region on trips — **Trips** editor (filter dropdowns are empty until set).
5. Send a test message through the live contact form, confirm it lands in the Messages tab.
6. (Optional) dedicated 1200×630 social-share image.

---

## Workstream W — Trip detail pages, WhatsApp buttons, mobile hamburger nav, editable hero background, admin notification bell (added 2026-09-03)

> **SHIPPED 2026-09-03** — two commits on `main`: `cf47db2` then `4ada99d`. Customer site (`thetravelchapter.my`) auto-deployed and verified live after each push. Admin site (`quietmeridian-4471`) redeployed twice via `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` with `NETLIFY_AUTH_TOKEN=<PAT>` and verified live. **No DB migrations** — `trips.description`/`trips.itinerary` columns already existed; `cms_content` `contact.whatsapp` and `hero.background_image` are just JSON keys.

Another long incremental-request session. Split into two shipped commits.

### Commit `cf47db2` — trip detail pages, WhatsApp, unified cards, admin notification bell
- **NEW `trip.html`** — per-trip detail page, `?slug=` (or `?id=`; UUID-detected). Cover image hero, facts (price / duration / group size), departure-date chips, **Overview** (`description` → falls back to `summary`), **Itinerary** (rendered `white-space:pre-wrap`, shown only when set), CTA = "Book Now" → `login.html` (`dashboard.html` if a session) or a disabled **"TBA"** `<span>` when `departure_dates` is empty, + a **WhatsApp** button. EN/ZH/BM, full SEO/OG (title/description/image updated from the trip at runtime), "Trip not found" state, SW registered, nav/footer/contact CMS wiring.
- **`trips.html` + `index.html`** — trip-card button changed from "Book Now" → **"Details"** linking to `trip.html?slug=…`, with a small round green **WhatsApp icon button** beside it in a `.trip-actions` wrapper. WhatsApp number = `cms_content` `contact.whatsapp` → falls back to `contact.phone` → button hidden if neither. Prefilled text uses `trip_page.enquiry_text` with `{trip}` substituted.
- **`index.html`** — the whole "TRIP DETAILS MODAL" was **removed** (HTML + CSS + `openTripModal`/`closeTripModal` + the Escape-key listener + `memberLoggedIn`/`getSession` + the `FALLBACK_TRIPS` array). `renderDbTrips()` now emits the same `.trip-card` markup as `trips.html` (was a photo-tile `.dest-card`); the 6 hardcoded fake trip cards in the HTML were replaced by 3 **shimmer loading skeletons** (`.trip-card-skeleton` / `.sk`) so a slow DB fetch never flashes placeholder trip names/prices. `loadTrips()` now also runs when the `cms_content` fetch fails (previously it was only called from inside `loadCMS()` and a CMS error left the skeletons forever); on zero active trips it shows a one-line link to `trips.html`.
- **`trips.html`** cards dropped the Group size / Departures meta rows (kept only duration). Dead `fmtDates()` helper removed.
- **i18n** (all 3 langs): `trips.tba`, `trips.price_tba`, `trips.details`, `trips.whatsapp`, `trip_page.*` (back, overview, itinerary, departures, duration, price, whatsapp, not_found, enquiry_text). ⚠️ `trip_page.departures` is unused/redundant (trip.html uses the existing `trips_page.departures`) — harmless.
- **`sw-customer.js`** — `CACHE_NAME` **v11 → v12**, `trip.html` added to APP_SHELL.
- **`admin/admin.html`** — trip editor gained **Description** + **Itinerary** textareas (load/reset/save wired). **Notification bell**: fixed top-right of every admin page, shakes (`@keyframes notif-ring`) + plays a 2-note **WebAudio chime** while there are unanswered messages (`status` `new`/`read`) or pending bookings (`status='pending'`); re-nudges every ~60s while anything is unhandled (via the existing 60s poll); dropdown breaks it down by type and each row `.click()`s the matching sidebar nav item; per-browser **mute toggle** (`localStorage['tc_notif_muted']`). Audio arms on the first `pointerdown`/`keydown` (browsers block it before a gesture — fine, admins log in first). `refreshNotifications()` called from `renderMessagesTable()`, `renderBookingsTable()`, `init()`, the poll, and `visibilitychange`.
- **`admin/admin-cms.html`** — **WhatsApp Number** field in the Contact section (`content.whatsapp`, `con_whatsapp`).

### Commit `4ada99d` — mobile nav, hero cleanup, card location + Price TBA, editable hero photo, bigger logo/menu
- **Trip cards** (both pages): a **location row** (`t.region`, `◍` glyph) renders above duration; a **title-only trip shows "Price TBA"** (price `0`/empty → `hasPrice` false).
- **Mobile card fill**: `.trips-section` padding tightened; below 480px `.trip-foot` stacks (`flex-direction:column`) so Details spans the row.
- **Home hero** (`index.html`): removed the floating trip-picture visual (`.hero-visual`/`.hero-card*` markup + CSS + `syncHeroCardsToTrips()` + `applyHero()`'s `stats`/`featured_card` branches) **and** the 48+/1,200+/12yr stats row. `.hero-inner` is no longer a 2-col grid; `.hero-text{max-width:640px}`. Hero background is now an **editable CMS photo** — `cms.hero.background_image`, applied in `applyHero()` as `background-image: linear-gradient(<dark overlay>), url('…')` on `#hero`; empty = the original navy gradient.
- **Logo** enlarged `40px → 54px` on all 6 customer pages; desktop `.nav-links a` font `0.82rem → 0.98rem`.
- **Mobile navbar** — new `@media(max-width:860px)` behaviour on all 6 customer pages (`index`, `trips`, `trip`, `about`, `contact`, `free-gifts`), applied via a scripted transform so the block is byte-identical everywhere:
  - `#nav-toggle` hamburger toggles `.navbar.menu-open`; `.nav-links` becomes an absolute dropdown panel (`max-height` transition). Closes on outside-click / Esc / link-click.
  - The 3-button `.lang-switch` is hidden; a `#nav-lang` wrapper shows `#nav-lang-toggle` (label EN/中/BM) that opens `#nav-lang-menu` — a dropdown of **English / 中文 / Bahasa Melayu**, each item calls the real hidden `.lang-btn[data-lang=…].click()`. Menu is `hidden`-attr + `:not([hidden])` CSS.
  - Nav links + a **Login | Register button row** (`.nav-cta-row` inside `<li class="nav-links-cta">`, styled with `.btn-nav-ghost`/`.btn-nav-primary`) live inside the dropdown; the `.nav-cta` Login/Register buttons are hidden on mobile. Had to re-assert `.nav-cta-row .btn-nav-primary{color:var(--white)}` because `.nav-links a{color:var(--navy)}` was winning and rendering "Register" navy-on-navy.
  - Logo **wordmark stays visible** on mobile (font shrunk to `0.72rem`) — an earlier iteration hid it with `display:none`, which the user rejected.
  - All the mobile-nav JS is one `initMobileNav()` IIFE inserted before the SW-registration block in each page.
- **`admin/admin-cms.html`** — Hero section's **Stats** + **Featured Card** editors replaced by a single **Background Photo** upload (`handleHeroBgSelect`/`removeHeroBg`, `_bg_file`/`_bg_removed` → `background_image` via `uploadCmsImage(_, 'hero')`). `imageUploadField()` gained an optional 4th `hint` arg rendered as `.image-upload-hint` beside the file input ("1920 × 1080 (16:9), ≥ 1600px wide, JPG under 1 MB…"). `addStat`/`removeStat` + the hero `stats`/`featured_card` build/save code removed. ⚠️ The old `cms_content` `hero` rows still carry `stats`/`featured_card` JSON — orphaned, harmless.

### Deploy notes for this session
- **GitHub push worked first try both times** — no `a1thetravelchapter-jpg` 403 (see [[project_github_account_mismatch]]).
- **Netlify CLI still logged into the wrong account** for the admin site — `netlify api getSite` for `c5f73ef7-…` returns "Not Found" under the browser-OAuth login (`a1.thetravelchapter@gmail.com`), which *can* see the customer site `56615704-…` but not the admin one (it's on account `6a15595aef366f9702f7d5c4`). Fixed with a **personal-access-token** for that account passed as `NETLIFY_AUTH_TOKEN`. See [[project_netlify_account_mismatch]] (updated 2026-09-03).
- **This session `netlify deploy --prod --dir=admin` ran WITHOUT `--no-build`** and `@netlify/build` completed fine in ~5s (Workstream V needed `--no-build`; not needed this time — no config file, nothing to build). "CDN requesting 0 files" each time = Netlify cross-deploy hash dedup, deploy still went live.
- `netlify deploy --prod` (production) is **blocked by Claude Code's auto-mode permission classifier** — the user ran the admin deploy themselves via a `!`-prefixed shell both times. Read-only `netlify api getSite` is allowed.

### Still needs the user's input (content / verification, not code)
1. **WhatsApp number** — Content editor → **Contact** → WhatsApp Number. Until set, the trip-card / trip-page WhatsApp button falls back to the phone number. **(Contact CMS now has real values as of the follow-ups — `a1.thetravelchapter@gmail.com` / `+6013 837 2222` — but `whatsapp` is still blank, so the button uses the phone.)**
2. **Hero background photo** — Content editor → **Hero** → Background Photo. Empty right now → plain navy gradient.
3. **Real phone check of the mobile navbar** — the sandbox browser couldn't do a true mobile viewport this session; the hamburger + language dropdown + Login/Register row were verified by forcing the CSS + DOM inspection, not a real device.
4. Description / Itinerary text per trip — **Trips** editor (new fields; detail page falls back to the summary when blank).

### Follow-ups shipped the same day (2026-09-03, commits `64e3b7d` → `97ce00a`)
Six small commits after `4ada99d`, all pushed; customer bits auto-deployed, one admin deploy shipped `64e3b7d`+`4a28d2e`+`f731d3b`+`2302023` together (`netlify deploy --prod --dir=admin`, `NETLIFY_AUTH_TOKEN=<PAT>` — the classifier let it through this time). All verified live.

- **`64e3b7d` — Admin trips: allow "TBA".** `parseInt('')`/`parseFloat('')` on a cleared Duration/Price/Max Pax field returned `NaN` → `null` → `"duration_days violates not-null constraint"` on save. Now `parseInt(...) || 0` / `parseFloat(...) || 0` for all three. Fields' `min` relaxed to 0, `placeholder="0 = TBA"`, + a hint line under them. The public pages already treat `0`/empty as "not set" → shows "Price TBA", hides the duration/group-size rows, disabled "TBA" button when `departure_dates` is empty. **To make a TBA trip: Title (+ Slug), set Duration/Price/Max Pax to 0, leave Departure Dates empty.**
- **`7bd9105` — Footer contact email/phone now read from CMS.** The footer's Contact column had hardcoded `hello@thetravelchapter.com` / `+60 3 1234 5678` on every page; editing Email/Phone in CMS → Contact only updated `contact.html`'s in-page block. Added `#footer-email` / `#footer-phone` ids on all 6 customer pages and wired them from `cms_content.contact`: index (via `applyFooterContact(cms.contact)` in `loadCMS`), trips/trip (in `loadContact()`), contact (in its existing `loadContact()`), about (`loadFooter()` extended to `.in(['footer','contact'])`), free-gifts (new `loadFooterContact()`). `sw-customer.js` cache **v12 → v13**.
- **`4a28d2e` — Admin Trips filters.** Table toolbar gained `.filter-select`s: **Status** (Active / Hidden / **TBA – no price or dates**), **Destination** (distinct `region`), **Category** (distinct `category`, both auto-populated from `allTrips`), + a **Clear** button — all combine with the search box. `renderTripsTable()` now `fillTripFilterOptions(); filterTrips();` so filters stay applied after save/delete (was `renderTripsRows(allTrips)`). Guarded the search against null `t.title`.
- **`f731d3b` — Notification chime cadence 60s → 10s.** Split the poll: data still re-fetches every 60s; a separate `setInterval(() => { if (notifTotal > 0) maybeChime(); }, 10000)` re-fires the sound (no network). The 2s `maybeChime()` dedupe still prevents overlap with the new-item trigger.
- **`2302023` — Bell sound = user-provided MP3.** User dropped `service-bell-sound-soundeffects-asmr.mp3` in the repo root; moved to **`admin/notification-bell.mp3`** (4.0s, stereo 48kHz, ~63KB — the admin site only deploys `--dir=admin`). `playChime()` now `new Audio('notification-bell.mp3')` (created once) `.currentTime=0; .play().catch()`; the WebAudio oscillator code + `notifAudioCtx` are gone. `armAudio()` (first `pointerdown`/`keydown`) now primes with a muted play/pause so the timed `.play()` is allowed. `sw-admin.js` cache **v2 → v3**, mp3 in APP_SHELL. ⚠️ 4s every 10s is relentless — mute toggle in the bell dropdown is the escape hatch.
- **`97ce00a` — Contact form: Phone field beside Email.** `#cf-email` + new `#cf-phone` (`type="tel"`, optional, `placeholder +60 12 345 6789`) are now a 2-col `.form-row` like First/Last Name. Submit handler sends its value as `phone` (was hardcoded `null`); `contact_messages` + the admin Messages tab already display phone. New i18n `contact.form.phone` / `contact.form.phone_ph` (EN/ZH/MS).

---

## Workstream X — Home shows top 6 trips + "More Trips"; new standalone Hotels page (added 2026-09-04)

> **SHIPPED 2026-09-07** as part of commit `a6b5ba6` (bundled with Workstream Y). Customer site auto-deployed from the `git push`; live and verified (`thetravelchapter.my/hotels.html` renders, nav/footer "Hotels" link present, `sitemap.xml` updated). No DB migrations. The `hotels` CMS section still has no admin editor — cover photo is the hardcoded `DEFAULT_HOTEL_COVER` until a `cms_content` `section='hotels'` row is inserted.

Two user requests in one session.

### 1. Home page: cap the trips grid at 6, add a "More Trips" link
- **`index.html`** — `loadTrips()`'s query gained `.limit(6)` (still `.eq('is_active', true).order('created_at')` — same ordering as `trips.html`, so it's a true preview of the top of that list). Added a centered **More Trips** button (`.destinations-cta` wrapper, reuses `.btn-hero-primary`) after `#trips`, linking to `trips.html`. New CSS rule `.destinations-cta { text-align:center; margin-top:52px; }`.
- **`i18n.js`** — new key `destinations.view_all` (EN "More Trips" / ZH "更多行程" / MS "Lebih Banyak Percutian").
- On zero active trips the existing empty-state "browse all" line still renders and the More Trips button sits below it (mildly redundant, harmless — left as-is).

### 2. New `hotels.html` — cover photo + two buttons
- **NEW `hotels.html`** — standalone page, same navbar/footer/i18n/mobile-nav/SW-registration scaffold as `free-gifts.html`. Body is a single full-bleed cover hero (`.hotel-hero`, `min-height:88vh`, `background: cover`) with a dark gradient `::after` overlay, an eyebrow, an italic heading, a one-line subtext, and a button row:
  - **Make an Enquiry** → `contact.html` (`.btn-hero-primary`).
  - **WhatsApp Us** → `https://wa.me/<number>?text=…`, number from `cms_content` section `contact` (`whatsapp` → falls back to `phone`), same as the trip cards. Button hides itself if neither is set. No-JS `href` fallback is `contact.html`.
  - Text has `text-shadow` (heading a triple-layer black shadow up to 0.85 alpha, eyebrow/subtext lighter) for legibility over the photo — darkened once at the user's request.
- **Cover photo** — hardcoded default (`DEFAULT_HOTEL_COVER`, an Unsplash resort shot). `loadHotels()` also reads `cms_content` section `hotels` and, if present, overrides `cover_image` / `heading` / `subtext` / `eyebrow`. **No admin editor for section `hotels` was built** — to change the photo now, either edit `DEFAULT_HOTEL_COVER` or insert a `cms_content` row via SQL. Adding a proper `admin-cms.html` section is a natural follow-up if the user wants it self-serve.
- **i18n.js** — new keys in all 3 locales: `nav.hotels`, `footer.link_hotels`, `hotels_page.eyebrow` / `.heading` / `.subtext` / `.enquiry` / `.whatsapp` / `.wa_text`.
- **Nav + footer** — a "Hotels" item added between Trips and Free Gifts in the top nav, and between Featured Trips and Free Gifts in the footer Explore list, on all 6 customer pages (`index`, `trips`, `about`, `contact`, `free-gifts`, `trip`). `hotels.html`'s own nav marks it `class="active"`. `dashboard.html` / `login.html` have no marketing nav — untouched.
- **`sitemap.xml`** — `hotels.html` added (priority 0.6).
- **`sw-customer.js`** — `CACHE_NAME` **v13 → v14**, `hotels.html` added to APP_SHELL.

### Verified
- `node --check i18n.js` + `new Function()` parse of `hotels.html`'s inline script — pass.
- `hotels.html` in a real browser (localhost + prod Supabase): cover photo loads, eyebrow/heading/subtext render after the reveal, **Make an Enquiry** → `contact.html`, **WhatsApp Us** resolved to `https://wa.me/60138372222?text=…` (the live CMS contact number), nav "Hotels" active, footer "Hotels" link present. No app console errors.
- **Not checked:** the home 6-trip cap in a browser against a >6-trip dataset (prod currently has few active trips); admin side (no `hotels` CMS editor exists).

### To ship
1. Commit + push — customer build covers `hotels.html` / `index.html` / `i18n.js` / `sitemap.xml` / `sw-customer.js`. No admin deploy needed (nothing under `admin/` changed).
2. (Optional, content) set a real hotels cover photo — via a `cms_content` `section='hotels'` row (`{ "cover_image": "…" }`) or by editing `DEFAULT_HOTEL_COVER` in `hotels.html`.

---

## Workstream Y — Members land on home w/ a Profile nav button; dashboard mobile drawer; Browse-Trips filters (added 2026-09-07)

> **SHIPPED.** Commit `a6b5ba6` on `main` (bundles Workstream X too). Customer site (`thetravelchapter`, git-linked) auto-deployed from the push; admin site re-synced separately (see session notes below). Verified locally (`python -m http.server` + browser against prod Supabase). No DB migrations. `sw-customer.js` cache **v13 → v14** (also covers Workstream X's `hotels.html`).

Several small UX changes that had accumulated uncommitted in the working tree, plus Workstream X, all went out in one commit.

**1. Signed-in members now land on `index.html`, not `dashboard.html`.**
- `login.html` `routeSession()` final redirect changed `dashboard.html` → `index.html`.
- New `initNavAuth()` IIFE in **`i18n.js`** (runs on any page shipping both `supabase-js` and the public navbar; no-ops on `login.html`/`dashboard.html` which lack `.nav-cta`): checks the Supabase session and, when signed in, collapses the navbar's **Login + Register** cluster (both the desktop `.nav-cta` and the mobile `.nav-cta-row`) into a single **Profile** button → `dashboard.html`. Signed-out state is unchanged. New i18n keys `nav.profile` / `nav.logout` (EN/ZH/MS).
- `login.html` also got a global Enter-key handler: pressing Enter in any `<input>` submits the currently-visible `.form`'s `.btn-submit`.

**2. `dashboard.html` — mobile off-canvas drawer (`@media(max-width:768px)`).**
- New fixed `.topbar` (navy, 58px) with a hamburger button + an icon/wordmark link back to `index.html`. Only visible under 768px.
- `.sidebar` becomes a `transform: translateX(-100%)` drawer (`.open` slides it in), with a `.sidebar-backdrop` (click or Esc to close). Nav-link taps and page switches call `setDrawer(false)`. Desktop layout untouched (the old `--sidebar-w:200px` mobile shrink rule was replaced by the drawer).
- New sidebar nav item **"Back to Home"** (`index.html`, house icon) above Sign Out — i18n key `dash.back_home` (EN/ZH/MS).

**3. `dashboard.html` — "Browse Trips" page gained a filter/search bar** mirroring `trips.html`: search box + Month + Destination (`region`) + Category selects + Clear. Populated by `buildTripFilters()` (distinct values from the loaded `trips`), filtered by `filteredTrips()`, with a `#trips-count` line. Reuses the existing `trips_page.filter_*` i18n keys. Called from `init()` after data loads.

**Not verified:** the mobile drawer and the nav Profile-button swap on a real phone viewport (sandbox browser couldn't emulate one — same limitation noted in Workstreams W/X); the Browse-Trips filters against a >6-trip dataset (prod has few active trips).

### Session notes (2026-09-07) — fresh machine + deploy path

- **This is a different Windows machine** from the earlier sessions. Nothing was installed: no `git`, no `node`/`npm`, no `netlify` CLI. Repo lives on a **Tailscale network share** (`\\100.65.181.61\personal_folder\drive\application\thetravelchapter app`, mounted as `Z:`), which needs `git config --global --add safe.directory` (applied).
  - Installed via winget: **Git** (`Git.Git`, 2.55.0 — binary at `C:\Program Files\Git\cmd\git.exe`, still not on PATH in fresh shells) and **Node.js LTS** (`OpenJS.NodeJS.LTS`, v24). Then `npm i -g netlify-cli` (v27.5.0, at `%APPDATA%\npm\netlify.cmd`).
- **GitHub push:** no cached credentials on this machine and Git Credential Manager can't prompt inside the Claude Code shell. Pushed once using a **personal access token** embedded in the push URL (`git -c credential.helper= push https://x-access-token:<PAT>@github.com/...`), not persisted. User should rotate that PAT.
- **Netlify accounts — the customer + admin split is real but simpler than the older notes imply.** Logged in via `netlify login` (browser OAuth) as **`aaronchai1997@gmail.com` / team `thetravelcjapter`** (the typo'd team name — not a thing to fix). That account owns **both** sites:
  - `thetravelchapter` — id `56615704-86bc-4072-9a46-a1733c80eb8e`, custom domain `thetravelchapter.my`, **git-linked** to `eren010-ec/the-travel-chapter` @ `main`. Auto-deploys on push (confirmed: published deploy went to `a6b5ba6` within a minute).
  - `quietmeridian-4471` (admin) — id `c5f73ef7-2043-4f04-8611-702f5a4e773b`, `quietmeridian-4471.netlify.app`, **not git-linked**. The local `.netlify/state.json` points here.
  - A *first* `netlify login` attempt landed on a different account (`a1.thetravelchapter@gmail.com` / team "The Chapter") that only has 4 empty placeholder sites and can't see either real site — `netlify logout` + re-login fixed it. If `netlify status` ever shows placeholder sites like `bola-bola-live`/`orvixhr`, you're on the wrong account.
- **Admin deploy ran clean:** `netlify deploy --prod --dir=admin --site=c5f73ef7-2043-4f04-8611-702f5a4e773b` — no `--no-build` needed this session, `@netlify/build` completed in ~6s, CDN diff uploaded 1 file, "Deploy is live!" (deploy `6a9e6bcc…`). `admin/` had no code changes this session; this just re-synced it to the pushed tree. The production `netlify deploy` command is still blocked by Claude Code's permission classifier — the user ran it via a `!`-prefixed shell.

---

## Workstream Z — Bright-blue redesign from the user's mockups + full admin link (added 2026-10-19)

The whole customer site was redesigned from the old cream/gold/Cormorant look to the user's two mockups (`C:\Users\MGPC15\Pictures\The Travel Chapter_ Explore More.png` = mobile app, `Modern Travel Website Hero Banner.png` = desktop). Commits `8b34760` (redesign) + `9ddc146` (admin link) — both pushed, customer site auto-deployed, admin site deployed via CLI (`netlify deploy --prod --dir=admin --site c5f73ef7-…`, worked without `--no-build`).

### Design system
- Palette blue `#1f6fd6` / navy `#0f2557` / sun-gold `#f5b82e`, font **Nunito**. The old CSS vars are kept but remapped in every page (`--gold` is now blue, `--gold2` sun-gold, `--cream*` pale blues) — don't reintroduce Cormorant/DM Sans.
- **`theme.css`** (new, repo root) is linked right after each customer page's own `<style>` and restyles the shared chrome: navbar (blue underline on the current link, set by `mobile-tabbar.js`), pill buttons, bold headings, `.page-head` banners (panorama + blue wash), navy footer (two columns on phones), mid-width nav tightening.
- `img/` (new): `hero-panorama.webp/.jpg` + `hero-panorama-mobile.webp` (from the user's `Golden Hour Travel Panorama.png`, which stays untracked), `logo-emblem.png` (30 KB stand-in for the 2 MB icon, now used everywhere), `logo-horizontal.png` (transparent emblem + 新界旅游 / THE TRAVEL CHAPTER lockup built from `the-travel-chapter-logo.jpg` — no official horizontal file exists), `cat-sarawak.webp` / `cat-island.webp` (panorama crops), `svc-{tours,hotels,products,custom}.webp` (generated in the user's ChatGPT account via Chrome; originals in `Downloads/`).

### Home page (`index.html`, rebuilt)
- Header: white tab hanging from the top with the horizontal logo beside Home; no Destinations link, no search icon (user removed both). Phones: ☰ + language, logo hidden over the photo, shown once scrolled.
- Hero: panorama + "Curated Journeys / Travel Beyond the Ordinary" + subtext + "Explore Trips" / "Become a Member" buttons, heavy text shadow.
- Search card: Destination (trip collections + any uncovered category) · Travel Date as **separate Month + Year** selects · Travellers (cosmetic — trips have no pax data) → `trips.html?c=…&month=MM&year=YYYY` (or `?category=…`).
- Category circles, Popular Destinations tiles, Special Packages wide cards, Travel Services (4 cards: Tour Packages, Hotels, Products, Custom Trip), Testimonials, footer. Trips cached in localStorage `tc_home_trips_v1` for instant repeat paint.
- **`collections.js`** (new, `TC_COLLECTIONS`): named trip groups by `trips.category` (CHINA, JAPAN, KUCHING, CRUISE…) or title keyword — shared by home and `trips.html?c=`.

### Other pages
- `trips.html`: reads `?c=` (shows a "Showing: X ×" chip), `?month=MM` / `?year=YYYY` (or combined `YYYY-MM`), `?category=`, `?q=`; separate Month + Year filters; **trips with no `departure_dates` stay visible for any month** (all 87 trips are undated); phone filter grid (search / Month|Year / Destination|Category / Clear).
- `free-gifts.html`: two products per row on phones, blue placeholder tile.
- `mobile-tabbar.js`: floating rounded 4-tab bar (Home · Tours · Products · Profile) — the "More" tab was added then removed at the user's request; Hotels/About/Contact live in the ☰ menu.
- `sw-customer.js` cache bumped to `tc-customer-v15`.

### Admin link (`admin/admin-cms.html`)
- New **Home Page Layout** panel → `cms_content` section `home`: `circles` / `popular` = `[{target, label, image}]`, `special` = `[trip slug]`, `services` = `[{kind, label, href, image}]` (kind = tours/hotels/products/custom/link), `popular_heading` / `special_heading` / `services_heading`. Target = a `collections.js` key, `cat:<CATEGORY>`, or `all`. Empty/absent = defaults. **`HOME_DEFAULTS` is duplicated in `index.html` and `admin-cms.html` — keep them in step.** The admin loads `collections.js` from `https://thetravelchapter.my` (fallback list built in).
- Hero Banner: admin text + button labels now actually show (to **English** visitors; zh/ms keep the built-in i18n — before this, i18n overwrote CMS text for everyone). Empty secondary label hides that button. Cover photo uses a **new `hero_photo` field**; the old `background_image` (an Amalfi photo from the previous design) is deliberately ignored so it didn't replace the panorama. Settings cached in localStorage (`tc_hero_btns`, `tc_hero_bg`, `tc_home_layout`) so nothing pops in after load.
- Testimonials heading follows the CMS (English). Destinations + CTA Banner panels removed from the admin menu (nothing on the site used them; DB rows kept). Navigation / Featured Trips notes updated.

### Testing notes
- Chrome extension was unavailable for most of the session; local preview used `npx http-server -a 0.0.0.0 -p 8765` + **puppeteer-core in the scratchpad** driving local Chrome (headless `--screenshot` can't go below ~500px wide, puppeteer emulates a real 390px phone). Admin editor was tested by stubbing supabase-js with live trips/CMS data — nothing was written to the real DB.
- Two bugs worth remembering: percentage `padding` on an absolutely-positioned element resolves against the containing block (made the hero emblem tiny); and writing JS through Node template strings stripped `\d` in regexes twice — use the Edit tool or a file for regex-bearing code.

---

## Workstream AA — Trips: multiple duration/price options + departures with times (added 2026-10-20)

User request: "for tour package section, can add multiple time and date and also different price for different duration." Commit `b93911c` — pushed (customer auto-deploy), admin deployed via `netlify deploy --dir=admin --prod`. Migration `20261020120000_trip_packages_departures` applied by the user in the SQL Editor and verified via REST.

### Data model
- `trips.packages` jsonb `[{label, days, price}]` and `trips.departures` jsonb `[{date: "YYYY-MM-DD", time: "HH:MM" | ""}]`, both default `[]`.
- **Legacy columns are kept in sync by the admin save**, so nothing else had to change: `price_usd` / `duration_days` = the cheapest priced option, `departure_dates` = the unique departure dates. `tripIsTba`, the "From RM X" labels, `index.html` and the Month/Year filters still read the old columns.
- Trips saved before this fall back automatically: `tripPackages(t)` → one option from `price_usd`/`duration_days`; `tripDepartures(t)` → `departure_dates` with no time. These helpers are **duplicated** in `admin/admin.html`, `dashboard.html` and `trip.html` (`trips.html` only computes a duration range inline) — keep them in step.
- `bookings` gained `package_label`, `package_days`, `departure_time` (`HH:MM` check). `get_admin_bookings` (RPC, not in the repo's migrations) does **not** return them, so the admin's `loadBookings()` merges them from a separate `bookings` select.

### Admin (`admin/admin.html`)
- Trip modal: the Duration/Price inputs and the comma-separated Departure Dates field were replaced by repeatable rows — **Duration & Price Options** (label / days / price RM, "+ Add Option") and **Departures** (date + optional time, "+ Add Departure"; the same date twice = two times). Trips table shows day range, "N options", and dates with times.
- Add Booking: option picker + departure picker (date|time); total uses the chosen option. Edit Booking gains a Departure Time field. Bookings table + member panel show option label/days and time.

### Customer
- `trip.html`: new "Packages & Prices" section (only when >1 option), departure chips show the time, Duration fact shows a range.
- `trips.html` / `dashboard.html` cards: duration range; dashboard price gets "From" when there are several options.
- `dashboard.html` booking modal: Package select (hidden for single-price trips); the booking stores the chosen label/days/time and `total_usd` = option price × pax.
- New i18n keys `trip_page.packages`, `dash.package` (en/zh/ms).

### Testing notes
- Inline scripts syntax-checked with Node only; **not yet exercised in a browser or against live data** — the user was given an end-to-end checklist (create options/departures in admin → trip page → dashboard booking → admin Bookings).

### Same-day follow-up — delete a booked trip (commit `08969cc`, admin deployed)
- Deleting a trip with bookings failed with `bookings_trip_id_fkey` (FK, by design — keeps booking/revenue history). `deleteTrip()` now catches `23503` and offers to set the trip Hidden (`is_active=false`) instead. Trips without bookings still delete normally.

---

## Workstream AB — Trip detail page redesign from the "Japan Sakura Escape" mockups (added 2026-10-20)

Mockups: `C:\Users\MGPC15\Pictures\Japan Sakura Escape Travel Page.png` (desktop) + `Japan Sakura Escape Mobile Travel App.png`. Commit `c5067b8`; admin deployed via CLI; customer site needs the push. Migration `20261020140000_trip_page_content` applied by the user and verified via REST.

### Data (all optional — each section on `trip.html` hides itself when empty)
- `trips.gallery` jsonb `[url]`, `tags` jsonb `[text]` (hero badges), `features` jsonb `[key]` with keys `flight/hotel/transport/guide/meals/insurance` (icons + `tp.f_<key>` i18n), `highlights` jsonb `[{title,image}]`, `itinerary_days` jsonb `[{title,desc}]`, `accommodations` jsonb `[{city,hotel,stars,image}]`, `inclusions` / `exclusions` text (one per line), `route_image` text.
- Itinerary fallback: with no `itinerary_days`, free text whose first line is `Day 1: …` / `Hari 1` / `第1天` is parsed into day cards (`DAY_RE` in `trip.html`); anything else shows as plain prose.

### `trip.html` (rewritten body; navbar/footer/CMS loaders unchanged)
- Hero = cover photo (falls back to `img/hero-panorama.webp`) with breadcrumb, title, summary, region / day range / category / max pax, badges.
- Booking card: desktop sticky in the right column overlapping the hero; phones directly under the hero. Package select (only when >1 option), departure select (weekday + time), travellers (1..min(max_pax,20)), estimated total, **Book Now** (gold), **Enquire Now** (WhatsApp with the chosen date in the message; falls back to `contact.html`), three trust lines. The trust lines are deliberately accurate (team confirms booking, no online payment) — the mockup's "Instant Confirmation / Secure Payment" weren't true for this flow.
- **Book Now hand-off:** signed in → `dashboard.html?book=<trip id>&pkg=<index>&dep=<date|time>&pax=<n>`; signed out → saves the same object to sessionStorage `tc_pending_booking` (30-min expiry) and goes to `login.html` (which lands on the dashboard). `dashboard.html` → `openPendingBooking()` switches to Browse Trips and opens the booking modal pre-filled, then clears the URL/storage.
- Gallery strip (cover + gallery, 6 tiles desktop / 4 phone, "+N Photos") → lightbox (arrows/Esc/click-outside). Description + features card, highlights circles, day cards (tap to expand; phones show 3 + "View Full Itinerary (N Days)"), accommodation cards, map (opens full image), inclusions/exclusions cards, "You May Also Like" (up to 8 active trips, same region first, then category).
- **No ratings/reviews** — there's no per-trip review data and fabricated numbers were ruled out. If wanted later, needs a real reviews table.
- New i18n keys `tp.*` + `trip_page.enquiry_date_text` (en/zh/ms).

### Admin trip editor (`admin/admin.html`)
- Modal widened to 760px; new "Trip Page Content" group: badges (comma list), feature checkboxes, gallery multi-upload with removable thumbs, day rows, highlight rows (photo + title), hotel rows (photo / city / hotel / stars), inclusions, exclusions, map image. The old Itinerary textarea stays as "Itinerary Notes" (used only when there are no day rows).
- Images upload **immediately on pick** to the `trip-images` bucket (`uploadTripImage`), so cancelling the modal can leave orphan files — harmless.

### Testing notes
- Layout verified with puppeteer-core against a local `http-server` (port 8765) with the Supabase REST calls intercepted and answered with a mock trip (incl. the CORS preflight — without answering OPTIONS the mock silently fails). Desktop 1366px and phone 390px checked; nothing written to the DB.
- **Not yet exercised:** the admin editor in a real browser (only Node syntax check), the Book Now → dashboard hand-off with a real login, and real trip content.

---

## Workstream AC — Per-option dates/prices/itineraries + bulk sync from EUUS B2B (added 2026-10-20)

Commits `c572906` (departure ↔ option link + per-date price) and `11a023e` (itinerary follows the chosen option). Both pushed by the user (`0522ac8..11a023e`); admin deployed via CLI. No migrations — everything lives in the existing `packages` / `departures` jsonb.

### Data model additions
- `packages[]` items now carry `id` (stable; admin generates `'p'+random` when missing; EUUS-synced ones are `'eu'+hash(caption)`), plus optional `itinerary_days` `[{title,desc}]` and `itinerary_pdf` (public URL in `trip-images/trips/itin-*.pdf`).
- `departures[]` items now carry optional `pkg` (option id) and `price`. Unlinked dates show under every option; a date without a price uses the option's price.
- Legacy mirroring on admin save unchanged (cheapest option → `price_usd`/`duration_days`, unique dates → `departure_dates`).

### Code
- `trip.html`: `departuresFor(t,pkg)`, `fillDates()`, `selectedDeparture()`; total uses the date's price; changing option re-fills dates and re-renders the itinerary (`itineraryDays(t)` prefers the option's `itinerary_days`). "Download itinerary (PDF)" link `#tp-itin-pdf` (i18n `tp.download_itin`); `#tp-itin-for` labels which option the days belong to when >1 option.
- `dashboard.html`: `bookingDepartures()` / `fillBookingDates()` / `bookingDeparture()`; `bookingPrice()` uses the date's price; `openPendingBooking` fills dates before selecting.
- `admin/admin.html`: option rows keep `dataset.id` + `dataset.extra` (JSON of `itinerary_days`/`itinerary_pdf`, preserved by `readPackageRows`; gold left border = itinerary attached). Departure rows have `.dp-pkg` (option select, `fillDepPkgOptions`) and `.dp-price`. Add Booking uses `fillAddDates` / `addBookingPrice`. Since 2026-10-21 a `#tm-days-for` picker above the day rows switches them between the trip's own list (`tripDays`) and each option's `itinerary_days` (`switchDaysFor` / `flushDays`; `saveTrip` flushes first). The editor opens on the first option with days when the trip has none of its own. `itinerary_pdf` has no editor (PDFs were removed 2026-10-21).

### EUUS B2B sync (one-off, done in the user's logged-in Chrome)
- Scope: departures from Nov 2026 onward; price = Promo if present else Normal; sold-out (FULL) dates skipped; user confirmed every uncertain match (ALPINE AUTUMN renamed "TATEYAMA KUROBE ALPINE + FUJI SHIBAZAKURA", slug kept; AURORA ← all 5 aurora products; 贵州 ← all 进/出昆明 products; Central Europe Essentials only; colour-route, Taiwan Private Tour and SEOUL skipped).
- Result: 60 trips, 895 departures (Nov 2026 – Dec 2027); 137 brochure PDFs uploaded, attached to 129 options on 59 trips; all 129 have hand-written English day-by-day (hotel + meals where the brochure was clear). Verified via REST: 129/129 have days, day count = option days for all.
- Pre-sync backup of `trips` was only in the session scratchpad (not in the repo).
- EUUS site notes for any re-sync: Angular app, list at `/tour?month=YYYY-MM&page=N` (needs in-page navigation, direct fetch returns a stub); brochure file via `POST /api/tour/file {id, field:'itinerary'}` → base64; admin storage uploads must be under `trips/` (RLS).

### Brochure PDFs removed (2026-10-21)
- User deleted every `trips/itin-*.pdf` from the `trip-images` bucket via the Supabase dashboard (the admin login has upload but no delete permission on storage). Then `itinerary_pdf` was stripped from all 129 options on 59 trips. The day-by-day `itinerary_days` are kept (129/129 options still have them).

### Open items
- ~12 EUUS Japan products had no matching trip — not added.

---

## Workstream AD — Trip descriptions + AI highlight images (2026-10-21) — PARTLY DONE

Data only (no code change). Done in the user's Chrome: admin tab for DB writes/uploads, the user's ChatGPT Plus account ("Aero Travel", separate Chrome profile) for images.

### Done
- **All 87 active trips:** `summary` (one line) + `description` (two paragraphs) written by Claude from each trip's itinerary route; for the 28 trips without day rows, from the destination's well-known sights. No inclusion claims (meals/hotels). Only filled empty fields.
- **54 trips have images:** 4 ChatGPT-generated photos each, saved as `highlights` `[{title, image}]` **and** as `gallery` (the same 4 URLs → the photo strip under the cover). Files are JPEG ~300 KB, 1400 px wide, in `trip-images/trips/<uuid>.jpg`, uploaded through the admin's gallery file input. Done: BALI plus, in title order, 4D/3D LEISURE DIVE … TOKYO (everything A–T in the list, incl. SRI LANKA).
- Checked: within-trip duplicate scan (perceptual hash) on the first 31 trips found no repeated-subject sets.

### Not done — 33 trips without highlights/gallery
TUNISIA, TURKEY, UZBEKISTAN, VIETNAM, WEST COAST USA + GRAND CANYON, and all China trips (上海SHANGHAI … 重庆CHONGQING, incl. 不丹BHUTAN). Stopped because ChatGPT Plus hit its **daily image-generation limit** (~170 images) on 2026-10-21. Find them with `trips?select=title&highlights=eq.[]`.

### Options for the remainder (user to decide)
1. Resume ChatGPT after the daily reset (~2.5 h for 33 trips).
2. Pexels (free commercial licence, needs a free API key) or Wikimedia Commons (needs a photo-credit line on the page).
3. Supplier/own photos uploaded in the admin.
- **Not Google Images** — user asked; declined because those photos are mostly copyrighted and this is a commercial site.

### How the generation worked (for resuming)
- One image **per ChatGPT message** — asking for 4 in one message often returns 4 variants of the first subject.
- Per trip: new chat → 4 single-image prompts ("Generate one image: a realistic travel photograph in wide landscape 3:2 of <subject>, natural colours, no text, no logos.") → each downloaded as JPEG via canvas → uploaded via the admin gallery input → `highlights` + `gallery` written with `sb.from('trips').update`.
- Highlight titles per trip were written in the same pass (4 per trip, e.g. "Tanah Lot Temple"). The prompt/title lists lived in the session scratchpad and are not in the repo.
- An unused test upload of Sigiriya (`trips/688449fd-….png`) sits in storage — harmless; delete from the Supabase dashboard if wanted.

---

## Workstream AE — Kuching charter trips, Shopee products, Free Gifts details popup (2026-10-21)

### 5 Kuching direct-charter trips (from `SALES KIT.xlsx`, the "CHARTED FLIGHT" sheets)
Inserted straight into `trips` (same fields `saveTrip` writes; legacy `price_usd`/`duration_days`/`departure_dates` mirror the cheapest option). All active, category CHINA, max_pax 20; per-date prices in `departures[].price`, flight departure time in `departures[].time`. Cover reused from the matching existing trip.
- `kuching-charter-zhangjiajie` — DYG-01 (no shop / 3-shop), DYG-02 Yichang+Enshi, DYG-03 Guizhou; Fridays 6 Nov–25 Dec 2026, 17:30.
- `kuching-charter-guiyang` — 寻迹贵州, 贵州遇见重庆 (8D6N); Sundays 1 Nov–20 Dec 2026, 06:30.
- `kuching-charter-hainan` — 5D3N (Tue) and 6D4N (Thu/Sat); 27 Oct–31 Dec 2026, 06:20.
- `kuching-charter-guangzhou-chenzhou` — 9D7N; 10 dates 16 Jan–26 Mar 2027, 22:20 (sheet mentions 7-day too but only prices 9-day).
- `kuching-charter-kunming-yunnan` — A1/A2/A3 9D7N; Wednesdays 3 Mar–26 May 2027 (sheet says 2026 but dates only fit 2027), 22:25.
- Child/infant/single-supplement prices, optional tours and peak surcharges are in `exclusions` text (no structured fields). No day-by-day itinerary or highlights yet.
- The CNY2027 (EX-KUL) sheet was **not** entered (KL departures, not charters) — ask before adding.

### Shopee products → `products`
10 products from the Seller Centre mass-update exports (basic info + sales info + media info for shop 1920941114). `points_cost` null (user: leave points blank), `price_myr` = lowest variation price, description = Shopee spec text minus supplier-only lines + variation list + "Also available on our Shopee shop.", cover image copied into `trip-images/products/`. sort_order 2–11 (after the existing Vacuum Flask Bottle). Shopee's public shop page blocks unauthenticated visits (traffic verification) — use the Seller Centre exports.

### Free Gifts page (`free-gifts.html`, commit `f58e529`)
Cards show only image, name, points badge and price badge (price now shows even when points are set) and a **Details** button; the description opens in a popup (`#gift-modal`, Esc/✕/backdrop close, `white-space:pre-line`). i18n keys `gifts.details`, `gifts.close` (en/zh/ms).

---

## Workstream AF — Trip content in 中文 + BM; rewards points limit (2026-10-22 → 23) — SHIPPED

### Trip translations (commits `324c28f`, `b0d8c36`, `d600a90`; migration `20261022120000_trip_i18n` applied)
- New `trips.i18n` jsonb: `{zh:{…}, ms:{…}}` with title, summary, description, inclusions/exclusions, `highlights:{<English title>: text}`, `packages:{<option id>:{label, itinerary_days}}`. All 91 trips translated to Simplified Chinese and Malay (data loaded by SQL, not in the repo).
- Front end: `TC_I18N.trip(t)` overlays the selected language (falls back to English per field/day); `TC_I18N.category(c)` maps category codes. Used by `trip.html`, `trips.html` (cards + search), `index.html` special rail (cache key `tc_home_trips_v2`), `dashboard.html` trip cards. `index.html`/`trip.html` select `i18n` explicitly, so the column must exist.
- Admin trip editor: a 中文 and a BM input under every trip text field (`TR_LANGS=[zh,ms]`, `tripWithI18n()` on open / `splitI18n()` on save; days pair by position, highlights keyed by English title).
- Bookings still store the English package label.

### Rewards: can't request more points than available (commit `ee8869d`; migration `20261023120000_product_request_points_check` applied)
- available = `reward_points` − points held by the member's own open (pending/approved) points-method `product_requests`. Points are deducted manually by staff on fulfilment, so open requests are held back.
- `dashboard.html`: Redeem modal shows a shortfall warning (`dash.rewards_not_enough`) and disables Submit.
- DB trigger `product_requests_points_check` raises "Not enough points: X available, Y needed". Exempt: staff/admin, cash method, 0-cost prizes.

---

## Workstream AG — Booking points 5%, deduct on cancel/delete; forgot-password fixes (2026-11-02) — SHIPPED

### Booking points (commits `eb0277d`, `a794dcc`; migrations `20261102120000`, `20261102140000`, `20261102160000` all applied + verified in SQL Editor)
- `award_points_on_confirm()` (trigger `award_points_on_confirm`, `BEFORE INSERT OR UPDATE OF status` on `bookings`) now credits `ROUND(total_usd × 0.05)` points (was 1 pt per RM). Stored in `bookings.points_earned`.
  - Awards when status enters confirmed/completed; confirmed → completed does not award again.
  - Also awards on INSERT of an already-confirmed booking, **only if the inserter is admin/staff** (`is_admin_or_staff()`), so members can't self-insert confirmed bookings for points. Previously admin "Add Booking" with status Confirmed earned nothing.
  - Leaving confirmed/completed (→ cancelled or back to pending) deducts `OLD.points_earned` and zeroes it, so a re-confirm awards exactly once.
- `deduct_points_on_booking_delete()` (AFTER DELETE): admin deleting a confirmed/completed booking deducts its points. Skipped when `pg_trigger_depth() > 1` (FK cascade from deleting a whole member via the `admin-users` edge function — that runs as service role, where `protect_position_flags()` would reject the `reward_points` change and abort the member delete).
- Balances can go **negative** if the member already spent the points (no `reward_points >= 0` constraint); the AF points-limit check then blocks redemptions.
- Existing bookings/balances were **not** recalculated.
- Copy updated (en/zh/ms): dashboard Points subtitle, admin member-modal hint, `rewards.card1_perk1`. `dashboard.html`'s fallback for bookings without `points_earned` uses 5% too. Both sites deployed and checked live.
- The earlier 2026-08 note "1 pt / RM" (Workstream U) is superseded.

### Forgot password (commit `b1cd14f`, `login.html` + `i18n.js`, live)
- Investigated "reset code not received": Twilio Verify logs (console → Identity → Verify → Logs) showed the SMS **Delivered**; the phone was filtering/delaying it. Then "Token has expired or is invalid": Twilio showed the code verified successfully at 13:20:27 — the error came from a second submit of the already-used code (codes are single-use, valid 10 min from the *first* send; Resend re-sends the same code and does **not** extend the deadline).
- `forgotErrMsg()` maps Supabase errors to translated messages: `otp_disabled`/"Signups not allowed for otp" → `login.err_no_account`; `otp_expired` → `login.err_code_invalid`; 429/`over_*` → `login.err_too_many`; `sms_send_failed` → `login.err_sms_failed`; `same_password` → `login.err_same_password`; else raw message / `login.err_generic`.
- If the code was accepted but the password save failed, a retry skips `verifyOtp` (`forgotVerifiedPhone`) instead of re-checking the used code.
- `normalizePhone()` drops a trunk 0 typed after `+60` (`+60 012…` → `+6012…`) — affects login and register too.
- `login.forgot_verify_sent` now says the code expires in 10 minutes.
- Twilio balance at the time: $15.61. No fraud-blocked verifications.

### Points top-up SMS — built, then dropped (2026-11-03)
- Built an SMS on booking/admin points top-ups (`20261103120000_points_sms`: `sms_outbox` + pg_net → `points-sms` edge function → Twilio Messaging), then removed it at the user's request (`20261103140000_remove_points_sms`; the edge function was never deployed and is deleted from the repo).
- Why: Twilio Verify can only send OTP codes; Twilio sells no SMS-capable Malaysian numbers (Mobile/Toll-free greyed out for SMS); an overseas (US, $1.15/mo) number works but costs **US$0.3389 per SMS** to Malaysia. Malaysian SMS must start with "RM 0.00", include the brand, and contain no links/phone numbers.
- If it comes back: a local Malaysian SMS gateway or WhatsApp utility templates are the cheaper routes. `award_points_on_confirm()` still tags its credit with `app.tc_points_ctx = 'booking'`, so a trigger can tell booking credits from admin edits and check-in ('checkin').
- SMS is used only for login/register/reset codes (Twilio Verify).

## Workstream AH — Multi-member bookings, PDF itinerary import + meals, deposit/balance payments (2026-11-11) — SHIPPED

All pushed through `a43bc2d`; admin site deployed after each change; customer site auto-deployed.

### Admin Add Booking: several members at once (`1a58a0d`)
- Member picker is a checkbox list (ticks survive searching) with removable name chips. Creates **one booking per ticked member** (same trip/option/date/pax/status), so each member gets their own record and 5% points. Travellers count is per booking.
- Hit `new row violates row-level security policy for table "bookings"` — there was no admin/staff INSERT policy (bookings' RLS policies are dashboard-created, not in the repo). Fixed by `20261111120000_bookings_admin_insert` (`for insert to authenticated with check (is_admin_or_staff())`), applied.

### Trip editor: Import itinerary from PDF + per-day meals (`1a58a0d`)
- "📄 Import from PDF" next to "+ Add Day": pdf.js 4.10.38 (lazy `import()` from jsdelivr) → lines grouped by baseline → `parseItineraryLines()` (between `// ITIN-PARSER-START/END` in `admin.html`, testable in Node). Finds "Day 1 / DAY 01 / D1: / 第一天 / Hari 1" runs (a fresh Day 1 starts a new run; longest/most-text run wins, so summary tables are skipped), drops repeated headers/footers + page numbers, re-flows wrapped lines.
- Meals: `Meals: B/L/D`, `(B/L/D)`, `BLD`, `【早/午/晚】`, `早餐：酒店内 午餐：自理`, `Breakfast: Hotel / Lunch: X`, `Sarapan / Makan tengah hari / Makan malam`; X/Nil/自理/own expense = not included; leftover words become the note.
- Fills the day rows of whichever option the "Day-by-Day Itinerary" dropdown targets (asks before replacing). Text PDFs only — scans show an error. Only tested on synthetic text, **not yet on a real brochure PDF**.
- Day data: `itinerary_days[].meals` = `['B','L','D']`, `meals_note` (English only, not translated). `trip.html` shows a 🍽 line per day; meal names localised via a local `MEAL_NAMES` table (i18n.js deliberately not touched at the time — it carried the then on-hold travel-map edits, since shipped as the passport in Workstream AI).

### Bookings: deposit when booking, balance 3 months before departure (`61a5b58` → `13febe5`, `a43bc2d`)
- First built with an automatic deposit (trip `deposit_per_pax`, else 30%) — the user then asked to **type the deposit received per booking** instead. Current behaviour (`20261111160000_booking_deposit_manual`, applied; supersedes the calc in `20261111140000`):
  - `bookings.deposit_amount` = deposit received, typed by admin/staff; blank = not received. `booking_payment_plan` BEFORE INSERT/UPDATE trigger stamps `deposit_paid_at`, sets `balance_due_date = departure_date − 3 months` (follows departure changes unless admin edited the date), and resets all payment fields for non-admin/staff callers.
  - `balance_paid_at` via the "Balance received (paid in full)" tick.
  - `trips.deposit_per_pax` still exists but is unused.
- Admin: Payment section in both booking modals (Update on Bookings page, Edit in member modal); Payment column on Bookings + dashboard Recent Bookings; dashboard "Deposits Received" card (admin only, with balance still to collect).
- Members: trip page + dashboard booking form say "pay a deposit to confirm, balance due by <date>" (no amount); departing within 3 months → full payment when booking. My Bookings shows received deposit / balance / overdue / paid in full (en/zh/ms, local `PAY_TXT` tables).
- Payment itself is offline — the site only records it.

### Points not added after confirming (`a43bc2d`)
- `award_points_on_confirm()` was fine. Cause: member modal loaded `reward_points` once; confirming a booking from inside it credited points, then "Save All Changes" wrote the stale number back. Now `refreshMemberPoints()` reloads after booking save/delete, and `saveMember()` only sends `reward_points` if the admin changed the field. Points already lost were **not** restored — the user was given a SQL query comparing balances with `sum(points_earned)`.

### Notes
- At the time, `dashboard.html` / `i18n.js` / `sw-customer.js` carried uncommitted **travel-map** work (on hold; shipped 2026-11-30 as the Travel Passport, Workstream AI). Commits here staged only the payment hunks of `dashboard.html` (`git apply --cached --unidiff-zero` with filtered `git diff -U0` hunks).
- Production deploys of the admin site need the user's go-ahead each time (blocked once without it).

## Workstream AI — Member Travel Passport + Trip Albums (2026-11-30) — SHIPPED

Commit `256bd88` (pushed; customer site live), admin site deployed, migration `20261130140000_trip_photos` applied by the user (table + RLS verified via REST; the private bucket can't be checked as anon — if the first real upload fails with a storage error, run `select id, public from storage.buckets where id = 'trip-photos';` → expect one row, `public = false`).

History: a dashboard **world map** ("My Travel Map", built 2026-11-02, held uncommitted) was replaced by a passport book at the user's request; `world-map.js` was deleted and never committed. An admin per-trip "Countries" picker was built and then **undone** at the user's request — countries still come only from trip titles.

### Member dashboard — Travel Passport (`dashboard.html`, Overview, replaces the map card)
- Flip book: **cover** (navy, gold foil, "PASSPORT · Travel Memories") → **holder page** (initials photo, surname/given names, passport no. `TC` + referral code, member since, country count, signature, MRZ lines) → **visa pages** (4 stamps each, at least 2 pages) → **back cover** (tap = close). Turn pages by tapping right/left side, swiping, ‹ › buttons or arrow keys; CSS 3D `rotateY` around the left edge (`ppGo()`), several pages turn one after another.
- **One stamp per trip (departure) × country** — user's choice. A member who did Kansai and Hokkaido gets two Japan stamps. Stamp = "✈ ARRIVED", up to 2 cities + "+N", country tag, **that booking's departure date**; ink colour/shape from the country, tilt from the stamp key. Counter = distinct countries.
- Visited = `completed`, or `confirmed` with departure date ≤ today (MYT). Confirmed future trips = faint dashed **Upcoming** stamp (not clickable). Pending/cancelled = nothing.
- Tapping a stamp or the **"Click to view ›"** label under it opens the **album** popup: country, all cities of that trip, date, photo count, the departure's photos in a grid → full-screen viewer (arrows/Esc). Empty album: "Your trip photos will appear here once our team uploads them."
- New stamp since last visit (localStorage `tc_pp_seen_v2_<uid>`, keyed `trip_id|date|country`): toast "✨ New passport stamp: Biei, Japan!", the book flips to that page, the stamp thumps in.
- Bookings now load `trips(title, duration_days, itinerary_days, packages)` (≤ ~16 KB per trip) for the cities. `loadTripAlbums()` reads `trip_photos` (RLS limits it to the member's departures) and signs URLs for 6 h.
- i18n: `dash.pp_*` keys in en/zh/ms (the never-shipped `dash.map_*` keys were removed). `sw-customer.js` cache v16 with `trip-countries.js` in the shell.

### Countries + cities (`trip-countries.js`, new file at repo root)
- `TC_tripCountries(title)` — keyword rules on the trip **title** (Chinese + English; multi-country tours like BALKANS / CENTRAL EUROPE / CAUCASUS map to their route; a "KUCHING–X CHARTER" never counts as Malaysia). 90 of 92 live trips recognised; ROYAL and DISNEY (cruises) aren't.
- `TC_tripCities(text, countries)` — `CITY_DATA` list (~400 cities, `"English|中文|ALIAS"` per country) matched against the itinerary **day titles** (booked package first, else all) then the title, in order of appearance; tolerates the doubled words from PDF import ("OSAKAOSAKA"). **Kuala Lumpur is deliberately excluded** (departure city). Only cities of the trip's countries count. ~78 of 92 trips get cities; the rest show the country alone (cruises; ENGLAND, GREECE, VIETNAM, MALDIVES… — they have no day rows). Fix a missing city by adding it to `CITY_DATA`, or by adding day rows to the trip.

### Admin — Trip Albums page (`admin/admin.html`, sidebar under Trips)
- Departures table = distinct (trip, departure date) from **confirmed/completed** bookings (plus any departure that already has photos): trip, date, member count (names on hover), photo count. Search + Past / Upcoming / All.
- Album popup: who it's shared with, click-or-drop upload box, grid with caption (saves on change), ◀ ▶ reorder (renumbers `sort_order`), Delete (`confirm()` — native dialog). Uploads are decoded in the browser and saved as two JPEGs: full ≤ 2000px (q 0.85) + thumb ≤ 480px (q 0.8) → `trip-photos/{trip_id}/{date}/{uuid}.jpg` and `_t.jpg`.
- `loadBookings()` now also selects `trip_id` from `bookings` (merged with `get_admin_bookings`).

### Database (`supabase/migrations/20261130140000_trip_photos.sql`)
- `trip_photos(id, trip_id → trips on delete cascade, departure_date date, path, thumb_path, caption, sort_order, created_at)`.
- RLS: `is_admin_or_staff()` all; members **select** only where they have a confirmed/completed booking with the same `trip_id` + `departure_date`.
- **Private** bucket `trip-photos` (10 MB, jpeg/png/webp). Storage policies: staff all; members read an object only if it is the `path`/`thumb_path` of a `trip_photos` row they can see.
- Deleting a trip cascades the rows but leaves the files in storage.

### Notes
- Local previews: `dashboard.__preview.html` (gitignored) = real dashboard with a mocked member, real itineraries and sample albums, served on the Tailscale IP. **Never leave an `admin/*.__preview.html` in `admin/` when deploying** — `netlify deploy --dir=admin` uploads it regardless of `.gitignore` (one was removed just before this deploy).
- Not yet exercised live: a real upload on the production admin, and a member seeing real photos.

## Task checklist

- [x] Open all 6 pages in a real browser, confirm logo renders correctly (sizing/placement) — done 2026-07-26 at desktop size.
- [x] `git init` + first commit — done 2026-07-26.
- [x] Create GitHub repo, push — done, `eren010-ec/the-travel-chapter`.
- [x] Confirm the customer site (repo root) is connected to Netlify and auto-deploying from `main` — confirmed 2026-08-04, site `thetravelchapter`, auto-deploys within ~30s of push.
- [x] Second Netlify site for `admin/` — exists (`quietmeridian-4471`, confirmed 2026-08-04) but **is not git-linked**; it's a manual-CLI-deploy-only site. See Workstream F for the exact `netlify deploy` command needed after every admin-file change.
- [x] Redeploy the `admin-users` edge function (`supabase functions deploy admin-users`) — done 2026-08-12, `ALLOWED_ORIGINS` included `thetravelchapter.com.my`/`www` on the live function. See Workstream J for the CLI-login-via-token workaround used. **Stale as of 2026-08-13** — that domain was wrong (see Workstream Q); the code now points at `thetravelchapter.my` but the live function hasn't been redeployed with the fix yet.
- [ ] Do a real install test on an Android phone (Chrome install prompt) and an iPhone ("Add to Home Screen") against both deployed HTTPS URLs — confirm the customer app and the admin app install as distinct home-screen apps with correct icons/names, and that offline app-shell loading works.
- [ ] Update any bookmarks/docs that pointed at the old `admin.html` / `admin-login.html` / `admin-cms.html` root-level URLs — the only working admin URL going forward is the new separate site.
- [ ] (Optional) `SET search_path = public` on the 3 flagged functions.
- [ ] (Optional) Enable leaked-password protection in Supabase Auth dashboard settings.
- [ ] (Optional, future) If a real native Android `.apk` is wanted later: wrap with Capacitor — requires installing Java JDK + Android SDK command-line tools on a build machine first.
- [ ] (Optional, future) If a real iOS app is wanted later: needs a Mac with Xcode (and an Apple Developer account to install on a physical device or ship to the App Store) — cannot be done from this Windows machine.
- [x] ~~Update `admin-cms.html`'s Destinations tab form to include `chapter_title` / `dateline` / `story` fields~~ — moot, Workstream G (2026-08-06) reverted the destinations grid back to plain `name`/`region`/`image`/`emoji`/`gradient` fields, which the CMS form already supports.
- [x] **Remove the membership-tier system entirely; replace with the `reward_points` balance (user request, 2026-08-27).** DONE and SHIPPED — see Workstream U. Both migrations applied to production + verified; `4029eae` pushed; customer + admin sites live. Trip gate dropped (all trips bookable; `trips.min_tier` kept unused); `tier_points`→`reward_points` 1:1 then zeroed; booking auto-award now credits `reward_points`; homepage "Membership" section → "Rewards"; dashboard "Membership" page → "Points".
- [ ] Follow-up (cosmetic): dead CSS left behind by the tier removal — `.tier-badge`/`.tier-cards`/`.tier-card` in `dashboard.html`, `.tier-selector`/`.tier-opt` in `admin/admin.html`. Harmless; `.tier-card`/`.tier-perks` in `index.html` are still IN USE by the new Rewards section. Prune the dead ones in a future hygiene pass if desired.
- [ ] Follow-up: the `cms_content` rows `section='membership'` and (once created) `section='free_gifts'` — the `membership` row is now orphaned (nothing reads it). Safe to leave or delete.
- [ ] Referral checkout flow is still manual/admin-recorded — there's no customer-facing "enter a referral code at booking" field (matches the existing vouchers pattern, which also has no checkout-time redemption UI). If that's wanted, it needs a new field in `dashboard.html`'s booking modal plus admin-side matching logic.
- [ ] Netlify CLI login state persists in `%APPDATA%\netlify` per machine — but sessions have run on **at least two different Windows machines**, and there are two Netlify accounts (`aaronchai1997@gmail.com` = right one, owns both sites; `a1.thetravelchapter@gmail.com` = only placeholder sites). If `netlify status` shows logged out or lists sites like `bola-bola-live`/`orvixhr`, `netlify logout` then `netlify login` as `aaronchai1997@gmail.com` (retry once if the browser-approval times out).
- [ ] If admin.html/admin-cms.html/admin-login.html change again, remember the deploy command is `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b` — a plain `git push` will not update the live admin site (see Workstream F).
- [ ] (Optional) `admin-cms.html`'s Hero "Featured Card" fields are now dead on the live site (Workstream H, 2026-08-06) — either hide/relabel them so editors aren't confused, or add back a fallback path for when the trips table has zero active rows.
- [ ] (Optional) `admin-cms.html`'s "Membership Tiers" form (icon/name/points/CTA/featured/perks per tier) is now also dead on the live site (Workstream N, 2026-08-12) — the homepage tiers grid was switched to static trilingual i18n content instead of CMS data. Section Header fields in the same tab still work. Same fix options as the Hero fields above: hide/relabel, or wire the homepage back to CMS data (loses trilingual coverage).
- [x] **Twilio SMS OTP — DONE and verified live (2026-08-12).** Switched to Twilio Verify (Malaysia local numbers don't support SMS via self-serve — see Workstream I's 2026-08-12 update), Verify Service created, Supabase Phone provider configured, phone-first register flow tested end-to-end with a real Malaysian number. `login.html`/`i18n.js` also updated so phone fields pre-fill `+60`. Committed as `06683c3`, not yet pushed.
- [x] **`git push origin main`** — the push-protection block was resolved (Twilio SID redacted, see Workstream J) and the backlog through `73086c1` was pushed live 2026-08-12, with the user's go-ahead. **Correction, same day:** the assumption that this auto-deploys within ~30s turned out to be wrong for this session — see the credit-exhaustion note below. `git push` itself worked fine; Netlify just silently skipped building it.
- [x] ~~Netlify production deploys are fully paused (customer site, discovered 2026-08-12) — the team's billing-cycle deploy credits are exhausted.~~ **Resolved 2026-08-26 (Workstream R)** — credit reset, customer site rebuilt and live at `b0744c2` via `netlify api createSiteBuild`. (Historical detail kept below for context.) Confirmed via Netlify dashboard (`app.netlify.com/projects/thetravelchapter/deploys`): every deploy attempt since `98bfb90` (2026-08-06!) showed status "Skipped — Skipped due to account credit usage exceeded", including all 3 pushes from that day (`73086c1`, `ff6ecfa`, `d07de4f`). The live customer site was stuck on the 2026-08-06 build for 20 days despite every `git push` succeeding at the git level — this blocked **both** deploy paths (git-triggered auto-deploy AND manual `netlify deploy` CLI), not just the admin one.
- [x] New commit `06683c3` (Twilio Verify + `+60` prefill, Workstream I) and the Workstream K changes (registration email field, admin phone/email visibility) — pushed and now live as of the 2026-08-26 rebuild (Workstream R).
- [x] `admin-users` edge function redeployed with the corrected `thetravelchapter.my`/`www` `ALLOWED_ORIGINS` — done 2026-08-13 (Workstream Q).
- [x] Redeploy `admin/` to the admin Netlify site (`netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b`) so its corrected cross-links (Workstream Q) go live — **done 2026-08-26 (Workstream R)**, `Deploy is live!`.
- [x] ~~Confirm whether `www.thetravelchapter.com.my` is actually live~~ — moot, see Workstream Q: `.com.my` was the wrong domain entirely, corrected to `thetravelchapter.my` (both apex and `www`).
- [x] **4 dead `admin-cms.html` fields — fixed 2026-08-13 (Workstream P).** Hero secondary CTA and CTA Banner secondary CTA now wired up and rendering real saved content; Navbar brand-name text now actually reads `d.logo`; Navbar nav-links array editor removed (replaced with an explanatory note — nav is intentionally static/trilingual, not CMS-editable). Verified locally via hard reload + DOM inspection. Not yet pushed.
- [x] **Member's registration email edit UI — fixed 2026-08-13 (Workstream P).** Added an Email field to `dashboard.html`'s My Profile page, and a separate "Contact Email" field (`#mm-contact-email`, distinct from the login-email `#mm-email`) to `admin/admin.html`'s member-edit modal. Not verified live (no test login credentials this session) — verified by code review, follows the exact pattern of the adjacent working fields. Not yet pushed.
- [x] **`storage.trip-images` public-listing finding — fixed 2026-08-13 (Workstream P).** Confirmed nothing in the app relies on bucket listing, then dropped the `public read trip images` SELECT policy directly on production via SQL Editor (confirmed 4→3 policies, admin/staff policies untouched). This was a live DB change, already in effect — not gated by the pending git push.
- [x] **Workstream V (2026-09-02) — SHIPPED.** Marketing pages split (`trips.html`/`about.html`/`contact.html`), working contact form → `contact_messages` + admin Messages tab, trips search/month/destination/category filter, free-gifts points-range filter, About left-side CMS slideshow, editable header FB/IG links, full SEO baseline (meta/OG/JSON-LD + `robots.txt` + `sitemap.xml`). Commit `6b6464c`, both sites live. Migrations `20260902000000` + `20260902010000` applied to prod (contact_messages INSERT policy needed a manual follow-up `create policy … with check (true)`).
- [ ] Follow-up (content, no code): real FB/IG URLs in CMS → Navigation → Header Social Links (placeholder handles live now, also in homepage JSON-LD); About slideshow photos; Free Gifts items + Points values; Category/Region on trips.
- [ ] Follow-up (optional): dedicated 1200×630 social-share image (OG currently uses `the-travel-chapter-logo.jpg`); per-page meta-description fields in the CMS if editors want to control SEO copy.
- [ ] Note for next admin deploy: Netlify CLI was mis-logged-in again this session — used `netlify deploy --prod --dir=admin --site c5f73ef7-2043-4f04-8611-702f5a4e773b --auth <PAT> --no-build` (the `--no-build` matters; plain deploy 403s on "fetching extensions"). UI drag-and-drop of `admin/` also works.
- [x] **Workstream W (2026-09-03) — SHIPPED.** New `trip.html` detail page; trip cards get "Details" + WhatsApp buttons + a location row + "Price TBA" for title-only trips; home cards unified with the Trips page (fake trips → shimmer skeletons, modal removed); home hero stripped of the trip-picture + stats and given an editable CMS background photo; logo + desktop nav text enlarged; **mobile hamburger navbar** (dropdown nav links + language-picker dropdown + Login|Register button row) on all 6 customer pages; admin trip editor + **notification bell/chime** + WhatsApp CMS field + hero Background-Photo CMS field. Commits `cf47db2` + `4ada99d`, both sites live. No DB migrations. Admin deploy this time ran fine **without** `--no-build` (`NETLIFY_AUTH_TOKEN=<PAT>` env var, `netlify deploy --prod --dir=admin --site c5f73ef7-…`).
- [x] **Workstream W follow-ups (2026-09-03) — SHIPPED.** `64e3b7d` admin TBA save fix (`|| 0` on blank Duration/Price/Max Pax); `7bd9105` footer email/phone from CMS `contact` (all 6 pages, sw v13); `4a28d2e` admin Trips Status/Destination/Category/TBA filters + Clear; `f731d3b` chime cadence 60s → 10s; `2302023` bell sound now `admin/notification-bell.mp3` (user-provided, sw-admin v3); `97ce00a` contact form Phone field beside Email. All pushed; customer auto-deployed; one admin deploy (`6a993ecd…`) shipped the four admin commits, all verified live.
- [ ] Follow-up (content/verification, no code): WhatsApp number in CMS → Contact; hero background photo in CMS → Hero; real-device check of the new mobile navbar (sandbox couldn't emulate a phone viewport); Description/Itinerary per trip in the Trips editor.
- [x] **Workstream X (2026-09-04) — SHIPPED 2026-09-07**, commit `a6b5ba6` (bundled with Workstream Y). Home trips grid capped at 6 + "More Trips" → `trips.html`; new standalone `hotels.html` (cover photo + Enquiry + WhatsApp CTA); "Hotels" nav/footer link on all 6 customer pages; `sitemap.xml` + `sw-customer.js` v14. Customer site auto-deployed; live and verified.
- [ ] Follow-up (optional): build an `admin/admin-cms.html` "Hotels" section so the cover photo / heading / subtext are editable without SQL (currently `hotels.html` reads `cms_content` `section='hotels'` but nothing writes it).
- [x] **Workstream Y (2026-09-07) — SHIPPED**, commit `a6b5ba6`. Members land on `index.html` after login; new `initNavAuth()` in `i18n.js` swaps the navbar Login/Register cluster for a single Profile button when signed in (`nav.profile`/`nav.logout`); `dashboard.html` mobile off-canvas drawer + hamburger topbar + "Back to Home" nav item (`dash.back_home`); `dashboard.html` "Browse Trips" filter/search bar (search + month + region + category + clear). Both sites live (admin re-synced via CLI). Real-phone check of the drawer + Profile-button swap still pending.
- [x] **Workstream Z (2026-10-19) — SHIPPED.** Bright-blue redesign from the user's mockups (`theme.css`, `collections.js`, panorama hero, search card, circles/tiles/packages/services, 4-tab floating bottom bar, phone layouts) + admin Home Page Layout panel / Hero `hero_photo` field. Commits `8b34760` + `9ddc146`, both sites live.
- [ ] Follow-up (content): try the admin **Home Page Layout** panel for real (first save creates the `home` row — the upsert path wasn't exercised against the live DB); optionally upload a new cover photo in Hero Banner (empty = panorama).
- [ ] Follow-up (optional): add `departure_dates` to trips so the Month/Year search actually narrows results; the Travellers field is cosmetic until trips carry a group size.
- [ ] Follow-up (optional): other pages still show the round emblem + `THE TRAVEL CHAPTER` text in the navbar (horizontal logo is home-only); `free-gifts.html` footer shows its hard-coded "since 2012 … Kuala Lumpur" tagline instead of the CMS footer text; About page's dark-green placeholder box is old content.
- [ ] Follow-up (optional): admin site itself still uses the old cream/gold look — only the customer site was redesigned.
- [x] **Workstream AA (2026-10-20) — SHIPPED.** Multiple duration/price options + departures with times per trip; bookings record option + time. Commit `b93911c`, migration `20261020120000` applied, both sites live.
- [ ] Follow-up (verification): run the Workstream AA end-to-end check on the live sites (admin trip with 2+ options and timed departures → trip page → member booking → admin Bookings).
- [ ] Follow-up (optional): past departures are still listed/bookable (true before AA too); `dashboard.__preview.html` was not updated.
- [x] **Workstream AB (2026-10-20) — committed `c5067b8`, admin deployed, migration `20261020140000` applied.** Trip detail page redesign + admin Trip Page Content editor.
- [x] **Push `main`** — done; everything through `11a023e` is pushed (2026-10-20).
- [x] **Workstream AC (2026-10-20) — SHIPPED.** Departures linked to options with per-date prices; per-option itinerary + brochure PDF; 60 trips synced from EUUS B2B.
- [ ] **Workstream AD (2026-10-21) — PARTLY DONE.** Descriptions on all 87 trips; AI highlight images on 54. Remaining 33 trips need images (ChatGPT daily limit hit) — see Workstream AD options.
- [x] **Workstream AE (2026-10-21) — SHIPPED.** 5 Kuching charter trips, 10 Shopee products, Free Gifts details popup. Follow-up: charter trips need day-by-day + highlights; decide on the CNY2027 KL sheet.
- [ ] Follow-up (decision): detach EUUS-branded brochure PDFs if supplier branding shouldn't reach customers (see Workstream AC open items).
- [ ] Follow-up (optional): admin editor for an option's day-by-day / PDF (currently only preserved on save, not editable).
- [ ] Follow-up (verification): fill one trip's new content in the admin (gallery, days, highlights, hotels, map) and check it on the live trip page, desktop + phone; test Book Now → login → dashboard pre-filled booking.
- [ ] Follow-up (optional): per-trip reviews/rating if the user wants them (needs a real reviews table + admin moderation — not faked).
- [x] **Workstream AF (2026-10-22 → 23) — SHIPPED.** Trip content in 中文 + BM (`trips.i18n`, admin fields); members can't request points gifts above available points.
- [x] **Workstream AG (2026-11-02) — SHIPPED.** Confirmed bookings earn 5% of the total as points; deducted on cancel/delete. Forgot-password error messages + used-code retry fix. Pushed through `b1cd14f`, admin site deployed.
- [ ] Follow-up (verification): confirm, cancel and delete a test booking in admin and check the member's points move +5% / back.
- [x] Forgot-password "Resend code" now has the same 30s cooldown as register (per-link timers in `startResendCooldown(linkId)`), 2026-11-03.
- [ ] Follow-up (optional): Twilio Verify Voice channel as a backup if SMS keeps getting filtered.
- [x] Dashboard Overview "Points Summary" card no longer shows the 5% earn-rate line (commit `9b89c29`, `dashboard.html` only), 2026-11-02.
- [x] **Workstream AH (2026-11-11) — SHIPPED.** Multi-member Add Booking (+ bookings admin INSERT policy), PDF itinerary import + per-day meals, manual deposit / balance-due-3-months payments, dashboard deposits card, member-modal points overwrite fix. Pushed through `a43bc2d`; migrations `20261111120000`, `20261111140000`, `20261111160000` applied.
- [ ] Follow-up (verification): import a real itinerary PDF; add a multi-member booking; enter a deposit and tick balance received; confirm a booking from the member modal and check points.
- [ ] Follow-up (data): compare members' `reward_points` with `sum(points_earned)` and top up anyone who lost booking points to the old member-modal overwrite.
- [x] **Workstream AI (2026-11-30) — SHIPPED.** Member Travel Passport (flip book, one stamp per trip × country with cities + departure date, upcoming stamps, per-departure photo albums) + admin Trip Albums upload page. Commit `256bd88` pushed, admin deployed, migration `20261130140000_trip_photos` applied. World map and the admin "Countries" picker were dropped.
- [ ] Follow-up (verification): upload a real album in admin → Trip Albums, then log in as a member on that departure and open the stamp. If the upload fails with a storage error, check the `trip-photos` bucket exists (query in Workstream AI).
- [ ] Follow-up (optional): add day-by-day rows to trips without them (ENGLAND, GREECE, VIETNAM, MALDIVES…) so their stamps show cities; ROYAL / DISNEY cruises have no country and get no stamp.
- [ ] Follow-up (optional): deleting a trip leaves its album files in the `trip-photos` bucket (rows cascade, files don't).
