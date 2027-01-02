# 0002. Build SpaceDeck on AWS Amplify Gen 3, with `production` as the only cloud environment

**Status:** accepted · **Date:** 2027-01-01 · **Decided by:** Jose

## Context

SpaceDeck is an entry to a competition that requires an Amplify front end on the Amplify free tier,
live at a public URL until judging ends ([hackathon.md](../hackathon.md)). The PRD names a stack in its
section 2. On 2027-01-01 that section was checked against the references of the `aws-amplify` skill
(v3) and against the [Amplify pricing page](https://aws.amazon.com/amplify/pricing/).

What those two sources say about the free plan, called Basic, decides most of what follows:

| Allowance on Basic, per month | Amount | When it runs out |
|---|---|---|
| Compute, builds and server rendering together | 5 vCPU-hours | Builds and server rendering pause until the next month |
| Backend compute (database, Data API, sign-in) | 100 BCU-hours for each backend | The backend is paused until the first of the next month (UTC) |
| Database storage | 1 GB for each backend | The backend is paused until a branch is deleted or the plan is upgraded |
| Environments for each app | 2 | |

- A backend that is awake uses at least 0.5 BCU. It goes to sleep after 5 minutes without traffic, and
  the next request wakes it.
- A backend with no use for 7 days is paused. It keeps its data and serves nothing until someone runs
  `aws amplifygen3 backend resume`.
- The backend has no scheduled jobs.
- Amazon Bedrock is billed apart from the plan, at its own rates.
- Every deployment gets a public URL, so a route that calls Bedrock can be called by anyone.

A pause during the Judging Period fails the competition's ship gate.

## Decision

1. **Platform.** Amplify Gen 3 (`aws amplifygen3`) on the Basic plan, in a dedicated AWS account, Region
   `us-east-2`. Hosting, database, Data API and sign-in come from it. The project stays on Basic, and
   usage is read after the first production deployment.
2. **Front end.** Next.js with the App Router and TypeScript, on a version the Amplify adapter supports
   (15.5.15 or later on 15, or 16.2 or later), with Tailwind CSS and `lucide-react`. Node.js 22.12 or later.
3. **Database.** Managed PostgreSQL 17. The schema changes only through files in `migrations/`. Tables
   live in `public`. The extensions `vector` and `pg_trgm` are created in the `extensions` schema. Each
   table's migration also grants access, enables row level security and adds its policies.
4. **API and access.** The PostgREST-compatible Data API, with row level security for the `anon` and
   `authenticated` roles. Policies compare `user_id` with `(select auth.uid())`. `auth.uid()` returns
   `text`, so `user_id` is `text`.
5. **Sign-in.** The backend's own sign-in at `/auth`, with email and password, used through the backend
   SDK (`@aws-amplifygen3/backend-client-js`). The PRD first called it Better Auth; the skill does not
   name the library behind it, and the code does not depend on it.
6. **AI.** Amazon Bedrock through Amplify's integration (`integration connect bedrock`), called only
   from server code. Routes that call Bedrock are rate limited.
7. **Environments.** Development runs on the local stack with Docker (`aws amplifygen3 local run`). No
   preview environment is kept in AWS; only `production` runs in the cloud. One exception: the first
   schema is deployed once to `preview` to check it, and that environment's branch is deleted right
   after.
8. **Staying live.** `/api/health` runs `SELECT 1` against PostgreSQL. A scheduled GitHub Actions
   workflow in this repository requests it every 3 days. A failed run is reported by GitHub's email
   notification.

## Alternatives discarded

- **Amplify Gen 2:** its data layer is AppSync over DynamoDB, and the hybrid search needs PostgreSQL
  with `vector` and `pg_trgm`.
- **Preview environments in the cloud:** their builds and server rendering draw on the same 5
  vCPU-hours as `production`, and their database on the same backend's BCU-hours.
- **Frequent health pings:** a ping every 5 minutes keeps the backend awake all month, which at 0.5 BCU
  is about 372 BCU-hours against an allowance of 100. A ping every 3 days costs minutes and still
  prevents the 7-day pause.
- **A paid plan** (Pro, $20 a month), from the start or once an allowance runs out: the competition
  asks for the free tier.

## Consequences

The Amplify cost is $0 a month, and Bedrock is the only metered cost to report in the README and the
article.

What is paid:

- **After the first schema, migrations reach `production` without a checked preview deployment.** The
  Amplify skill advises one each time, because a web rollback does not roll back the database. Later
  migrations are checked on the local stack instead, and every migration stays backward compatible.
- **A paused backend comes back only when someone runs `aws amplifygen3 backend resume`.** The
  workflow's failure email is the signal to do it.
- **An allowance that runs out during the Judging Period stops the application until the next month**,
  because the project does not upgrade.
- **Every production deployment spends build time from the 5 vCPU-hours** that also serve the site.
  Deployments to `production` are few and deliberate, and usage is read after the first one.
- **Allowances restart on the first of each month (UTC).** The Judging Period spans two months.

Left to decide:

- The Bedrock models for the summary and for embeddings. The embedding model fixes the dimension of
  `bookmarks.embedding`.
- The rate limit's mechanism, which must not lock out the competition's AI scoring system.

Not verified yet:

- Whether the local stack's PostgreSQL image has `vector` and `pg_trgm`. Checked at the scaffold with
  `aws amplifygen3 local db query "select name from pg_available_extensions order by name"`.
- Whether a request to `/api/health` counts as use for the 7-day pause. Checked after the first
  deployment: `Last used` in `aws amplifygen3 app get` must move after a ping.
- How sleeping after 5 minutes (pricing page) fits with the skill's statement that a branch's database
  does not pause by itself when idle. Measured after the first deployment with `BCU-hours this month`
  in `aws amplifygen3 app get`.
- The allowances were read on 2027-01-01 and AWS can change them. The pricing page is the source.
