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

### Project Checks

```bash
npm run lint

npm run typecheck

npm run format:check

npm run check

npm run build
```
