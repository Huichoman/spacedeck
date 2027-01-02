# Tool stumbles

Tool and stack errors that already cost time once, with what solves them. **Read before starting, not
when you trip**: before a task, the sections for the tools it touches; before pushing a branch, the ones
for git and the secret scan. An hour lost on a command is cheap the first time and expensive the third,
and some stumbles give no warning locally.

**How to search:** by the **literal symptom** —the error message or what shows on screen—. That is why
each entry starts there and not with the explanation.

**How to write an entry:** only once the problem is solved and verified, under its tool, with three
fields and nothing else: symptom, cause, fix. Without narrating the session it happened in: **each entry
reads on its own and can be taken to another project**. The `log-stumble` skill writes it in this shape.

**What does not go here:** architecture decisions (`docs/adr/`), business rules (specification and
tests), and defects in the project's code, which get fixed, not documented.

---

<!--
## <Tool>

### <The literal symptom: the error message or what you see>

**Cause:** <why it happens>.

**Fix:** <the command or change that solves it, verified>.
-->

## Next.js

### `AGENTS.md` shows as modified after `next dev`, with blocks between `<!-- BEGIN:nextjs-agent-rules -->` and `<!-- END:nextjs-agent-upgrade -->`

**Cause:** Next.js 16 writes its own agent rules and upgrade reminders into the project's `AGENTS.md`
every time `next dev` starts, and adds them again if they are removed.

**Fix:** in `next.config.ts`, set `agentRules: false` and `experimental: { agentUpgrade: false }`. The
next `next dev` removes both blocks. What the first block pointed to stays true: the documentation for
the installed version is in `node_modules/next/dist/docs/`.

### `error TS2304: Cannot find name 'LayoutProps'` (or `PageProps`) from `tsc --noEmit`, in CI or a fresh clone, while it passes locally

**Cause:** those global types are generated into `.next/types` by `next dev`, `next build` or
`next typegen`. A machine that already ran one of them has the files; a clean checkout does not.

**Fix:** generate them before type checking: `next typegen && tsc --noEmit`. To reproduce locally,
delete `.next` and `next-env.d.ts` first.

## AWS Amplify Gen 3 (local stack)

### `Migration '<file>.sql' was modified after being applied` from `aws amplifygen3 local run`, with `"migrations_error": "checksum_mismatch"`

**Cause:** a migration file was edited after `local migration apply` ran it on this checkout's local
stack, even by one comment and even before its first commit. The stack keeps a checksum of each file
it applied; the backend stays up, but the dev server does not start.

**Fix:** `aws amplifygen3 local reset --yes`, which drops the local schema and data and replays every
migration; `local migration list` then shows no drift. It wipes the local data, so it needs the go-ahead
of whoever owns it. To avoid it, try a migration's SQL in a transaction that is rolled back, and apply
the file only once it is final. A migration that has reached a commit or a deployment is never edited:
it gets a new file.

## Git on Windows

### `error: failed to delete '<worktree folder>': Filename too long` from `git worktree remove` (or `node tools/worktree.mjs remove`)

**Cause:** the worktree's `node_modules` holds paths longer than Windows' 260 characters, and a long
worktree folder name pushes more of them over. Git deletes what it can, unregisters the worktree and
leaves the rest of the folder and the local branch behind.

**Fix:** delete what is left by its long-path form, then finish by hand:
`cmd /c 'rd /s /q "\\?\C:\full\path\to\the-worktree"'`, `git worktree prune`, `git branch -d <branch>`, and
remove the topic from `.superdev/worktrees.json`. To avoid it, keep worktree topics short.
