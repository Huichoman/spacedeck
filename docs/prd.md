# SpaceDeck — PRD and technical specification

Technical specification of the architecture, relational model and functional design for development on
AWS Amplify Gen 3.

> Imported on 2027-01-01 from the Google Doc "PRD y Especificación Técnica — SpaceDeck" and translated
> from Spanish. From that date this file is the specification and is edited here. The competition's
> dates and requirements are in [hackathon.md](hackathon.md).

## 1. Product vision

SpaceDeck is a browser start page and contextual Command Center designed for developers and
professionals who manage several projects and responsibilities in parallel. It solves the recurring
overload of the bookmarks bar (the "link graveyard"), Chrome's standard limit of 10 shortcuts, and the
loss of cognitive focus that comes from constant context switching.

- **Submitted to:** AWS Amplify your Ideas Competition (category: `#workplace-efficiency`).
- **Mode and distribution:** publicly accessible web application. Original application built from
  scratch under the MIT Open Source License.
- **Deployment environment:** free/basic tier ($0/month) on managed AWS Amplify (Gen 3)
  infrastructure.

### How it differs from the alternatives

- **It unifies two separate worlds:** it combines the clean look and focus of a start page (like
  Momentum) with the hierarchical organization and AI semantic search of an advanced bookmark manager (like
  Raindrop + mymind).
- **It actively fights forgetting:** unlike other bookmark managers that only make saving links easier,
  SpaceDeck includes Link Rescue and the context note (`user_note`) to remember why each resource was
  saved.
- **Multi-browser and zero friction:** it works as a public web application on AWS Amplify Gen 3 with
  a `/save` route and a bookmarklet, without forcing a change of browser (like Arc) or depending on
  heavy extensions (like Toby or Workona).

## 2. Technology stack and architecture (AWS Amplify Gen 3)

The architecture decisions behind this section, with the free plan's allowances and how the
application stays live, are in [ADR-0002](adr/0002-build-on-amplify-gen-3-production-only.md).

| Layer | Technology | Implementation notes |
|---|---|---|
| Frontend framework | Next.js (App Router, SSR, TypeScript) | Node.js 22.12 or later. Deployment optimized for Amplify Hosting. |
| Styles and icons | Tailwind CSS + lucide-react | Minimalist, Apple-style design system. Light mode by default; dark mode supported, and the choice persists. |
| Database | Managed PostgreSQL 17 (Amplify Gen 3) | Schema managed through scripts in `migrations/`. `pgvector` and `pg_trgm` must be enabled. |
| API and security | PostgREST Data API + PostgreSQL RLS | Access control based on strict RLS policies for the `anon` and `authenticated` roles. |
| Authentication | Native sign-in of Amplify Gen 3 (`/auth`) | Provider with email and password credentials, enabled by default. |
| AI / LLM and embeddings | Amazon Bedrock (native Amplify integration) | Credentials injected automatically through IAM policies managed by the infrastructure. |

### Operating constraints of Amplify Gen 3

- **AWS Agent Toolkit (mandatory requirement):** install and use the official Amplify skill
  (`aws agent-toolkit add-skill --skill-name aws-amplify`) while building the project, and keep
  evidence of its installation and use for the submission.
- **Initialization:** scaffold the project by running `aws amplifygen3 local init --type fullstack`
  (which generates `amplify.jsonc` and the `migrations/` directory).
- **Build cycle:** test and validate iterations locally with `aws amplifygen3 local run`, to preserve
  the free plan's monthly allowances.
- **Schema compatibility:** every SQL migration must stay backward compatible: each new column is
  added with a `DEFAULT` clause.
- **Production deployment and staying live for the Ship Gate:** deploy the final version to the `production`
  environment (`aws amplifygen3 deploy --env production`) to get a fixed URL. Implement a lightweight
  `/api/health` endpoint that runs a simple query (`SELECT 1`) against PostgreSQL, so that periodic
  pings can keep the Basic plan from pausing the backend for inactivity during the judging period.
- **Mandatory root files:** a formal `LICENSE` file (MIT) and a thorough `README.md` at the root of the
  repository, including a section with the **breakdown of operating costs** (Amplify Basic plan at
  $0/month + the Amazon Bedrock model used and its estimated cost per 1,000 requests).
- **Project language (100% English):** the whole repository, source code, comments, commit messages,
  documentation (`README.md`), Amazon Bedrock prompts, user interface (UI copy) and the Demo Mode's
  preloaded data must be written strictly in English, because this is an international AWS hackathon.
  Every label and example in this PRD is written in the English the product uses (for example
  "My Links (AI)", "Work", "Side Project", "Personal" or "Why are you saving this?").

## 3. Data model and hierarchy (Space -> Folder -> Bookmark)

### Main entities in PostgreSQL (`public`)

#### 1. `spaces`

The top-level grouping of a user's working context.

- `id` (uuid, PK, generated by default).
- `user_id` (text, NULL in demo records).
- `is_demo` (boolean, NOT NULL, default false, marks the Demo Mode's preloaded records).
- `name` (text, descriptive name).
- `slug` (text, unique per user, used for routing).
- `icon` (text, identifier in the Lucide icon set).
- `color` (text, semantic token from a curated palette).
- `is_default` (boolean, default false, marks the main "General" Space).
- `is_public` (boolean, default false, enables public read access at `/s/[slug]`).
- `sort_order` (int, rendering priority).
- `last_used_at` (timestamptz, record of the most recent interaction).
- `created_at` (timestamptz, insertion timestamp).

#### 2. `folders`

Hierarchical structure for nested organization inside a Space.

- `id` (uuid, PK).
- `user_id` (text, NULL in demo records).
- `is_demo` (boolean, NOT NULL, default false, marks the Demo Mode's preloaded records).
- `space_id` (uuid, FK -> `spaces.id` ON DELETE CASCADE).
- `parent_folder_id` (uuid, nullable, FK -> `folders.id` ON DELETE CASCADE).
- `name` (text).
- `icon` (text).
- `color` (text).
- `sort_order` (int).
- `created_at` (timestamptz).

Deleting a folder never deletes bookmarks. Its subfolders are deleted with it, and the bookmarks of
all of them move to the root of the Space.

#### 3. `bookmarks`

Stored links associated with a Space or a specific folder.

- `id` (uuid, PK).
- `user_id` (text, NULL in demo records).
- `is_demo` (boolean, NOT NULL, default false, marks the Demo Mode's preloaded records).
- `space_id` (uuid, FK -> `spaces.id` ON DELETE CASCADE).
- `folder_id` (uuid, nullable, FK -> `folders.id` ON DELETE SET NULL; NULL places the item at the root
  of the Space).
- `url` (text, destination address).
- `title` (text, extracted or custom title).
- `favicon_url` (text, nullable, path to the cached icon or an external provider).
- `user_note` (text, nullable, reason and context entered by the user).
- `ai_summary` (text, nullable, one-line executive summary generated by Amazon Bedrock).
- `tags` (text[], default '{}').
- `embedding` (vector(1024), vector representation for semantic search, computed with Amazon Titan
  Text Embeddings V2 at its default dimension).
- `open_count` (int, default 0).
- `last_opened_at` (timestamptz, nullable).
- `snoozed_until` (timestamptz, nullable, snooze date).
- `is_archived` (boolean, default false).
- `created_at` (timestamptz).

#### 4. `notes`

Quick contextual notes (post-its), isolated per Space.

- `id` (uuid, PK).
- `user_id` (text, NULL in demo records).
- `is_demo` (boolean, NOT NULL, default false, marks the Demo Mode's preloaded records).
- `space_id` (uuid, FK -> `spaces.id` ON DELETE CASCADE).
- `content` (text, body of the post-it).
- `color` (text, visual color token).
- `is_completed` (boolean, default false).
- `created_at` (timestamptz).

#### 5. `focus_sessions`

Analytical record of focus sessions and eye breaks.

- `id` (uuid, PK).
- `user_id` (text).
- `space_id` (uuid, FK -> `spaces.id` ON DELETE CASCADE).
- `type` (text, check constraint: 'pomodoro' or 'eye_20_20_20').
- `duration_minutes` (int).
- `completed_at` (timestamptz).

### Row-Level Security (RLS) rules

- **`authenticated` role:** full operations (CRUD) granted exclusively on the records where
  `user_id = auth.uid()`.
- **`anon` role:** restricted to read operations (SELECT) under the following conditions:
  1. Records designated as the demo environment (`is_demo = true`).
  2. `spaces` entities where `is_public = true`, with the permission extended to the subfolders and
     bookmarks they contain.

## 4. Functional requirements

The MVP for the submission builds this section except the features that
[section 6](#6-out-of-scope-not-covered-by-the-mvp) lists as deferred.

### 4.1 Instant Demo Mode (quick evaluation)

- The application must start immediately with a realistic data set when the root URL is opened
  without a prior session, running under the `anon` database role.
- It includes a General Space with up to 20 shortcuts and 3 complementary contextual Spaces (e.g.
  Work, Side Project, Personal) with nested folders, contextualized links, post-its and rescue
  candidates.
- No initial blocking screens; open interaction with the search box, the timers and folder
  navigation.
- Optional entry point to sign up or sign in through the backend's native `/auth` in the main
  interface.
- **Demo data without third-party trademarks:** the preloaded data uses fictional, realistic projects
  on the subdomains that RFC 2606 reserves for examples (`*.example.com`, `*.example.org`,
  `*.example.net`; for instance `docs.example.com`, `design.example.org`, `metrics.example.net`),
  shown with monograms or Lucide icons, so that the demo and its video show no third-party brands.
  The favicon retrieval of 4.5 stays in use for real URLs.
- **A visitor's changes stay in their browser.** The demo records in PostgreSQL are read-only. What a
  visitor without a session creates or changes (post-its, snoozing or archiving in Link Rescue, a link
  saved through `/save`, a new Space) is kept in the browser's `localStorage` as a layer over those
  records, so every feature can be tried without a permission error and without changing what other
  visitors see.
- A subtle notice in the interface, "Demo mode — changes stay in your browser", with two options:
  reset the demo, or sign in.
- Requests to Amazon Bedrock from visitors without a session are limited (4.10).

### 4.2 The search box as the centerpiece (web + AI smart search)

- Centered at the top of the interface, activated with the global keyboard shortcut Cmd/Ctrl + K.
- A single segmented control with two modes of operation, labeled "Web" and "My Links (AI)". No
  third-party brand appears in the interface.
  - **Web mode:** sends the query directly by standard redirection to
    `https://www.google.com/search?q={query}` (encoded with `encodeURIComponent`), at $0 cost and
    without API keys or Google Custom Search quotas.
    - Enter opens the results in the same tab (native start-page behavior); Cmd/Ctrl + Enter opens
      them in a new tab.
  - **My Links (AI) mode:** opens a floating, Spotlight-style interface connected to the Data API to
    run a hybrid search (vector semantic similarity through `pgvector`, combined with fuzzy text
    matching through `pg_trgm`).
- **Enriched vector representation:** metadata (`title`, `ai_summary`, `tags`, `user_note`) is
  concatenated for indexing. The results component must render the context note and the Bedrock
  summary in the list, for quick identification.
- **Fallback:** when a limit on AI requests is reached (4.10), My Links (AI) answers with fuzzy text
  matching through `pg_trgm` alone, with no error shown.
- **Contextual Assistant:** a built-in query panel to interact through Bedrock with the sources and
  notes of the Space in focus.

### 4.3 Horizontal carousel of Spaces

- A horizontal navigation bar below the search box, with a prominent, stylized card design.
- Ordering that starts with the "General" Space, followed by the rest ordered by `last_used_at` and
  `sort_order`.
- Horizontal scroll controls and a control to create new Spaces (including a picker of 30 to 40
  Lucide icons and a curated palette of 6 to 8 neutral/pastel colors).
- A subtle visual indicator when a Space contains links that are rescue candidates.

### 4.4 Dynamic grid of shortcuts and nested folders

- **General Space:** a grid layout optimized for up to 20 frequent shortcuts.
- **Thematic Spaces:** reactive rendering of the root of the selected Space, telling the two kinds of
  item apart:
  - *Folders:* background with a subtle tint, an identifying Lucide icon, a count of contained items
    and a chevron indicator ›.
  - *Direct links:* a clean card with the processed favicon and the name of the site.
- **Navigation depth:** on entering a folder, the grid transitions to its subfolders and child links,
  adding a Finder-style breadcrumb bar and a direct control to go up one level.

### 4.5 Cascading favicon retrieval

Website icons are displayed through a three-stage flow:

1. **Server-side extraction:** when the URL is registered, the backend parses the HTML head, giving
   priority to `<link rel="apple-touch-icon">` tags and, failing that, `<link rel="icon">`.
2. **Fallback service:** if the parser does not find the resource, it falls back to the public Google
   Favicons API (`sz=128`) or an alternative at DuckDuckGo.
3. **Interface safeguard (`onError`):** on a network failure, a vector monogram with the initial of
   the domain is rendered over a neutral color background.

### 4.6 Smart link capture, context note and bookmarklet (`/save`)

- An internal modal form and a dedicated route `/save?url=...&title=...` for external use.
- **JavaScript bookmarklet:** a code snippet installable in the browser's bookmarks bar that opens
  `/save` in a compact pop-up window, passing the parameters of the current page.
- **PWA integration:** declarative compatibility with the Web Share Target API in `manifest.json`.
- **Intent capture:** an optional one-line field (`user_note`) with the placeholder "Why are you
  saving this?".
- **Processing with Amazon Bedrock:** the backend calls Bedrock to:
  - write the executive summary (`ai_summary`) and generate descriptive tags;
  - recommend and assign the best destination Space and folder according to the existing taxonomy;
  - compute and persist the resource's numeric vector in `pgvector`.
- **When a limit on AI requests is reached (4.10):** the link is still saved, without the summary and
  the tags, and the user chooses the Space and the folder by hand. A discreet notice says that AI
  enrichment is temporarily unavailable.

### 4.7 Link Rescue ("anti-graveyard")

- Every time a bookmark is opened, `open_count` is incremented by 1 and `last_opened_at` is updated.
- **Rescue conditions:** active items (`is_archived = false`) that are not snoozed
  (`snoozed_until IS NULL OR snoozed_until < now()`) and that show:
  - 0 opens more than 7 days after creation, or
  - no opening for 30 days, counted from `last_opened_at`.
- **Intervention:** a sliding panel that shows the original note (`user_note`) and three one-click
  actions:
  - *Open:* opens the URL and normalizes the read state.
  - *Snooze:* adds 7 more days to the `snoozed_until` attribute.
  - *Archive / Discard:* changes the state to `is_archived = true` or deletes the item permanently.

### 4.8 Contextual post-its and wellness widget

- **Post-its (`notes`):** a reactive side drawer whose records are linked exclusively to the active
  `space_id`. It supports creating notes, marking them as done (`is_completed`) and deleting them.
- **Wellness and focus widget:**
  - A compact component in the header with a selector for the Pomodoro technique (25 minutes of focus
    / 5 minutes of rest) and the 20-20-20 rule (a 20-second break every 20 minutes of continuous
    use).
  - Timing runs in the client, assisted by the Web Notifications API and soft audio cues for
    operation in the background.
  - At the end of a session, the session is recorded in `focus_sessions`, linked to the Space in
    focus, and the weekly counter is incremented.

### 4.9 Shareable Spaces

- Publication through a switch in the Space's properties.
- Generation of a unique slug with a public, read-only route at `/s/[slug]`.
- RLS policies configured to expose only the collections and bookmarks of the public Space,
  fully isolating the notes and the data of the user's other Spaces.

### 4.10 Limits on AI requests

Every request that calls Amazon Bedrock counts against these limits:

| Who | Limit |
|---|---|
| A visitor without a session | 30 requests per hour for each IP address |
| All visitors without a session, together | 300 requests per day |
| A signed-in user | 100 requests per day |

How the requests are counted is in [ADR-0003](adr/0003-bedrock-models-and-ai-request-limits.md).

## 5. Design guidelines (UI/UX)

- **Visual direction:** minimalist look inspired by Apple interfaces.
- **Typography:** clean sans-serif typefaces (SF Pro / Inter) with clear hierarchies and good
  contrast across a grayscale.
- **Components and layers:** translucent surfaces through `backdrop-blur`, rounded corners with soft
  radii, and diffuse shadows.
- **Visual themes:** light mode by default, with a full dark mode; the choice is persisted locally.
- **Keyboard accessibility:** Cmd/Ctrl + K opens the main search box, and Esc closes modal layers and
  side panels.
- **Interface language:** every UI text, label, placeholder, notification, empty state and piece of
  Demo Mode data must be in natural, concise English (Apple style).

## 6. Out of scope (not covered by the MVP)

- Development of a browser extension under Chrome Manifest V3 (functionally covered by the
  bookmarklet and the `/save` route).
- Synchronous collaborative editing or real-time multi-tenant schemes.
- Generic external widgets unrelated to the user's working context (weather, synchronization of
  third-party calendars, or streaming players).
- Built-in autocomplete in the search box (combining recent history with instant suggestions of Spaces,
  folders, tags and the most used bookmarks; planned for a later phase).

### Deferred from the MVP

Decided on 2027-01-01 for the submission. Their requirements stay written in section 4 for a later
phase.

- The Contextual Assistant per Space (4.2).
- The PWA Web Share Target integration (4.6).
- The wellness and focus widget (4.8). If time remains at the end, it can enter as a frontend-only
  component.
- Shareable Spaces and the `/s/[slug]` route (4.9).

## 7. Commercialization note (for the article, report and description)

- **Official submission category:** `#workplace-efficiency`.
- **Monetization opportunity (freemium model aligned with AWS costs):**
  - **Free plan ($0/month):** base features with a marginal cost close to zero on Amplify Basic and
    PostgreSQL (Spaces, nested folders, 20 shortcuts, web search, fuzzy search with `pg_trgm`,
    `user_note`, Link Rescue, post-its, the wellness widget and the `/save` bookmarklet with manual
    classification).
  - **Pro plan (future commercial opportunity, e.g. $5–$9 USD/month):** capabilities powered by Amazon
    Bedrock: semantic search for vague queries (`pgvector`), automatic summary/tags/classification on
    save, and the Contextual Assistant per Space.
- **Criterion for the hackathon MVP:** do not implement a paywall or a payment gateway in this
  version. All AI features stay enabled in Demo Mode and in registered accounts (with rate limiting)
  to guarantee the full evaluation at the Ship Gate. This commercial approach stays documented so it
  can be highlighted in the AWS Builder Center article, the cost report and the project description.
