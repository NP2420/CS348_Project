# Forms + Statistics: Architecture Review and Implementation Roadmap

**Project:** Google Forms clone with owner-facing statistical analysis
**Context:** Database systems course project, with a deliberate secondary goal of practicing industry software engineering
**Document contents:** Part 1 is a critical review of the proposed architecture. Part 2 is a phase-by-phase roadmap.

---

# Part 1 — Architectural Critique

## 1.1 Verdict up front

The stack is right and boring, which is the correct thing for a stack to be. React + TypeScript + Node + PostgreSQL, with Postgres in Docker Compose and raw SQL, is a defensible architecture that I would not change at the technology level.

The proposal is nonetheless **weak in the place it can least afford to be weak: the data model**. The brief spends most of its length on infrastructure decisions (nginx, Redis, Kubernetes, CI) that are low-risk and reversible, and defers the schema to "the database-design phase." That is backwards. Every infrastructure choice listed can be changed in an afternoon. A wrong answer-storage model will be embedded in every query, every endpoint, and every chart, and by the time it hurts there will be seed data and code depending on it.

The three decisions that actually determine whether this project succeeds:

1. **How answers are typed and stored.** Get this wrong and every statistical query becomes a pile of casts against text.
2. **What happens when a form is edited after responses exist.** Get this wrong and the analysis is quietly meaningless.
3. **Where the boundary between SQL and application code sits for statistics.** Get this wrong and you either write a JavaScript statistics library (wasted effort, wrong course) or try to compute p-values in SQL (painful, and Postgres has no distribution CDFs).

Everything else on the list is secondary. The critique below is ordered by how much damage a wrong answer causes, not by the order the questions were asked.

## 1.2 The data model (the part that matters most)

### The EAV trap

The obvious schema is:

```
answer(response_id, question_id, value TEXT)
```

One row per answer, one text column holding everything. This is Entity-Attribute-Value, and it is the single most common way student form projects fail. It has three fatal properties for this project:

- **No constraints.** The database cannot tell you that a numeric question received `"banana"`. Every validation is application-side, and application-side validation always eventually has a hole.
- **No useful indexes or statistics.** The planner's column statistics on a `text` column holding a mixture of numbers, dates, and prose are useless. Your index discussion in the course writeup will be hand-waving.
- **Casts everywhere in the analysis layer.** `avg(value::numeric)` fails hard the first time a single bad row exists, and you cannot easily prevent that row from existing. This is the anti-pattern that turns "compute the median" into a debugging session.

For a database course, storing everything in one text column is an abdication of exactly the skill you are being graded on. The same objection applies to a `value JSONB` column, with the added problem that it looks sophisticated while doing less.

### The recommended shape: typed columns with a discriminator

Use one `answer` row per (response, question), with several typed nullable columns and constraints that force exactly the right one to be populated:

```sql
create type question_type as enum
  ('short_text','long_text','single_choice','multi_choice','numeric','scale','boolean','date');

create table question (
  question_id  bigint generated always as identity primary key,
  form_id      bigint not null references form(form_id) on delete cascade,
  type         question_type not null,
  prompt       text   not null,
  position     int    not null,
  required     boolean not null default false,
  deleted_at   timestamptz,
  unique (form_id, position) deferrable initially deferred,
  unique (question_id, type)     -- composite target, see below
);

create table answer (
  answer_id     bigint generated always as identity primary key,
  response_id   bigint not null references response(response_id) on delete cascade,
  question_id   bigint not null,
  question_type question_type not null,
  value_text    text,
  value_number  numeric,
  value_bool    boolean,
  value_date    date,
  unique (response_id, question_id),
  foreign key (question_id, question_type)
    references question (question_id, type),          -- type cannot drift
  check (
    case question_type
      when 'numeric'      then num_nonnulls(value_text, value_number, value_bool, value_date) = 1
                            and value_number is not null
      when 'short_text'   then value_text is not null and value_number is null
      -- ... one arm per type; choice types carry no scalar value
      else true
    end
  )
);
```

Two things are worth understanding here, because both are real industry techniques and both will read well in a course writeup:

**Denormalizing `question_type` into `answer` is deliberate.** A `CHECK` constraint cannot reference another table. By copying the type into `answer` and pinning it with a composite foreign key against `unique (question_id, type)`, the copy provably cannot diverge from the parent — and now a plain `CHECK` can enforce "numeric questions have numeric values." This is controlled denormalization *in service of integrity*, which is a different thing from denormalizing for speed, and it is worth saying so explicitly when you present the design.

**The nullable columns are sparse, and that is fine.** Postgres stores NULLs in a per-row bitmap; the cost is negligible. The alternative — a separate table per answer type (class-table inheritance) — is more purely normalized but makes every cross-question query a multi-way union. For a project whose whole point is querying across questions, the single-table version wins. Mention that you considered the alternative; the reasoning is the interesting part.

### Choice answers need a junction table and a subtle constraint

A multi-select question produces one answer with N selected options. So:

```sql
create table question_option (
  option_id   bigint generated always as identity primary key,
  question_id bigint not null references question(question_id) on delete cascade,
  label       text not null,
  position    int not null,
  unique (question_id, option_id)     -- composite target
);

create table answer_option (
  answer_id   bigint not null,
  question_id bigint not null,
  option_id   bigint not null,
  primary key (answer_id, option_id),
  foreign key (answer_id, question_id)   references answer(answer_id, question_id),
  foreign key (question_id, option_id)   references question_option(question_id, option_id)
);
```

The two composite foreign keys are the point. Naive designs allow an answer to question 3 to select an option belonging to question 7 — the database happily accepts it, and the cross-tabulation silently produces nonsense. Pinning `question_id` through both relationships makes that state unrepresentable. This is the single best "I understand relational integrity" detail in the whole schema. It requires adding `unique (answer_id, question_id)` to `answer` as a composite FK target.

### Question ordering

Do not rely on insertion order or array position. Use an explicit `position` integer with `unique (form_id, position)`, and declare it `DEFERRABLE INITIALLY DEFERRED` — otherwise swapping two questions inside a transaction fails on the intermediate state. Deferrable constraints are a genuinely useful thing to have met once.

### Form editing: the scope trap nobody sees coming

What happens when an owner deletes question 4 after 200 people have answered it?

Google Forms mutates in place and the results view degrades gracefully. That is a product decision, not a data-integrity one, and copying it naively means either cascading away real response data or leaving orphans. Decide this before writing the schema. Three options, in increasing cost:

- **Soft delete + lock (recommended).** `form.status ∈ {draft, published, closed}`. While `draft`, structural edits are free. Once `published`, questions may not be deleted or retyped — only soft-deleted via `deleted_at`, which hides them from the fill view while preserving answers. Enforce with a trigger, not application code. Costs about an hour, and the trigger is itself a course-relevant artifact.
- **Full versioning.** `form_version` rows own the questions; `response` points at the version it was collected under. Correct, and how real survey platforms work, but it doubles the join depth in every analytical query and is not worth it here unless you specifically want it.
- **Free mutation.** Cheapest now, and it will corrupt your statistics later. Avoid.

Take option one. Note in your writeup that you considered versioning and why you scoped it out — that reasoning is worth more marks than the feature would be.

### Anonymous responses

`response.respondent_user_id` nullable is right, but two details matter:

- If a form is marked anonymous, **do not store the user id at all**. Storing it alongside an `is_anonymous` flag means the anonymity is a UI-level lie, and that is a real engineering and ethics point worth making explicitly.
- "One response per user" is a partial unique index, which is a nice thing to demonstrate:
  ```sql
  create unique index response_one_per_user
    on response (form_id, respondent_user_id)
    where respondent_user_id is not null;
  ```

### What is missing from the entity list

The brief lists User, Form, Question, Response, Answer. Also needed: `question_option`, `answer_option`, `session` (if auth), and `form_collaborator` if you want sharing beyond a single owner. Consider `form_share_link` if forms are shared by token rather than by account.

## 1.3 Where statistics belong

This is the most interesting architectural question in the project, and there is a clean rule that answers it:

> **The database computes sufficient statistics. The application computes inference. The frontend renders.**

That line is not arbitrary. It falls out of what each layer is actually good at.

**Postgres should produce every aggregate**, and it is far more capable here than most people expect:

| Need | Postgres |
| --- | --- |
| counts, frequencies, conditional counts | `count(*) filter (where …)` |
| mean, variance, sd | `avg`, `var_samp`, `stddev_samp` |
| median, quartiles, arbitrary percentiles | `percentile_cont(0.5) within group (order by value_number)` |
| mode | `mode() within group (order by …)` |
| histograms | `width_bucket` + `generate_series` for empty bins |
| cross-tabulation | conditional aggregation, or `tablefunc.crosstab` |
| correlation, regression | `corr`, `regr_slope`, `regr_intercept`, `regr_r2` |
| ranking, running totals | window functions |

Note that `percentile_cont`, `mode() WITHIN GROUP`, `FILTER`, and `corr` are ordered-set and aggregate features many students never touch. Using them is directly on-topic for the course.

**The backend should compute what Postgres structurally cannot: inference.** Postgres has no chi-square, t, or F distribution CDFs, so it cannot give you a p-value. The correct split is that SQL returns the contingency table or the group-wise sufficient statistics (n, sum, sum of squares, or n/mean/sd), and TypeScript turns those into a test statistic and a p-value — chi-square test of independence, two-sample t-test, one-way ANOVA. `simple-statistics` and `jstat` cover the distribution functions. The volume of data crossing the boundary stays tiny because you are moving summaries, never rows.

**The frontend does no mathematics.** It formats and draws. If a chart component is computing a mean, the boundary has leaked.

Three warnings on the statistics themselves, since this is the part a data science student will be tempted to over-build:

- **Guard small n.** Do not report a correlation on nine responses, or a chi-square where expected cell counts fall below five. Return a suppressed/insufficient-data state from the API rather than a misleading number. Handling this explicitly is more impressive than adding another test.
- **Do not auto-scan every variable pair.** Testing all pairs of twenty questions is 190 tests, and roughly ten will be "significant" by chance alone. Either let the user choose the pair, or report effect sizes without significance claims.
- **Dispatch analysis by question type.** Build a small registry mapping `question_type` → the set of applicable analyses. This keeps the analytics layer from becoming a giant switch statement and makes adding a question type a one-line change.

## 1.4 Backend structure

Three layers, not four:

```
routes/        HTTP concerns only: parsing, Zod validation, status codes, error envelope
services/      Business rules, permission checks, statistical inference
repositories/  SQL only — the only place the `pg` pool is touched
```

The "controllers" layer from the MVC-shaped diagram in the brief is redundant in Express: the route handler *is* the controller. Adding it as a separate directory produces files that only forward arguments, which is exactly the meaningless abstraction the brief says it wants to avoid.

What makes this layering real rather than decorative is enforcing two rules:

- **No SQL outside `repositories/`.** Grep-able, and easily checked in review.
- **No `req`/`res` outside `routes/`.** Services take and return plain data, which is what makes them testable without HTTP.

**Genuinely missing from the proposal: a validation layer.** TypeScript types vanish at runtime. Request bodies arrive as untrusted JSON. Zod (or Valibot) at the route boundary, with types inferred from the schemas so there is one source of truth, closes a real hole. This is a bigger gap than any of the infrastructure questions in the brief.

Also missing: **a consistent error contract.** Decide early on one envelope (e.g. `{ error: { code, message, details? } }`), a small set of application error classes, and one error-handling middleware that maps them to status codes. This takes an hour and is one of the most transferable habits on the list.

## 1.5 Raw SQL vs ORM

Raw SQL is the right call, and for a better reason than "it is a database course."

The honest industry picture: most teams use an ORM or typed query builder for CRUD and drop to raw SQL for analytics. Your analytical queries — percentiles, cross-tabs, window functions — would be raw SQL *even at a company using Prisma*. So the marginal cost of also writing raw SQL for the CRUD half is small, and the marginal benefit for this course is large. Use raw SQL throughout.

Two caveats worth acting on:

- **Always parameterize.** `pool.query('… where form_id = $1', [id])`. Never build SQL with template literals containing user input. If dynamic filters get painful, that is the signal to add a query builder, not to start concatenating.
- **You lose compile-time safety between SQL and TypeScript.** Nothing checks that your hand-written `FormRow` interface matches what the query returns. Mitigate with hand-written row types at the repository boundary plus integration tests that actually execute the queries. If the drift becomes annoying, `pgtyped` type-checks raw SQL against a live schema without becoming an ORM.

If you want ORM exposure for its own sake, add it after the project is done, as a separate exercise. Do not mix paradigms mid-project.

## 1.6 Migrations

`docker-entrypoint-initdb.d` runs **only when the data directory is empty**. This will bite you within two weeks: you will edit `01_init.sql`, restart, see no change, get confused, run `docker compose down -v`, and lose your data. Every student project hits this.

Move to migrations at the first schema change after the first seed — realistically Phase 2 of the roadmap, not "eventually."

Use `node-pg-migrate` or `dbmate`. Either is a small dependency that gives you an ordered, tracked, append-only migration history. Rules that transfer directly to professional work:

- Migrations are **append-only**. Once a migration has been applied anywhere but your own laptop, you never edit it — you write a new one.
- **Seed data is not a migration.** Keep `db/seed/` separate and re-runnable.
- Maintain a generated `db/schema.sql` snapshot (via `pg_dump --schema-only`) for humans and code review to read. Diffing that file in a pull request is how reviewers actually catch schema mistakes.
- Down-migrations are optional and frequently fictional. Write them if trivial; do not pretend they are a safety net.

## 1.7 Testing

Ranked by value **for this specific project**:

1. **Integration tests against a real Postgres — highest value by a wide margin.** Your logic *is* SQL. A test that mocks the database in this project tests nothing. Run them against a real database with schema migrations applied, wrap each test in a transaction and roll back for isolation. Use Testcontainers, or simply a second database in the same Compose Postgres instance.
2. **Unit tests for the statistics functions.** Pure functions, fixed inputs, known outputs. Verify against values computed independently in R, Python/scipy, or by hand, and include the deliberately awkward cases: n=1, all-identical values, a single outlier, empty input. Cheap to write and they will catch real bugs.
3. **API tests** (`supertest` against the app without a network listener) for the auth/permission paths. Worth it specifically for authorization: "can user B read user A's responses?" should be a test, not a hope.
4. **Frontend component tests** — low value here. A couple around the form builder's trickiest state, no more.
5. **End-to-end (Playwright)** — one smoke test: create form → submit response → see it in results. It catches integration breakage that nothing else does. Do not build a suite.

Do not chase coverage percentages. Cover the paths where a silent wrong answer is possible — statistics and permissions — and skip the rest.

## 1.8 Docker

Containerize Postgres now. Containerize the backend near the end. Do not containerize the frontend dev server.

The reasoning: running Node and Vite on the host gives you instant hot reload and a debugger that just works; containerizing them costs you bind-mount performance issues and `node_modules` platform conflicts for no learning you cannot get later. Meanwhile, writing a **multi-stage backend Dockerfile** (build with dev dependencies, copy artifacts into a slim runtime image, run as non-root) is the single most transferable Docker skill on the list — and it takes an hour once the app is stable.

The frontend is a static bundle. Containerizing it means putting files in an nginx image, which is real but teaches little. If you deploy, use a static host.

## 1.9 Authentication and authorization

**Include it.** Ownership is not decoration here: "who can see these responses" is a core product question, and it adds genuine relational modeling. A form with no owner cannot demonstrate the permission queries that make the schema interesting.

Keep it minimal and correct:

- Password hashing with **argon2id** (or bcrypt). Never write your own.
- **Session cookies backed by a `session` table in Postgres**, not JWTs. Sessions are simpler, revocable, and give you another table to model and index. JWTs solve a stateless-multi-service problem you do not have, and here they mainly teach the bad habit of tokens you cannot revoke.
- Cookie flags: `httpOnly`, `SameSite=Lax`, `Secure` in production.

The interesting half is **authorization**, and the architectural rule is: *enforce permissions in the SQL predicate, not in an `if` statement above it*. A repository method should be `getFormForOwner(formId, userId)` with `where form_id = $1 and owner_id = $2`, not `getForm(formId)` followed by a check the caller might forget. Forgetting is exactly how real IDOR vulnerabilities happen, and structuring it this way makes forgetting impossible.

If you want sharing beyond a single owner, add `form_collaborator(form_id, user_id, role)` with role in `{owner, editor, viewer}`, and one `can(user, form, action)` service function that every route consults.

## 1.10 CI/CD

**CI: yes.** It is cheap and the habit transfers completely. GitHub Actions on push and pull request: install → lint → typecheck → build → run migrations against a Postgres **service container** → run tests. That last part is the valuable bit — running real integration tests against a real database in CI is exactly what professional teams do, and it is the piece most student projects skip.

Stand up the trivial version (lint + typecheck) in Phase 0; it takes fifteen minutes and immediately starts catching things. Expand it when tests exist.

**CD: no.** There is no deployment target and no user. If you want a live demo link at the end, a Fly.io or Render deploy is a nice bonus, but it is not architecturally required and it is not what the course is grading.

Two habits worth more than the pipeline itself: **work on branches and open pull requests against your own repository, even alone**, and make the CI check required to merge. The PR diff is where you catch your own schema mistakes, and self-review is a genuinely useful skill.

## 1.11 nginx, Redis, Kubernetes

**nginx — no.** You have no problem it solves. In development, Vite's dev server proxies `/api` to the backend, which handles CORS. In production, any host serves static files. You have no TLS termination, no load balancing across replicas, no static-asset serving problem. Revisit only if you deploy to a bare VPS, at which point it becomes a genuine one-evening exercise.

**Redis — no, and this one is worth arguing.** The three reasons to add Redis are caching, session storage, and queues. You have no cache problem (small data, few users), sessions belong in Postgres here for the reasons above, and there is no background work. Adding it introduces a second source of truth and cache-invalidation bugs in exchange for nothing.

More importantly: **if a statistics query does get slow, the right fixes are database fixes** — a better index, a rewritten query, or a materialized view refreshed on response submission. Those are on-topic for the course in a way Redis is not. "I solved the slow-aggregation problem with a materialized view, and here is the `EXPLAIN ANALYZE` before and after" is a far better answer than "I put it in Redis."

**Kubernetes — no.** It orchestrates many containers across many machines. You have one container on one machine.

## 1.12 What is actually missing

Beyond validation and error contracts (§1.4), two gaps stand out:

**Realistic seed data volume.** This is the most underrated item in the whole plan. With twelve rows of seed data, no index changes anything, no query plan is interesting, and no statistic is meaningful. You need thousands of responses with a *deliberately non-uniform* distribution — a skewed rating, a correlated pair of numeric questions, an under-represented subgroup — so that your statistics have something to find and your indexes have something to do. Write a generator (`generate_series` in SQL, or a seed script with a fixed random seed so runs are reproducible). Do this in Phase 3, before writing any analytical query.

**Query performance as a first-class deliverable.** The brief lists indexes in passing. For a database course this should be a whole phase: baseline `EXPLAIN (ANALYZE, BUFFERS)` on your heaviest analytical query, add the index, measure again, and write down the plan change — sequential scan to index scan, nested loop to hash join. Screenshots of before/after plans are course gold and almost nobody produces them.

**Transaction boundaries.** Response submission is your natural transaction: insert the `response` row plus N `answer` rows plus M `answer_option` rows, all or nothing. That is one `BEGIN`/`COMMIT` in the repository layer and a genuinely correct use of a transaction rather than a manufactured one.

## 1.13 The main risk

Not technology choice. **Sequencing.** The failure mode is spending three weeks on auth, CI, Docker, and testing infrastructure, and arriving at the analytics — the part that makes this project distinctive — with a week left.

The roadmap below is ordered so that the database and the statistics get the attention, and the infrastructure is added at the point where it starts paying for itself. If time runs short, cut Phases 11 and 12, not Phase 9.

---

# Part 2 — Implementation Roadmap

Each phase states: goal, why, concepts introduced, files touched, what to build, what to test, done criteria, and industry relevance.

**Dependency graph:**

```
P0 ──> P1 ──> P2 ──> P3 ──> P4 ──> P5 ──> P6
                              │      │
                              │      └──> P7 ──> P8
                              │                   │
                              └──────────────────>P9 ──> P10
                                                   │
                                                   └────>P11 ──> P12
```

P1 through P5 are strictly sequential. P7 (auth) and P9 (analytics) can proceed in parallel once P6 exists. P11 requires P9 and the realistic seed data from P3.

---

## Phase 0 — Foundations and conventions

**Goal.** Lock down repository hygiene and the smallest useful CI before writing feature code.

**Why.** Conventions are nearly free now and expensive to retrofit. A CI job that runs on every push starts catching mistakes on day one.

**Concepts.** Monorepo workspaces, formatting/linting as automation rather than discipline, architecture decision records, trunk-based development with pull requests.

**Files.** Existing root `package.json`, `.eslintrc`, `.prettierrc`, `tsconfig.base.json`; new `.github/workflows/ci.yml`, `docs/adr/0001-record-architecture-decisions.md`, expanded `README.md`.

**Build.**
- Verify `npm run check` (lint + typecheck + format:check) passes from the root across both workspaces.
- A CI workflow on push and PR running exactly `npm ci && npm run check`.
- An `docs/adr/` directory with one ADR per significant decision. Start with three you have already made: raw SQL over ORM, Postgres over alternatives, sessions over JWT. Five sentences each — context, decision, consequences.
- README: what this is, how to run it, what the directory layout means.

**Test.** Push a branch with a deliberate lint error and confirm CI fails.

**Done.** A red CI run on a bad commit and a green one on a good commit, and one ADR committed.

**Industry relevance.** ADRs are how real teams preserve the *why* behind decisions. When you are asked in an interview why you chose raw SQL, the ADR is the answer, already written.

---

## Phase 1 — Domain and data modeling (design only, no code)

**Goal.** Produce a reviewed entity-relationship design and DDL sketch before any table exists.

**Why.** This is the phase with the highest cost of error and the lowest cost of change. Every hour here saves several later.

**Concepts.** Conceptual vs. logical vs. physical modeling; functional dependencies and normalization to 3NF; identifying vs. non-identifying relationships; the polymorphic-attribute problem and its solutions; constraint design as a first-class activity.

**Files.** `docs/data-model.md`, an ERD image (dbdiagram.io or Mermaid), `docs/adr/0004-answer-storage-model.md`.

**Build.**
- Entity list with attributes: `user`, `form`, `question`, `question_option`, `response`, `answer`, `answer_option`, plus `session` and `form_collaborator` if in scope.
- Explicit cardinalities and optionality for every relationship.
- A written decision on answer storage. Evaluate three candidates — single text column (EAV), typed columns with a discriminator, class-table inheritance — with pros and cons, and record the choice. §1.2 recommends typed columns.
- A written decision on **form mutability after publication** (§1.2). This is the decision most likely to be skipped; do not skip it.
- A normalization walkthrough: state the functional dependencies, show the design is in 3NF, and name every place you deliberately denormalized and why (the `question_type` copy in `answer` is one, and the justification is integrity, not speed).
- A constraint inventory: for every table, its primary key, foreign keys with `ON DELETE` behaviour, unique constraints, `NOT NULL`s, and `CHECK`s. Decide `ON DELETE` semantics deliberately — cascading from `form` to `question` is right; cascading response data on user deletion probably is not.
- Ten to fifteen questions you want the system to answer, written in English. "What is the median rating among respondents who chose option X on question 3?" These drive the schema and become your test fixtures later.

**Test.** No code. Walk the design against each of your English questions and confirm it can be answered without restructuring. Then walk it against three change scenarios: owner adds a question mid-collection; owner deletes a question mid-collection; respondent edits a submitted response.

**Done.** ERD and `data-model.md` committed; every question from the list traceable to a join path; the mutability decision recorded.

**Industry relevance.** Design review before implementation is standard practice for schema changes at every serious engineering organization, precisely because schemas are the hardest thing to change later.

---

## Phase 2 — Schema and migrations

**Goal.** Implement the schema as tracked migrations. Retire the `initdb.d` approach immediately.

**Why.** `docker-entrypoint-initdb.d` only fires on an empty volume (§1.6). Adopting migrations now costs an hour and prevents a recurring class of confusion.

**Concepts.** Schema versioning, forward-only migrations, append-only history, a schema snapshot as a reviewable artifact, DDL as code.

**Files.** New `db/migrations/`, `db/seed/`, `db/schema.sql` (generated); modified `compose.yaml` (drop the `initdb.d` mounts); new root scripts `db:migrate`, `db:reset`, `db:dump-schema`.

**Build.**
- Install `node-pg-migrate` (or `dbmate`) and configure it against `DATABASE_URL`.
- Port `01_init.sql` into an initial migration. Split by concern: enums and core tables, then constraints and indexes, then triggers. Several small migrations beat one large one.
- Implement the full constraint set from Phase 1, including the composite foreign keys pinning `answer_option` to its question (§1.2) and the deferrable unique on `question(form_id, position)`.
- Implement the publication-lock trigger if you chose that path.
- `npm run db:reset` = drop, recreate, migrate, seed. Make it one command; you will run it hundreds of times.
- `npm run db:dump-schema` writes `db/schema.sql` via `pg_dump --schema-only`, committed so schema diffs show up in pull requests.

**Test.** Manual integrity probes in `psql`, and keep them as a file: insert an answer whose option belongs to another question (must fail); insert a text value on a numeric question (must fail); insert two questions at the same position in one form (must fail); delete a form and confirm questions cascade but nothing else does. **Confirming constraints reject bad data is as important as confirming good data is accepted**, and it is the half people skip.

**Done.** `db:reset` runs clean from an empty database; every rejection probe fails as intended; `schema.sql` committed.

**Industry relevance.** Migration discipline is one of the highest-leverage practices in backend work. "Never edit an applied migration" is a rule you will be expected to already know.

---

## Phase 3 — Realistic seed data and SQL exploration

**Goal.** Generate thousands of responses with deliberately interesting structure, then explore them in `psql` before writing any application code.

**Why.** §1.12. Statistics on twelve rows are meaningless and indexes on twelve rows are unmeasurable. Also: writing the analytical SQL by hand first, in a REPL, means the backend later wraps queries you already know work.

**Concepts.** Data generation with `generate_series` and `random()`, reproducibility via `setseed`, aggregate and ordered-set aggregate functions, `FILTER`, window functions, CTEs, `EXPLAIN`.

**Files.** `db/seed/*.sql` or `db/seed/generate.ts`, `docs/queries/` for the exploration notebook.

**Build.**
- Two or three seed forms: a customer-satisfaction survey (mixed types, ~2,000 responses), a short demographic form with a deliberately correlated numeric pair, and a small edge-case form (one response, all-identical answers, unanswered optional questions).
- **Plant structure on purpose**: a skewed rating distribution, a genuine correlation between two numeric questions, a subgroup with a different mean, and a near-empty response bucket. Your analytics need signal to find, and your edge-case handling needs edges.
- Fix the random seed so runs are reproducible.
- Then, in `psql`, write and save the SQL for each English question from Phase 1: frequency tables with percentages using `count(*) filter`, mean and standard deviation per group, median and quartiles via `percentile_cont`, a histogram via `width_bucket`, a two-question cross-tabulation, and a correlation via `corr`.
- Run `EXPLAIN (ANALYZE, BUFFERS)` on the two heaviest queries and save the output. **This is your Phase 11 baseline** — you cannot demonstrate an improvement you never measured.

**Test.** Cross-check two or three query results by hand or in a spreadsheet. If `avg()` and your manual calculation disagree, you have a data or query bug and you want to know now.

**Done.** `db:reset` produces thousands of realistic rows; every Phase 1 question has working SQL committed under `docs/queries/`; baseline query plans saved.

**Industry relevance.** Reproducible seed data is standard for local development and CI. Prototyping queries in a REPL before embedding them in code is how experienced backend engineers work.

---

## Phase 4 — Backend skeleton and read path

**Goal.** A running HTTP API with proper layering, configuration, validation, error handling, and the read endpoints.

**Why.** Establish the structural patterns on simple endpoints, so the complex ones inherit them.

**Concepts.** Layered architecture, connection pooling, configuration validation at startup, request validation at the boundary, a uniform error contract, structured logging with request correlation.

**Files.**

```
backend/src/
├── config/index.ts          # env parsed + validated at startup, fails fast
├── db/pool.ts               # single pg.Pool, exported query helper
├── routes/                  # HTTP only
├── services/                # business logic, no req/res
├── repositories/            # SQL only, no HTTP concepts
├── middleware/error.ts      # error class -> status code mapping
├── lib/errors.ts            # NotFoundError, ValidationError, ForbiddenError…
├── types/                   # row types and API DTOs
└── app.ts / server.ts       # app construction separate from listening
```

**Build.**
- Config module that parses `process.env` through Zod and **throws at startup** on anything missing. A missing `DATABASE_URL` should kill the process immediately, not surface as a mysterious error on the first request.
- A single `pg.Pool` with sensible limits, exported through a thin helper. Never construct clients ad hoc.
- `GET /api/health` that runs `select 1` — a health check that does not touch the database is decorative.
- Read endpoints: list forms, get a form with its questions and options, list responses for a form.
- Zod validation on every path parameter and query string, with types inferred from the schemas.
- Error middleware mapping application error classes to status codes and a single response envelope.
- `pino` logging with a per-request id echoed in an `X-Request-Id` header.
- Keep `app.ts` (builds the app) separate from `server.ts` (listens). This is what makes `supertest` possible later without opening a port.

**Test.** Manual `curl` for now; these endpoints get automated coverage in Phase 8. Verify the error envelope by requesting a nonexistent form and confirm the config module fails loudly with a variable removed.

**Done.** Server boots, health check green, read endpoints return real seeded data, all SQL confined to `repositories/`, all `req`/`res` confined to `routes/`.

**Industry relevance.** Fail-fast configuration, request-boundary validation, uniform error contracts, and correlated structured logs are four practices you will use in every backend job.

---

## Phase 5 — Write path and transactions

**Goal.** Form creation, question management, and response submission — the last of which is genuinely transactional.

**Why.** Submitting a response writes to three tables and must be atomic. This is the project's natural transaction, not a manufactured one.

**Concepts.** Transaction boundaries and where they belong, atomicity, multi-table validation, idempotency, `RETURNING`.

**Files.** New repositories and services for forms, questions, responses; `db/transaction.ts` helper.

**Build.**
- Create/update/publish a form; add, reorder, and soft-delete questions (respecting the publication lock from Phase 2).
- **Response submission in a single transaction**: insert `response`, insert N `answer` rows, insert M `answer_option` rows, commit. Any failure rolls back entirely — a half-submitted response is worse than a rejected one.
- A `withTransaction(fn)` helper that checks out a client, begins, invokes, commits or rolls back, and always releases. **The transaction boundary belongs in the service layer**, which knows the unit of work; repositories accept an optional client so they can participate in one.
- Validation in two places, deliberately: Zod checks shape and type at the boundary; the database enforces referential and domain integrity. When they disagree, the database is right. Note in your writeup that this redundancy is intentional — application validation gives good error messages, database constraints give guarantees.
- Question reordering as a single transaction, exercising the deferrable unique constraint.
- **A client-generated idempotency key on submission** (Appendix A.4), with a unique constraint. Double-clicks and network retries otherwise create duplicate responses, which silently corrupts every statistic downstream.
- Understand what Read Committed does and does not protect you from (Appendix A.2). In particular: your "one response per user" rule is enforced by the partial unique index, not by an application-level check, because the check is a race.

**Test.** Submit a response with one deliberately invalid answer and confirm zero rows land anywhere. Submit the same idempotency key twice and confirm exactly one response exists. Reorder questions and confirm positions stay unique. Attempt a structural edit on a published form and confirm rejection.

**Done.** Full lifecycle works end to end via `curl`; partial writes are impossible; the publication lock holds.

**Industry relevance.** Knowing which layer owns the transaction boundary — and that it is not the repository — is a distinguishing piece of backend judgment.

---

## Phase 6 — Frontend vertical slice

**Goal.** A working UI for the whole loop: build a form, share it, fill it, view raw responses.

**Why.** Vertical slices beat horizontal layers. A demoable system this early de-risks everything after it, and you need a real client to discover where the API contract is awkward.

**Concepts.** Client/server contract design, typed API clients, server-state management, form state, dev-server proxying, loading and error states as first-class UI.

**Files.**

```
frontend/src/
├── api/          # typed fetch wrappers, one per resource
├── types/        # shared DTOs (candidate for a shared workspace)
├── pages/        # FormList, FormBuilder, FormFill, ResponseList
├── components/
└── hooks/
```

**Build.**
- Vite dev-server proxy for `/api` — the simplest CORS solution in development and the reason nginx is unnecessary (§1.11).
- A typed API client layer. Nothing else in the app calls `fetch`.
- The four pages above. Keep the builder simple: add a question, pick a type, edit choice options, reorder, save.
- Handle loading, empty, and error states explicitly. An app that renders nothing while loading and blank on error is not finished.
- Consider TanStack Query for server state; it removes a large amount of hand-rolled caching and refetch logic. This is one dependency that earns its place.

**Optional but recommended:** promote shared DTOs into a `shared/` npm workspace imported by both sides, so a backend response-shape change becomes a frontend type error. This is the main payoff of TypeScript on both ends, and it is cheap.

**Test.** Manual walkthrough of the full loop. Add the single Playwright smoke test here if you want it — this is the flow it covers.

**Done.** You can demonstrate the entire loop in a browser without touching `psql` or `curl`.

**Industry relevance.** Vertical-slice delivery and end-to-end type safety across a client/server boundary are both directly transferable.

---

## Phase 7 — Authentication and authorization

**Goal.** Real accounts, real ownership, real permission enforcement.

**Why.** §1.9. Ownership makes the schema and the permission queries meaningful, and it is the difference between a data-entry demo and an application.

**Concepts.** Password hashing, server-side sessions, cookie security flags, authentication vs. authorization, enforcing permissions in query predicates, IDOR as a vulnerability class.

**Files.** Migration adding `session` (and `form_collaborator` if in scope); `middleware/auth.ts`; `services/permissions.ts`; auth routes; frontend auth context and protected routes.

**Build.**
- Registration and login with argon2id. Citext or lower-cased unique email.
- `session(session_id uuid primary key, user_id, created_at, expires_at, revoked_at)`, indexed on `user_id`, with an expiry cleanup query.
- Session cookie: `httpOnly`, `SameSite=Lax`, `Secure` in production. Regenerate the session id on login.
- Middleware that resolves the session and attaches the user; a `requireAuth` guard for protected routes.
- **Permission enforcement in the repository predicate**, not as a separate check: `getFormForOwner(formId, userId)` filters on `owner_id` in SQL. Route the decision through one `can(user, form, action)` function so the policy lives in one place.
- Anonymous response support: if the form is anonymous, do not persist the respondent id at all (§1.2).
- Frontend: login/register pages, an auth context, redirect on 401.

**Test.** The authorization tests matter most: as user B, attempt to read user A's form, its responses, and its analytics; attempt to edit and delete it. All must return 403 or 404 (prefer 404 for resources the user cannot see — it does not leak existence). Write these before you believe the feature works.

**Done.** Forms have real owners; cross-user access is impossible; anonymous forms genuinely store no identity.

**Industry relevance.** Session management, hashing choices, and the discipline of enforcing authorization in the data-access layer are directly transferable, and IDOR is one of the most common real-world vulnerability classes.

---

## Phase 8 — Test suite and full CI

**Goal.** An integration test suite running against a real Postgres, wired into CI.

**Why.** Placed here deliberately: there is now enough behavior to be worth testing, and the analytics phase ahead is where a silent wrong answer is most likely and most damaging. You want the harness before you write the statistics.

**Concepts.** Test isolation via transaction rollback, real-database testing over mocks, fixtures and factories, CI service containers, required status checks.

**Files.** `backend/tests/{integration,unit}/`, `backend/tests/helpers/db.ts`, updated `.github/workflows/ci.yml`.

**Build.**
- Vitest (or Jest) configured for the backend.
- A test database helper: connect, apply migrations, and wrap each test in `BEGIN` / `ROLLBACK` so tests share a database without sharing state. This is faster and more reliable than truncating between tests.
- Fixture factories — `createUser()`, `createFormWithQuestions()`, `submitResponse()` — so tests read as intent rather than setup.
- Integration tests for repositories: the constraint rejections from Phase 2, the submission transaction's rollback behavior, the permission-filtered queries from Phase 7.
- API tests via `supertest` against the app object, covering the authorization matrix.
- Extend CI: a Postgres **service container**, migrations applied, full suite run. Make the check required for merging into `main`.

**Test.** Break something on purpose — remove a `WHERE owner_id = $1` — and confirm the suite goes red. A suite that has never failed has never been validated.

**Done.** `npm test` green locally and in CI against a real database; a deliberately introduced permission bug is caught.

**Industry relevance.** Integration testing against real databases in CI service containers is exactly what professional backend teams do, and it is the piece most student projects omit.

---

## Phase 9 — Analytics engine

**Goal.** The feature that distinguishes this project: per-question and cross-question statistical analysis, with the SQL/application boundary drawn deliberately.

**Why.** This is where the database course and the data science interest meet. Give it the most time.

**Concepts.** Ordered-set aggregates, `FILTER`, cross-tabulation, correlation and regression aggregates, sufficient statistics as an architectural boundary, hypothesis testing, small-sample guards, type-driven dispatch.

**Files.** `backend/src/repositories/analytics/` (SQL), `backend/src/services/statistics/` (inference), `backend/src/services/analysis-registry.ts` (type → analyses), `backend/tests/unit/statistics/`.

**Build.**

*In SQL (repositories):*
- Per-question summaries dispatched by type: choice questions get frequency, percentage, and mode; numeric and scale questions get n, mean, median, quartiles, min/max, variance, standard deviation, and a `width_bucket` histogram; text questions get response count, completion rate, and length distribution.
- Cross-question: a contingency table for two categorical questions via conditional aggregation; group-wise sufficient statistics (n, mean, sum of squares) for a numeric question split by a categorical one; `corr`, `regr_slope`, `regr_r2` for two numeric questions.
- Form-level: response counts over time via `date_trunc`, completion rate, per-question skip rate.

*In TypeScript (services):*
- Chi-square test of independence from the contingency table, including expected-count computation and degrees of freedom.
- Two-sample t-test and one-way ANOVA from group-wise sufficient statistics.
- p-values from `jstat` distribution functions. Do not implement these yourself.
- Effect sizes alongside p-values — Cramér's V for chi-square, Cohen's d for t-tests. More informative than significance alone, and reporting them shows statistical maturity.

*Guards (§1.3):*
- Minimum n before reporting anything inferential; expected-cell-count checks before chi-square. Return an explicit `{ status: 'insufficient_data', reason }` rather than a misleading number.
- Do not scan all variable pairs automatically. The user picks the pair.

*Registry:*
- One map from `question_type` to applicable analyses, so adding a type is a one-line change and the API can tell the frontend what is available for each question.

*Snapshot consistency:*
- Run every query for a single dashboard load inside one `REPEATABLE READ` transaction (Appendix A.2). Otherwise a dashboard rendered while responses are arriving reports n=847 on one chart and n=851 on another, and the cross-tabulation does not reconcile with the marginals. Cheap to implement, and a sharp detail to have.

**Test.** This phase has the highest test value in the project. Unit-test every statistical function against values computed independently in scipy or R. Include n=1, all-identical values, a single extreme outlier, and empty input. Integration-test the SQL against a fixture whose correct answers you computed by hand in Phase 3. **A wrong statistic is silent** — it renders as a perfectly plausible number — which is exactly why this needs real tests.

**Done.** Every question type has a working analysis; at least two inferential tests are implemented and verified against an external tool; guards return explicit insufficient-data states; the SQL/application boundary is documented.

**Industry relevance.** Knowing what to push into the database versus what to compute in application code is a recurring architectural judgment, and the sufficient-statistics boundary is a genuinely good general answer.

---

## Phase 10 — Analytics UI

**Goal.** Present the analysis clearly, without doing any mathematics in the browser.

**Why.** The analysis only counts if the owner can read it. This is also where the layering rule gets tested: if a chart component starts computing, the boundary has leaked.

**Concepts.** Data visualization for statistical results, presenting uncertainty honestly, progressive disclosure, choosing chart types by data type.

**Files.** `frontend/src/pages/FormAnalytics.tsx`, `frontend/src/components/charts/`.

**Build.**
- A dashboard: form-level summary, then a card per question rendered by type — bar chart for choice, histogram with mean/median markers for numeric, sample responses with length distribution for text.
- A cross-tabulation view where the owner picks two questions and sees the contingency table, a grouped bar chart, and the test result.
- **Present statistics honestly.** Show n alongside every statistic. Render the insufficient-data state as a clear message, not a blank chart. If you show a p-value, show the effect size and the sample size next to it.
- Recharts or Chart.js; either is fine. The frontend receives computed values and draws them — no aggregation in components.

**Test.** Manual review against the seeded distributions from Phase 3: the correlation you planted should be visible, the skewed rating should look skewed, and the edge-case form should render suppressed states rather than crashing.

**Done.** An owner can open a form and understand its responses without exporting anything; no component contains a statistical calculation.

**Industry relevance.** Honest presentation of uncertainty is an underrated professional skill, and it is what separates a data science project from a chart gallery.

---

## Phase 11 — Query performance, indexes, and views

**Goal.** Measure, optimize, and document the database performance work. For the course, this is a headline deliverable.

**Why.** Indexes chosen without measurement are guesses. This phase converts your Phase 3 baselines into a demonstrated improvement.

**Concepts.** Query planning, `EXPLAIN (ANALYZE, BUFFERS)`, index types and selectivity, composite index column order, covering indexes, partial indexes, materialized views and refresh strategies, expand/contract schema migration.

**Files.** A migration adding indexes; `docs/performance.md` with before/after plans; Postgres configuration for `pg_stat_statements`.

**Build.**
- Enable `pg_stat_statements` and set `log_min_duration_statement` in the Compose Postgres service (see Appendix A.5). Find your slow queries by measurement, not intuition.
- Re-run the Phase 3 baselines now that queries are final. Identify the three slowest.
- Read the plans properly: sequential scans on large tables, nested loops with high row counts, sorts spilling to disk, and rows-estimated versus rows-actual mismatches (a large gap usually means missing statistics or a bad predicate).
- Add indexes with justification. Likely candidates: `answer(question_id)` for per-question aggregation, `answer(response_id)` for response assembly, `response(form_id, submitted_at)` for time series, the partial unique index on `response(form_id, respondent_user_id)`. **Explain composite column order** — leading column should be the equality predicate.
- Measure again and record the plan change. "Sequential scan on 40,000 rows became an index scan; execution time fell from 180 ms to 4 ms" is the sentence you want in your report.
- Add a **materialized view** for one genuinely expensive aggregation, with a refresh strategy (on submission, or scheduled). Discuss the staleness tradeoff. This is the correct answer to a caching problem in a Postgres application, and the reason Redis is unnecessary (§1.11).
- Optionally add a regular view to simplify a frequently repeated join, demonstrating views as abstraction rather than optimization.
- **Perform one expand/contract migration deliberately** (Appendix A.3). Pick a real change — renaming or splitting a column, or extracting question settings into their own table — and execute it as five separate steps with a commit between each, rather than one destructive migration. This is the single most transferable migration practice and it is invisible until you do it once.

**Test.** Confirm results are identical before and after every index (indexes must not change answers). Confirm the materialized view matches its underlying query after refresh. For the expand/contract exercise, confirm that the application still works correctly after *each* of the five steps in isolation — that is the whole point.

**Done.** `docs/performance.md` contains before/after plans for at least three queries with written analysis; indexes are in a migration with comments explaining each one; one expand/contract migration is completed and documented.

**Industry relevance.** Reading query plans is one of the highest-value skills a backend engineer can have, and one of the rarest among juniors.

---

## Phase 12 — Containerization, documentation, and release

**Goal.** Package the application, finish the documentation, and define done.

**Why.** The Dockerfile is best written against a stable app, and documentation written at the end is accurate.

**Concepts.** Multi-stage builds, image size and layer caching, non-root containers, graceful shutdown, documentation as a deliverable.

**Files.** `backend/Dockerfile`, `.dockerignore`, updated `compose.yaml`, `README.md`, `docs/`.

**Build.**
- A multi-stage backend Dockerfile: build stage with dev dependencies compiling TypeScript, runtime stage on a slim base with production dependencies only, running as a non-root user. **Order layers so `package.json` is copied and dependencies installed before source is copied** — this is what makes rebuilds fast, and it is the detail that shows you understand layer caching.
- Add the backend to `compose.yaml` with `depends_on` and a healthcheck, so `docker compose up` starts the whole backend stack. Keep the host workflow for daily development; the container is for reproducibility and demonstration.
- Graceful shutdown: handle `SIGTERM`, stop accepting connections, drain the pool. Small, correct, and frequently missed.
- Documentation pass: README with architecture diagram and setup instructions; `docs/data-model.md` with the final ERD; `docs/api.md` with the endpoint contract; `docs/performance.md`; the full ADR set. If the course wants a report, these are its sections.
- Optionally deploy to Fly.io or Render for a live link. Nice to have, not required.

**Test.** Clone the repository into a clean directory and follow your own README exactly. Whatever breaks is a documentation bug. Do this before you consider the project finished.

**Done.** A fresh clone reaches a working system by following the README alone.

**Industry relevance.** Multi-stage builds, non-root containers, and graceful shutdown are standard production practices, and "can a new person run this from the README" is the real test of project documentation.

---

# Definition of Done

The finished system:

- A user registers, logs in, creates a form with multiple question types, publishes it, and shares it.
- Respondents submit responses, optionally anonymously, with server-side validation and atomic writes.
- The owner — and only the owner — views raw responses and a statistical dashboard.
- The dashboard provides descriptive statistics per question type and at least two inferential tests across questions, with explicit handling for insufficient data.
- Analysis is computed in SQL for aggregation and in the backend for inference, with the boundary documented.
- The schema is in 3NF apart from one deliberate, documented denormalization, with constraints that make invalid states unrepresentable.
- Schema evolution is managed by append-only migrations.
- CI runs lint, typecheck, build, and integration tests against a real Postgres on every pull request.
- Performance work is documented with before/after query plans.

## Checklist

**Database**
- [ ] ERD and written data-model document
- [ ] 3NF with documented, justified denormalization
- [ ] Full constraint set: PK, FK with deliberate `ON DELETE`, unique, `NOT NULL`, `CHECK`
- [ ] Composite FKs preventing cross-question option selection
- [ ] Partial unique index for one-response-per-user
- [ ] Deferrable unique constraint on question ordering
- [ ] Publication-lock trigger
- [ ] Migrations, append-only, with committed schema snapshot
- [ ] Reproducible seed data at realistic volume with planted structure
- [ ] Analytical SQL: joins, `GROUP BY`, `HAVING`, subqueries, CTEs, window functions, `FILTER`, ordered-set aggregates
- [ ] Transactions on multi-table writes, with a stated isolation level and a reason
- [ ] Idempotency key on response submission
- [ ] Answers immutable — no `UPDATE` path on recorded response data
- [ ] Dashboard reads served from a single snapshot
- [ ] One expand/contract migration performed as separate steps
- [ ] `pg_stat_statements` enabled and used to find slow queries
- [ ] A backup restored into a scratch database and verified
- [ ] Indexes justified by measured query plans
- [ ] At least one materialized view with a refresh strategy

**Backend**
- [ ] Three-layer architecture with SQL confined to repositories
- [ ] Fail-fast validated configuration
- [ ] Request validation at the boundary
- [ ] Uniform error contract
- [ ] Structured logging with request ids
- [ ] Sessions, argon2id hashing, secure cookies
- [ ] Authorization enforced in query predicates
- [ ] Statistics: SQL aggregation, application inference, guarded edge cases

**Frontend**
- [ ] Form builder, fill view, response view, analytics dashboard
- [ ] Typed API client, shared DTOs
- [ ] Loading, empty, and error states throughout
- [ ] No statistical computation in components

**Engineering practice**
- [ ] Branches and pull requests with required CI checks
- [ ] Integration tests against a real database, isolated by transaction rollback
- [ ] Unit-tested statistics verified against an external tool
- [ ] Authorization test matrix
- [ ] ADRs for major decisions
- [ ] Multi-stage backend Dockerfile
- [ ] README validated by a clean-clone run

## If time runs short

Cut in this order: Phase 12 (containerization), Phase 11 (performance — though it is course-relevant, so cut it last among these), the second inferential test in Phase 9, then Phase 7 (auth, replaced by a hardcoded owner).

**Never cut Phase 1, Phase 2, Phase 3, or the core of Phase 9.** The schema, the migrations, the realistic data, and the analytics are the project. Everything else is scaffolding around them.

---

# Appendix A — Data-Intensive Systems Practices

These are the ideas from *Designing Data-Intensive Applications* that genuinely apply to a single-node system, plus a few operational practices from outside it. They are collected here rather than scattered through the phases because most of them are ways of thinking rather than tasks.

**First, the honest framing.** The majority of DDIA is about problems this project does not have. Replication, partitioning, consensus, leader election, distributed transactions, and stream processing all exist because one machine is not enough — and one machine is comfortably enough here. Reading those chapters is worthwhile; applying them is not. Being able to say *why* a technique does not apply is a stronger signal than adopting it. The sections below cover the parts that do.

---

## A.1 Your system has two workloads: OLTP and OLAP

Form-filling and form-analyzing are different workloads sharing one database.

| | Form filling | Analytics |
| --- | --- | --- |
| Access pattern | Small writes, point lookups by key | Full scans, aggregation over the whole set |
| Rows touched | A handful | All responses for a form |
| Latency need | Low, user-facing | Tolerant, seconds are fine |
| Wants from storage | Fast row access, integrity | Fast column-wise scanning |

DDIA's observation is that organizations eventually separate these into an operational store and an analytical one, because they want opposite things from storage layout. **You should not separate them** — Postgres handles both fine at your volume, and splitting would add a synchronization problem you cannot justify.

But naming the tension reframes your schema in a way worth putting in your report. Your analytics layer is projecting a normalized OLTP model into a star-schema shape on the fly: `answer` is the fact table, and `question`, `form`, `user`, and time are the dimensions. Every cross-tabulation query is a fact-to-dimension join and a group-by.

**Two things follow.** First, when you write your Phase 11 materialized view, recognize that you are building a pre-aggregated summary table — the classic OLAP optimization — and say so. Second, the honest growth path if analytics ever loaded the system is *a read replica dedicated to analytical queries*, then a separate analytical store. It is not Redis. Being able to state that path, and that you are far below the volume that justifies it, is a better answer than implementing any of it.

## A.2 Isolation levels, and two bugs you will actually hit

Postgres defaults to Read Committed, which permits more anomalies than most people assume. Two of them are live in this project.

**Write skew on "one response per user."** Two concurrent submissions from the same user both run "has this user already responded?", both see no rows, and both insert. The check-then-act pattern is a race, and Read Committed does not stop it because neither transaction modifies what the other read.

The fix is not a longer transaction or a cleverer check. It is the partial unique index from §1.2. This is exactly DDIA's point in the write-skew discussion: the practical defense against these anomalies is a database constraint that makes the bad state unrepresentable, because application-level checking is subject to the exact race it is trying to prevent. This is a much better justification for that index than "it enforces a business rule," and it is the version to put in your report.

**An internally inconsistent dashboard.** A dashboard load fires six analytical queries. Responses are still arriving. Query 1 sees 847 responses; query 4 sees 851. Now your frequency table and your cross-tabulation do not reconcile, the marginals do not sum to the total, and if you are unlucky a percentage exceeds 100.

The fix is one line of intent: run all queries for one dashboard load inside a single `REPEATABLE READ` transaction. Postgres implements this with MVCC snapshot isolation, so every query in the transaction sees the same consistent snapshot of the database, at no locking cost to writers. This costs almost nothing and eliminates a whole class of "why do these two numbers disagree" bugs.

**Worth understanding, not implementing:** `SERIALIZABLE` in Postgres uses serializable snapshot isolation, which detects conflicts optimistically and aborts one transaction rather than locking. That means serializable code must be written to retry on serialization failures. You do not need it here, but knowing that the strongest isolation level trades throughput and retry-handling for correctness is a useful thing to have thought about once.

## A.3 Expand/contract: how schema changes actually happen

This is the most important practice missing from the main roadmap, and it corrects an incomplete statement there. "Migrations are append-only" is true but does not explain *why destructive changes are hard*.

The reason: **schema changes and code deploys are never atomic.** During any deploy there is a window where old code and new code are both running against the same database. If a migration drops a column the old code still reads, the old instances start erroring. So real teams never do a destructive change in one step. They do this:

Renaming `answer.value_text` to `answer.text_value` is not one migration. It is:

1. **Expand.** Add `text_value`. Deploy. Both columns exist; nothing reads the new one.
2. **Dual-write.** Deploy code that writes both columns and still reads the old one. Now every new row is correct in both places.
3. **Backfill.** Copy existing rows into the new column, in batches if the table is large. Data is now consistent everywhere.
4. **Switch reads.** Deploy code that reads the new column. The old column is now written but unread.
5. **Contract.** Stop writing the old column, then drop it in a final migration.

Five steps, four deploys, and at every intermediate point both the old and new versions of the application work correctly. That last property is the whole point.

DDIA frames this as schema evolution and backward/forward compatibility: new code must handle old data, and old code must tolerate data written by new code. The same reasoning applies to API versioning and to message formats between services — which is why learning it here transfers well beyond databases.

**What to do:** perform one of these deliberately in Phase 11, committing between each step and verifying the app works after each. Solo, you will not feel the pain that motivates it, which is exactly why doing it once on purpose is the only way to learn it. Document it in `docs/performance.md` or its own ADR.

## A.4 Derived data, immutability, and idempotency

DDIA draws a hard line between the **system of record** — the authoritative source of truth — and **derived data**, which is anything computable from it. The rule is that derived data must be reconstructible: you should be able to delete all of it and rebuild from the system of record without loss.

In this project:

- **System of record:** `user`, `form`, `question`, `question_option`, `response`, `answer`, `answer_option`.
- **Derived:** every statistic, every materialized view, every cached summary, every chart.

Three consequences:

**Answers should be immutable.** Never `UPDATE` a recorded answer. If you allow respondents to edit submissions, insert a new response and supersede the old one — do not overwrite. Immutable event data means you can always recompute any statistic for any point in time, and it means a bug in your analytics destroys nothing. This also quietly resolves the form-versioning question from §1.2: if responses are immutable and questions are soft-deleted rather than dropped, historical results stay interpretable without full versioning.

**No derived value may become authoritative.** If your materialized view and a fresh aggregation disagree, the aggregation is right and the view is stale. Make sure you can always rebuild — a `REFRESH MATERIALIZED VIEW` that has never been tested from scratch is a liability. Never let a cached statistic be the only place a number exists.

**Submissions need an idempotency key.** Networks retry and users double-click. Without a deduplication key, a retried submission becomes a second response, and duplicated responses corrupt every statistic downstream in a way that is nearly impossible to detect after the fact. The fix is small: the client generates a UUID per submission attempt, the server stores it with a unique constraint, and a repeat arrives as a constraint violation you translate into "already submitted" rather than an error. Exactly-once delivery is impossible; idempotent handling of at-least-once delivery is the standard substitute, and this is the cheapest possible demonstration of it.

**One tension to resolve explicitly.** Immutable answers conflict with "delete my account." Anonymous responses carry no identity and can survive deletion untouched. Identified responses need a stated policy: anonymize in place (null the respondent id, keep the answers) or delete entirely (and accept that historical statistics change). Neither is wrong; failing to decide is. Write it down in an ADR — it is a genuine design decision, and the kind of thing that shows judgment rather than just implementation.

## A.5 Operational practices

Four things that are cheap here and standard in production.

**Observability of the database, not just the app.** Enable `pg_stat_statements` and set `log_min_duration_statement` (start around 200ms) in your Compose Postgres service. The extension aggregates execution statistics per normalized query, so in Phase 11 you can rank queries by total time and find the real hot spots instead of guessing. Guessing which query is slow is unreliable even for experienced engineers; this is how it is actually done.

**Test the restore, not the backup.** `pg_dump` your seeded database, restore it into a scratch database, and run your integration suite against the restored copy. A backup that has never been restored is an assumption. This takes fifteen minutes and it is the operational practice most often skipped in the industry, not just in student projects.

**Reconciliation queries.** Write a small set of queries that check invariants the schema cannot express: every response has answers for all required questions; no answer references a soft-deleted question created after its response; response counts on materialized views match the underlying tables. Run them after seeding and in CI. This is the end-to-end argument — you verify the property at the boundary because you cannot fully trust every layer in between — and it is the same reasoning behind checksums and audit jobs in production systems.

**Bounded resource use.** Two specifics. Your `pg.Pool` has a connection limit and Postgres has `max_connections`; know both numbers and know what happens when the pool is exhausted. And paginate every endpoint that returns a list — a form with 50,000 responses should never be serialized into one JSON array. Unbounded queries are the most common cause of an application that works perfectly in development and falls over the first time real data arrives, which is precisely the failure mode your realistic seed data from Phase 3 exists to expose.