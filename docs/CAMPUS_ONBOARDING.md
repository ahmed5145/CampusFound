# Adding a campus

One Supabase database holds every campus. Each campus gets its own Vercel project, web address and moderators. Nobody at one campus can see or change another campus's items.

Plan on about 45 minutes once you have the answers in step 0.

## 0. Ask the college first

Their answers can take days, so this is not part of the 45 minutes.

- The building names students use, in the wording students use.
- The office that will own the board, and two people there who will moderate.
- The address students write to when something is wrong with a post.
- Their email domain, such as `example.edu`.

## 1. Write the campus file (10 minutes)

Copy `campuses/example.json` to `campuses/<slug>.json` and fill it in. Git ignores the copy, because this repo is public and the file holds moderators' addresses.

| Field | What it does |
|---|---|
| `slug` | Short id such as `example`. Never change it later. |
| `name` | Shown in the header, the page title and the link preview image. |
| `emailDomain` | Moderators must have an address here. Add `"external": true` to one who does not. |
| `siteUrl` | The address the site will have, starting with `https://`. |
| `moderationContact` | Shown on the About page. |
| `buildings` | The list students pick from. |
| `moderators` | `admin` or `moderator`. Each gets a login. |

The colors and logo are CampusFound's and stay the same everywhere.

## 2. Add it to the database (5 minutes)

`.env.local` must hold the shared Supabase URL and service role key.

```bash
npm run campus:add -- campuses/<slug>.json           # shows what would change
npm run campus:add -- campuses/<slug>.json --apply   # does it
```

This adds the campus, its buildings and its moderators. It also writes `.env.<slug>` with every setting the new site needs and prints a first password for each moderator. The passwords are shown once.

If a login fails partway, fix the cause and run the command again. It only adds what is missing.

## 3. Create the site (10 minutes)

1. In Vercel, add a new project from this repository.
2. Under Environment Variables, import `.env.<slug>`.
3. Deploy, then set the project's domain to match `siteUrl`.

Each campus needs its own `ADMIN_SECRET`. The script makes a new one. Do not copy it from another campus, because a session signed with the same secret would work on both sites.

## 4. Check it (15 minutes)

- The header shows the right college, and the building list is theirs.
- Post an item from a phone, find it in Browse, then open it.
- Sign in as a moderator at `/admin/login` and use Mark returned on that item.
- Open the Luther site and confirm the test item is not there.
- Paste the link into a message and confirm the preview image shows the college's name.

If every page says the request failed, `NEXT_PUBLIC_CAMPUS_SLUG` does not match a campus. The site refuses to guess.

## 5. Hand it over (5 minutes)

Give each moderator their password in person or by phone. There is no self-service password change yet, so change one in Supabase under Authentication if they ask.

## Counting items

```bash
npm run campus:stats -- <slug> --since 2027-01-11
```

It prints items posted and items returned since that date. Posts a moderator took down are listed separately and are not counted.

---

# First install

Only needed for a brand new database.

1. Create a Supabase project and run every file in `db/migrations` in order, `001` to `011`. `010` closes the tables to the public, so do not skip it.
2. Run `db/seeds/001_seed_buildings.sql` for Luther's buildings.
3. Create a storage bucket named `listings`. Make it public, or keep it private and set `SUPABASE_STORAGE_MODE=signed`.
4. Turn on email sign-in under Authentication.
5. Copy `.env.example` to `.env.local` and fill it in.

`vercel.json` runs `/api/cron/expire-listings` once a day at 06:00 UTC. It needs `CRON_SECRET`. To check it by hand:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain/api/cron/expire-listings
```

# Upgrading an existing database to 011

Run `011_isolate_campuses.sql` in the Supabase SQL editor before deploying the code that comes with it. The old code keeps working after the migration, but the new admin login does not work without it.
