# Practice Schedule

A single-page PWA we run on our phones during football practice. It shows the
day's schedule (pulled live from a published Google Sheet tab as CSV),
highlights the current period, auto-sizes all cells to the largest uniform
font that still fits, and beeps/vibrates/flashes when each period ends.

**Live URL:** https://www.luhrsenlounge.net/football/practice-schedule/index.html

## Deploying

The app is plain static files served from the AWS EC2 box behind
`luhrsenlounge.net` (the same host `practice.luhrsenlounge.net` resolves to,
`35.82.206.114` as of July 2026). The live folder is a clone of this repo
(public, so it pulls over HTTPS with no credentials), which makes a deploy:

```sh
# 1. Bump CACHE in service-worker.js, commit, push (see rules below)
# 2. On the server (or via ssh from a machine with the key):
ssh <USER>@practice.luhrsenlounge.net \
    'git -C <DOCROOT>/football/practice-schedule pull --ff-only'
```

Fill in `<USER>` and `<DOCROOT>` once and record them here. If you've
forgotten the docroot, ssh in and check the web server config
(`grep -ri "football" /etc/httpd /etc/nginx /etc/apache2 2>/dev/null` or look
under `/var/www`). The SSH key for the box is NOT on every machine — only
deploy from a machine that can log in. The server blocks public access to
`.git/` (returns 403) — if that ever regresses, re-add a deny rule in the
web server config.

Verify a deploy from anywhere — and check the Cloudflare cache status, not
just the content:

```sh
curl -s -D - https://www.luhrsenlounge.net/football/practice-schedule/service-worker.js \
  | grep -e "cf-cache-status" -e "practice-v"
# must show the CACHE version you just pushed; if cf-cache-status is HIT
# with the OLD version, purge the URL in the Cloudflare dashboard
# (Caching -> Configuration -> Custom Purge) or phones will never update.
```

### Rules that keep deploys from going sideways

1. **Bump `CACHE` in `service-worker.js` on every deploy** (e.g. `practice-v3`
   → `practice-v4`). Installed phones serve the app cache-first keyed on that
   string; without a bump they keep the old version forever. If you only
   remember one rule, remember this one.
2. **This repo is the source of truth — never hand-edit files on the server.**
   That happened before and the live copy drifted ahead of git (layout fixes,
   manifest paths, icons) until it was reconciled on 2026-07-28. Hand edits
   will now make `git pull` complain on the server; resolve by committing the
   change here and running `git reset --hard origin/main` there.
3. **Commit and push before you deploy** — the server pulls from GitHub, so
   only pushed commits can go live.
4. **Don't deploy while coaches are mid-practice.** An open app can't break,
   but the service worker uses `skipWaiting()`, so any phone that re-opens
   the app gets the new version immediately. Deploy after practice and smoke
   test on your own phone before the next one.
5. **Cloudflare edge-caches `.js` for ~4 hours** (bit us 2026-07-29: origin
   had the new service worker, the edge kept serving the old one, phones saw
   "no update"). Until a permanent bypass exists, purge the service-worker
   URL after every deploy. Permanent fix, on the origin Apache config:
   `<Files "service-worker.js"> Header set Cache-Control "no-cache" </Files>`
   (or a Cloudflare Cache Rule bypassing that path).

### How phones pick up a deploy

On the next open, the browser refetches `service-worker.js` in the background;
seeing the new `CACHE` string, it installs the new version, which takes over
on the following open. So: open the app twice (or force-quit and reopen) and
the update is live. The ↻ Refresh button only refetches the *schedule data*,
not the app itself.

## Schedule data

The table content comes from a published Google Sheet (see `SHEET_CSV_URL` in
`index.html` — file id `10gnR_...efM`, tab `JV`, gviz CSV export). Columns by
position: Start | End | Minutes | Period | Details; first row is skipped as
the header. Edit the sheet and hit ↻ Refresh (or pull down) on the phone —
no deploy needed for schedule changes.

## Local preview

```sh
python3 -m http.server 8000
# then open http://localhost:8000/index.html
```

Service worker and PWA install need HTTPS in production but work on
localhost. Set `DEBUG_TIME` in `index.html` (e.g. `"4:35 PM"`) to preview the
current-period highlight and test the period-end alarm outside practice hours.
