# CS348 Project Development Roadmap

## Development Commands

### Docker

**Start PostgreSQL**

```bash
npm run db:up
```

**Stop PostgreSQL**

```bash
npm run db:down
```

**Diagnostics**

```bash
docker ps
```

**Stop + remove database volume**

```bash
docker compose down -v
```

### Database

**Create migration**

```bash
npm run db:new -- migration_name
```

**Apply migrations**

```bash
npm run db:migrate
```

**Check migration status**

```bash
npm run db:status
```

**Rollback latest migration**

```bash
npm run db:rollback
```

**Generate schema snapshot**

```bash
npm run db:schema:dump
```

**Seed development data**

```bash
npm run db:seed
```

**Rebuild database from scratch**

```bash
npm run db:reset
```

### Development

**Start backend + frontend**

```bash
npm run dev
```

**Build shared package**

```bash
npm run build -w @cs348/shared
```

### Testing

**One-time setup**

```bash
docker exec -it cs348-postgres psql -U change-me-user -d cs348 -c "CREATE DATABASE cs348_test;"
docker exec -it cs348-postgres psql -U change-me-user -d cs348 -c "CREATE DATABASE cs348_e2e;"

cp .env.test.example .env.test
cp .env.e2e.example .env.e2e
```

**Run backend integration tests** (Vitest + Supertest, migrates `cs348_test` first)

```bash
npm run test
```

**Backend tests in watch mode**

```bash
npm run test:watch
```

**Run frontend e2e tests** (Playwright, migrates `cs348_e2e` first, spins up real backend + frontend servers)

```bash
npm run test:e2e
```

### Project Checks

```bash
npm run lint

npm run typecheck

npm run format:check

npm run check

npm run build
```
