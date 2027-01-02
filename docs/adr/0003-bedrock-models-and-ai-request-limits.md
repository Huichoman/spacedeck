# 0003. Use Nova Micro and Titan Text Embeddings V2, and count AI requests in PostgreSQL

**Status:** accepted · **Date:** 2027-01-01 · **Decided by:** Jose

## Context

[ADR-0002](0002-build-on-amplify-gen-3-production-only.md) left two things open: which Amazon Bedrock
models the application calls, and how the routes that call them are rate limited.

- Every deployment has a public URL, and Bedrock is billed to the account at its own rates. Without a
  limit, anyone can run up the bill.
- Server code keeps no memory between invocations, so a counter held in memory starts again at zero.
- The backend has no scheduled jobs.
- The limits themselves are a product rule and are written once, in [the PRD](../prd.md), section 4.10.
  So is what the search and `/save` do when a limit is reached (sections 4.2 and 4.6).

## Decision

1. **Summary, tags and classification in `/save`:** Amazon Nova Micro, through the US inference profile
   `us.amazon.nova-micro-v1:0`, called from `us-east-2`.
2. **Embeddings:** Amazon Titan Text Embeddings V2, `amazon.titan-embed-text-v2:0`, on demand in
   `us-east-2`, at its default of 1024 dimensions.
3. **Counting.** AI requests are counted in a PostgreSQL table in a schema of its own, which the Data
   API does not serve. Only server code reaches it, through the pool in `lib/database.ts`.
4. **One statement counts and decides.** Each request adds one to its counters and reads the new
   totals in a single statement, before the Bedrock call. Two requests at the same moment cannot both
   take the last place. An hour and a day are fixed UTC windows, not the 60 minutes or 24 hours before
   the request.
5. **A request counts even if the Bedrock call then fails.** The count is never lower than the calls
   that were attempted.
6. **If the count cannot be written or read, the request is treated as over the limit.** Bedrock is not
   called.
7. **The visitor's address** is read from the `CloudFront-Viewer-Address` header, and from
   `x-forwarded-for` when that header is absent. It is stored as a keyed hash, not as the address.
8. **Old counters are deleted by the code that counts**, since nothing runs on a schedule.

## Alternatives discarded

- **A counter in the server's memory:** it starts again with each invocation.
- **A firewall rate rule:** the Basic plan allows no web ACL of one's own, and a blocked request could
  not fall back to the fuzzy search.
- **Another store for the counters** (DynamoDB, a cache service): one more service outside the Amplify
  plan, for a table PostgreSQL already holds.
- **Answering 429 at the limit:** the PRD asks for the search and `/save` to keep working.
- **Amazon Nova Lite** (`us.amazon.nova-lite-v1:0`): the fallback if Nova Micro were not available to
  the account. It is available.

## Consequences

Every AI request costs one database write before it costs a Bedrock call. The daily limit for visitors
without a session caps what anonymous traffic can spend in a day.

What is paid:

- The competition's AI scoring system and its judges share the anonymous limits with every other
  visitor. Once the daily limit is reached they get the fuzzy search, not the semantic one, and links
  saved without a summary.
- Visitors behind one shared address, such as an office network, share one hourly limit.
- A database that is down or paused turns every AI feature off, by rule 6.

Left to decide:

- One Bedrock integration for both models, or one for each, pinned to its model. Pinning gives the
  server code access to those two models only.

Verified on 2027-01-01, with the project's account in `us-east-2`: the inference profile
`us.amazon.nova-micro-v1:0` is `ACTIVE` and answered a Converse call; `amazon.titan-embed-text-v2:0`
is `ACTIVE`, on demand, and returned a vector of 1024 numbers.

Not verified yet:

- That `CloudFront-Viewer-Address` reaches server code on Amplify Gen 3. Checked on the `preview`
  deployment of ADR-0002.
- Which part of `x-forwarded-for` the platform writes itself. A client can send that header, so only
  the platform's own entry can be trusted.
