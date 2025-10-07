## Cognitive Games Monorepo

Apps:
- `apps/api`: Fastify + Prisma (SQLite) API
- `apps/web`: Next.js (App Router) + Tailwind UI

Packages:
- `packages/shared`: Shared TypeScript types

### Quick start

1) Install deps
```
npm i
```

2) Configure API env and run migrations (already defaulted to SQLite)
```
cd apps/api
cp .env.example .env  # ensure DATABASE_URL and PORT
npx prisma generate
npx prisma migrate deploy
```

3) Run dev servers
```
npm run dev:api
npm run dev:web
```

### Usage (dev auth)
1) Open Web: http://localhost:3000
2) Click "Entrar (dev)" and enter any email (e.g., demo@example.com)
3) The dashboard shows your streak and today’s training. Click "Completar día" to record completion.

### Environment
- API: apps/api/.env (DATABASE_URL, PORT)
- Web: apps/web/.env.local (NEXT_PUBLIC_API_URL=http://localhost:4000)



