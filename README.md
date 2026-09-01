# Docker / Development

### Start

```bash
docker compose up -d
```

### Diagnostics

```bash
docker ps
```

### Stop

```bash
docker compose down
```

### Stop + Remove Volume

```bash
docker compose down -v
```

## WIP

### Phase 0 — Foundations

* [ ] Root workspace setup
* [ ] ESLint / Prettier
* [ ] `.env` / `.env.example`
* [ ] `.gitignore`
* [ ] CI workflow
* [ ] Architecture Decision Records
* [ ] README setup instructions

### Phase 1 — Data Modeling

* [ ] ERD
* [ ] Define entities and relationships
* [ ] Define question types
* [ ] Decide answer storage model
* [ ] Define constraints
* [ ] Decide form editing / publication behavior
* [ ] Define analytical questions the database must answer

### Phase 2 — Database

* [ ] Replace `init.sql` with migrations
* [ ] Implement schema
* [ ] Implement foreign keys / constraints
* [ ] Implement question ordering
* [ ] Implement publication-lock behavior
* [ ] Create reproducible database reset
* [ ] Generate `schema.sql`

### Phase 3 — Seed Data / SQL

* [ ] Create realistic seed forms
* [ ] Generate thousands of responses
* [ ] Add deliberately interesting statistical structure
* [ ] Write analytical SQL
* [ ] Test aggregates / percentiles / cross-tabs / correlation
* [ ] Record baseline `EXPLAIN ANALYZE` results

### Phase 4 — Backend

* [ ] Node + TypeScript backend
* [ ] PostgreSQL connection pool
* [ ] Configuration validation
* [ ] Routes
* [ ] Services
* [ ] Repositories
* [ ] Request validation
* [ ] Error handling
* [ ] Structured logging
* [ ] Health check
* [ ] Read endpoints

### Phase 5 — Write Path

* [ ] Create / update forms
* [ ] Add / reorder / delete questions
* [ ] Publish forms
* [ ] Submit responses
* [ ] Database transactions
* [ ] Idempotency keys
* [ ] Response validation

### Phase 6 — Frontend

* [ ] Form list
* [ ] Form builder
* [ ] Form fill view
* [ ] Response view
* [ ] Typed API client
* [ ] Loading / empty / error states
* [ ] Frontend ↔ backend integration

### Phase 7 — Authentication

* [ ] User registration
* [ ] Login
* [ ] Password hashing
* [ ] Sessions
* [ ] Authentication middleware
* [ ] Authorization
* [ ] Anonymous responses

### Phase 8 — Testing / CI

* [ ] Unit tests
* [ ] Integration tests with real PostgreSQL
* [ ] API tests
* [ ] Authorization test matrix
* [ ] CI PostgreSQL service
* [ ] Required CI checks

### Phase 9 — Analytics

* [ ] Descriptive statistics
* [ ] Frequency / percentage analysis
* [ ] Mean / median / quartiles
* [ ] Histograms
* [ ] Cross-tabulation
* [ ] Correlation / regression
* [ ] Chi-square test
* [ ] t-test / ANOVA
* [ ] Effect sizes
* [ ] Insufficient-data guards
* [ ] Analysis registry
* [ ] Consistent dashboard snapshot

### Phase 10 — Analytics UI

* [ ] Analytics dashboard
* [ ] Per-question visualizations
* [ ] Cross-question analysis
* [ ] Statistical results
* [ ] Sample sizes / effect sizes
* [ ] Insufficient-data states
* [ ] No statistical calculations in frontend

### Phase 11 — Database Performance

* [ ] `pg_stat_statements`
* [ ] Identify slow queries
* [ ] Add justified indexes
* [ ] Compare `EXPLAIN ANALYZE`
* [ ] Materialized view
* [ ] Regular view
* [ ] Expand / contract migration
* [ ] Document performance improvements
* [ ] Backup / restore test

### Phase 12 — Release

* [ ] Backend Dockerfile
* [ ] Multi-stage build
* [ ] Non-root container
* [ ] Graceful shutdown
* [ ] Full Docker Compose stack
* [ ] Final README
* [ ] Final ERD / documentation
* [ ] Final ADRs
* [ ] Clean-clone test
* [ ] Optional deployment
