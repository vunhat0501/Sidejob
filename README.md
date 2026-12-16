# Turborepo Monorepo Guide & Template: Next.js, NestJS & shadcn/ui

This repository serves both as a **production-ready full-stack monorepo** and a **complete step-by-step blueprint** for building a scalable monorepo from scratch using **[Turborepo](https://turborepo.dev/)**, **[Next.js](https://nextjs.org/)**, **[NestJS](https://nestjs.com/)**, **[TypeORM](https://typeorm.io/)**, and **[shadcn/ui](https://ui.shadcn.com/)**.

---

## Table of Contents

- [Turborepo Monorepo Guide \& Template: Next.js, NestJS \& shadcn/ui](#turborepo-monorepo-guide--template-nextjs-nestjs--shadcnui)
  - [Table of Contents](#table-of-contents)
  - [Part 1: Quick Start (Using This Repository As-Is)](#part-1-quick-start-using-this-repository-as-is)
    - [Prerequisites](#prerequisites)
    - [1. Install \& Build Shared Packages](#1-install--build-shared-packages)
    - [2. Configure Environment Variables](#2-configure-environment-variables)
    - [3. Database Setup (Migrations \& Seed)](#3-database-setup-migrations--seed)
    - [4. Run the Monorepo](#4-run-the-monorepo)
  - [Part 2: Project Architecture Overview](#part-2-project-architecture-overview)
    - [Monorepo Structure](#monorepo-structure)
    - [Available Scripts](#available-scripts)
  - [Part 3: Step-by-Step Guide — Building This Monorepo From Scratch](#part-3-step-by-step-guide--building-this-monorepo-from-scratch)
    - [Step 1: Initialize Monorepo with shadcn/ui](#step-1-initialize-monorepo-with-shadcnui)
    - [Step 2: Scaffold \& Wire Up the NestJS App (`apps/api`)](#step-2-scaffold--wire-up-the-nestjs-app-appsapi)
      - [2.1 Scaffold NestJS inside `apps/`](#21-scaffold-nestjs-inside-apps)
      - [2.2 Add Shared TypeScript Config for NestJS](#22-add-shared-typescript-config-for-nestjs)
      - [2.3 Connect `apps/api` to Shared Packages](#23-connect-appsapi-to-shared-packages)
    - [Step 3: Configure Shared ESLint \& Prettier (`@workspace/eslint-config`)](#step-3-configure-shared-eslint--prettier-workspaceeslint-config)
    - [Step 4: Create the Shared Types Package (`@workspace/types`)](#step-4-create-the-shared-types-package-workspacetypes)
    - [Step 5: Configure Centralized Jest Testing (`@workspace/jest-config`)](#step-5-configure-centralized-jest-testing-workspacejest-config)
      - [The Problem It Solves](#the-problem-it-solves)
      - [Setup Steps](#setup-steps)
    - [Step 6: Environment Variable Validation (Zod + T3 Env)](#step-6-environment-variable-validation-zod--t3-env)
      - [Backend (`apps/api/src/config/env.config.ts`)](#backend-appsapisrcconfigenvconfigts)
      - [Frontend (`apps/web/config/env.config.ts`)](#frontend-appswebconfigenvconfigts)
    - [Step 7: NestJS Backend Foundation (TypeORM, Pipes, Filters \& Interceptors)](#step-7-nestjs-backend-foundation-typeorm-pipes-filters--interceptors)
    - [Step 8: BFF Proxy, HttpOnly Cookie Auth \& API Helpers (`apps/web`)](#step-8-bff-proxy-httponly-cookie-auth--api-helpers-appsweb)
      - [8.1 Specific Auth Route Handlers (`apps/web/app/api/auth/*`)](#81-specific-auth-route-handlers-appswebappapiauth)
      - [8.2 Catch-All BFF Proxy (`apps/web/app/api/[...path]/route.ts`)](#82-catch-all-bff-proxy-appswebappapipathroutets)
      - [8.3 Client Component API Client (`apps/web/lib/api.ts`)](#83-client-component-api-client-appsweblibapits)
      - [8.4 Server Component Fetch Helper (`apps/web/lib/server-api.ts`)](#84-server-component-fetch-helper-appsweblibserver-apits)
    - [Step 9: Working with Shared UI Components (`@workspace/ui`)](#step-9-working-with-shared-ui-components-workspaceui)
      - [Adding New Components](#adding-new-components)
      - [Importing Components in `apps/web`](#importing-components-in-appsweb)

---

## Part 1: Quick Start (Using This Repository As-Is)

If you are cloning this repository to start building immediately, follow these steps:

### Prerequisites

- **Node.js** `>= 20`
- **[pnpm](https://pnpm.io/installation)** `10.x` (`npm install -g pnpm`)
- **PostgreSQL** database running locally or hosted (e.g., Neon, Supabase, Docker)
- **NestJS CLI** _(recommended)_: `npm install -g @nestjs/cli`

### 1. Install & Build Shared Packages

```bash
pnpm install

# Build internal packages required by apps/web and apps/api
pnpm build --filter @workspace/jest-config
pnpm build --filter @workspace/types
```

> **Note:** Whenever you add new interfaces or enums to `@workspace/types`, rebuild it (`pnpm build --filter @workspace/types`) or run its watch script (`pnpm --filter @workspace/types dev`).

### 2. Configure Environment Variables

Create a `.env` file in the **root** directory of the workspace:

```env
NODE_ENV=development

# App URLs
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_BACKEND_URL=http://localhost:8008
PORT=8008

# PostgreSQL Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres
DB_NAME=postgres

# JWT Secrets & Expiration (in seconds)
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=900
REFRESH_JWT_SECRET=your_super_secret_refresh_key
REFRESH_JWT_EXPIRES_IN=604800
```

### 3. Database Setup (Migrations & Seed)

```bash
# Run PostgreSQL TypeORM migrations
pnpm --filter api migration:pg:run

# (Optional) Seed initial data
pnpm --filter api seed
```

### 4. Run the Monorepo

```bash
pnpm dev
```

- **Frontend (`apps/web`)**: `http://localhost:3000`
- **Backend (`apps/api`)**: `http://localhost:8008`

---

## Part 2: Project Architecture Overview

### Monorepo Structure

```text
turbo-base/
├── apps/
│   ├── api/                        # NestJS 11 Backend API (Port 8008)
│   │   └── src/
│   │       ├── auth/               # Passport JWT/Local strategies, guards, token interceptor
│   │       ├── user/               # User profile & account endpoints
│   │       ├── posts/              # Posts CRUD, likes & comments
│   │       ├── stories/            # Stories feature module
│   │       ├── bookmarks/          # Saved posts feature module
│   │       ├── social/             # Follow / unfollow & social graph
│   │       ├── common/             # Global AllExceptionFilter, Transform/Timeout interceptors, LoggerMiddleware
│   │       ├── config/             # Zod env validation (env.config.ts) & TypeORM db config
│   │       └── database/           # PostgreSQL DataSource, migrations & seed scripts
│   └── web/                        # Next.js 16 Frontend (App Router, Turbopack, Port 3000)
│       ├── app/
│       │   ├── (protected)/        # Authenticated pages (FYP, Explore, Profile, Account Settings)
│       │   ├── auth/               # Sign-in & Sign-up pages
│       │   └── api/                # BFF Route Handlers (/api/auth/* & catch-all /api/[...path])
│       ├── config/                 # @t3-oss/env-nextjs configuration
│       ├── lib/
│       │   ├── api.ts              # Client-side Axios instance (baseURL: '/api') + 401 refresh queue
│       │   └── server-api.ts       # Server Component fetch helper (serverApi / serverFetch)
│       ├── store/                  # Zustand state management (useAuthStore)
│       └── proxy.tsx               # Next.js request proxy for auth protection & SSR token refresh
└── packages/
    ├── ui/                         # Shared shadcn/ui components & Tailwind CSS v4 styles
    ├── types/                      # Shared TypeScript interfaces, DTO types & enums
    ├── jest-config/                # Centralized Jest configs (base.ts, next.ts, nest.ts)
    ├── eslint-config/              # Shared ESLint 9 flat configs & Prettier base
    └── typescript-config/          # Shared tsconfig.json files (base, nextjs, nestjs, react-library)
```

### Available Scripts

| Command                                          | Scope      | Description                                             |
| :----------------------------------------------- | :--------- | :------------------------------------------------------ |
| `pnpm dev`                                       | Root       | Start all apps in development mode via Turborepo        |
| `pnpm build`                                     | Root       | Build all packages and applications                     |
| `pnpm lint`                                      | Root       | Run ESLint across all workspaces                        |
| `pnpm test`                                      | Root       | Run Jest unit tests across all workspaces               |
| `pnpm format`                                    | Root       | Format all `.ts`, `.tsx`, and `.md` files with Prettier |
| `pnpm --filter web typecheck`                    | `apps/web` | Run TypeScript compiler check (`tsc --noEmit`)          |
| `pnpm --filter api migration:pg:generate <path>` | `apps/api` | Generate a new TypeORM migration from entity changes    |
| `pnpm --filter api migration:pg:run`             | `apps/api` | Run pending PostgreSQL migrations                       |
| `pnpm --filter api migration:pg:revert`          | `apps/api` | Revert the most recent PostgreSQL migration             |
| `pnpm --filter api seed`                         | `apps/api` | Seed PostgreSQL database with sample data               |

---

## Part 3: Step-by-Step Guide — Building This Monorepo From Scratch

Use this section as a reference guide whenever you want to recreate this architecture in a brand-new project.

---

### Step 1: Initialize Monorepo with shadcn/ui

Generate the base Turborepo workspace with `apps/web` and `packages/ui` pre-configured using the official [shadcn/ui monorepo CLI](https://ui.shadcn.com/docs/monorepo):

```bash
pnpm dlx shadcn@latest init --monorepo
```

Use **`pnpm` Catalogs** in `pnpm-workspace.yaml` to keep core dependencies (`typescript`, `zod`, `eslint`, `jest`) synchronized across all apps and packages:

```yaml
# pnpm-workspace.yaml
packages:
  - 'apps/*'
  - 'packages/*'

catalog:
  zod: ^3.25.76
  typescript: ^5.9.3
  eslint: ^9.39.2
  jest: ^30.2.0
  '@types/jest': ^29.5.14
  '@types/node': ^25.1.0
```

---

### Step 2: Scaffold & Wire Up the NestJS App (`apps/api`)

#### 2.1 Scaffold NestJS inside `apps/`

From the `apps/` directory, create the NestJS application without initializing a nested git repository:

```bash
cd apps
nest new api --skip-git --package-manager pnpm
```

#### 2.2 Add Shared TypeScript Config for NestJS

Create `packages/typescript-config/nestjs.json` extending `base.json`:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./base.json",
  "compilerOptions": {
    "module": "commonjs",
    "moduleResolution": "node",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2023",
    "sourceMap": true,
    "incremental": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noImplicitAny": false,
    "strictBindCallApply": false,
    "noFallthroughCasesInSwitch": false
  }
}
```

#### 2.3 Connect `apps/api` to Shared Packages

In `apps/api/package.json`, add the shared configs under `devDependencies`:

```json
{
  "devDependencies": {
    "@workspace/eslint-config": "workspace:*",
    "@workspace/typescript-config": "workspace:*",
    "@workspace/jest-config": "workspace:*",
    "@workspace/types": "workspace:*"
  }
}
```

Update `apps/api/tsconfig.json` to extend `@workspace/typescript-config/nestjs.json` and define path aliases:

```json
{
  "extends": "@workspace/typescript-config/nestjs.json",
  "compilerOptions": {
    "ignoreDeprecations": "5.0",
    "baseUrl": "./",
    "outDir": "./dist",
    "paths": {
      "@workspace/types": ["../../packages/types"],
      "@/*": ["src/*"]
    }
  }
}
```

> **Troubleshooting:** If TypeScript complains that it cannot find newly added config files (like `.prettierrc.mjs` or `jest.config.ts`), explicitly add them to the `include` array in `tsconfig.json` or `tsconfig.build.json`.

---

### Step 3: Configure Shared ESLint & Prettier (`@workspace/eslint-config`)

To maintain consistent formatting and linting across Next.js and NestJS:

1. **Prettier Base Config (`packages/eslint-config/prettier-base.js`)**: Export a shared Prettier config object.
2. **NestJS ESLint Config (`packages/eslint-config/nest.js`)**: Export `nestJsConfig` using ESLint 9 flat config format.
3. **Export in `packages/eslint-config/package.json`**:

   ```json
   {
     "exports": {
       "./base": "./base.js",
       "./next-js": "./next.js",
       "./nest-js": "./nest.js",
       "./prettier-base": "./prettier-base.js",
       "./react-internal": "./react-internal.js"
     }
   }
   ```

4. **Consume in Apps**:
   - In `apps/api/eslint.config.mjs`:

     ```js
     import { nestJsConfig } from '@workspace/eslint-config/nest-js';
     export default [
       ...nestJsConfig,
       { ignores: ['.prettier.mjs', 'eslint.config.mjs'] },
     ];
     ```

   - In `apps/web/eslint.config.js`:

     ```js
     import { nextJsConfig } from '@workspace/eslint-config/next-js';
     export default [
       ...nextJsConfig,
       { ignores: ['.next/**', 'out/**', 'build/**', 'public/**'] },
     ];
     ```

   - In root `.prettierrc.mjs`, `apps/api/.prettierrc.mjs`, and `apps/web/.prettierrc.mjs`, re-export `@workspace/eslint-config/prettier-base`.

---

### Step 4: Create the Shared Types Package (`@workspace/types`)

Share TypeScript interfaces, DTO contracts, and enums between `apps/api` and `apps/web` via `packages/types`.

1. **Create `packages/types/package.json`**:

   ```json
   {
     "name": "@workspace/types",
     "version": "0.0.0",
     "private": true,
     "main": "./dist/index.js",
     "types": "./dist/index.d.ts",
     "scripts": {
       "build": "tsc",
       "dev": "tsc -w"
     },
     "devDependencies": {
       "typescript": "^5.9.3"
     }
   }
   ```

2. **Create `packages/types/tsconfig.json`**:

   ```json
   {
     "extends": "@workspace/typescript-config/base.json",
     "compilerOptions": {
       "declaration": true,
       "declarationMap": true,
       "module": "commonjs",
       "moduleResolution": "Node10",
       "outDir": "dist",
       "rootDir": "src"
     },
     "include": ["src"],
     "exclude": ["node_modules", "dist"]
   }
   ```

3. **Wire up to Next.js and NestJS**:
   - **Next.js (`apps/web/next.config.mjs`)**: Add `'@workspace/types'` to `transpilePackages`:

     ```js
     const nextConfig = {
       transpilePackages: ['@workspace/ui', '@workspace/types'],
     };
     export default nextConfig;
     ```

   - **NestJS (`apps/api/tsconfig.json`)**: Map `"@workspace/types": ["../../packages/types"]` in `compilerOptions.paths`.
   - **Build**: Run `pnpm build --filter @workspace/types`.

> **Tip:** With `"dependsOn": ["^build"]` configured on `dev` in `turbo.json`, running `pnpm dev` automatically builds `@workspace/types` before starting `web` and `api`, and `tsup --watch` rebuilds CJS, ESM, and `.d.ts` outputs on every save.

---

### Step 5: Configure Centralized Jest Testing (`@workspace/jest-config`)

#### The Problem It Solves

- **Next.js** requires a simulated browser environment (`jsdom`) and Next's SWC compiler for React components.
- **NestJS** requires a pure `node` environment and `ts-jest` to compile TypeScript decorators.
- Centralizing Jest in `@workspace/jest-config` keeps test configs DRY and strictly typed via `satisfies Config`.

#### Setup Steps

1. **Create `packages/jest-config/package.json`** exporting `./base`, `./nest`, and `./next` from `./dist/*`.
2. **Create the 4 source files in `packages/jest-config/src/`**:
   - **`base.ts`**: Enables coverage, sets `coverageProvider: 'v8'`, and defaults `testEnvironment: 'jsdom'`.
   - **`nest.ts`**: Overrides `testEnvironment: 'node'`, sets `rootDir: 'src'`, `testRegex: '.*\\.spec\\.ts$'`, and transforms with `ts-jest`.
   - **`next.ts`**: Wraps `baseConfig` with `nextJest({ dir: './' })`, adds `jsx`/`tsx` extensions, and registers `setupFilesAfterEnv: ['<rootDir>/jest.setup.ts']`.
   - **`entry.ts`**: Re-exports `./base`, `./nest`, and `./next`.
3. **Build the package**:

   ```bash
   pnpm build --filter @workspace/jest-config
   ```

4. **Install Frontend Testing Dependencies**:

   ```bash
   pnpm add -D jest jest-environment-jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @types/jest --filter web
   ```

5. **Configure `apps/web`**:
   - Create `apps/web/jest.config.ts`:

     ```ts
     import nextConfig from '@workspace/jest-config/next';
     export default nextConfig;
     ```

   - Create `apps/web/jest.setup.ts` containing `import '@testing-library/jest-dom';`.
   - Add `"types": ["jest"]` and include `./jest.config.ts`, `./jest.setup.ts`, and `__tests__/**/*` in `apps/web/tsconfig.json`.

6. **Register Test Tasks in `turbo.json`**:

   ```json
   {
     "tasks": {
       "test": {},
       "test:watch": {
         "cache": false,
         "persistent": true
       }
     }
   }
   ```

---

### Step 6: Environment Variable Validation (Zod + T3 Env)

Never allow an app to boot with missing or malformed environment variables.

#### Backend (`apps/api/src/config/env.config.ts`)

Uses `dotenv` + `zod` and resolves `.env` from the monorepo root using `process.cwd()` (so paths remain consistent even after compiling to `dist/`):

```ts
import { config } from 'dotenv';
import { resolve } from 'path';
import z from 'zod';

const envPath = resolve(process.cwd(), '../../.env');
config({ path: envPath });

const envSchema = z.object({
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().url(),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  JWT_SECRET: z.string().default('secret'),
  JWT_EXPIRES_IN: z.coerce.number().default(300),
  REFRESH_JWT_SECRET: z.string().default('secret'),
  REFRESH_JWT_EXPIRES_IN: z.coerce.number().default(604800),
});

export const env = envSchema.parse(process.env);
```

#### Frontend (`apps/web/config/env.config.ts`)

Uses `@t3-oss/env-nextjs` and `zod` to separate server-only and `NEXT_PUBLIC_*` client variables:

```ts
import { createEnv } from '@t3-oss/env-nextjs';
import z from 'zod';

export const env = createEnv({
  server: {
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
  },
  client: {
    NEXT_PUBLIC_BACKEND_URL: z.string().url().default('http://localhost:8008'),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL,
  },
});
```

Remember to declare global environment variables in `turbo.json` under `"globalEnv": ["NODE_ENV"]`.

---

### Step 7: NestJS Backend Foundation (TypeORM, Pipes, Filters & Interceptors)

1. **Database Module & TypeORM (`apps/api/src/database/`)**:
   - Co-locate entities inside their respective feature modules (Domain-Driven Design) and load them via `autoLoadEntities: true` in `postgres-database.module.ts`.
   - Maintain a standalone `data-source.ts` for the TypeORM CLI (`migration:pg:generate`, `migration:pg:run`, `migration:pg:revert`).
   - _Important:_ Never enable `synchronize: true` in production.

2. **Global Validation Pipe (`apps/api/src/main.ts`)**:

   ```ts
   app.useGlobalPipes(
     new ValidationPipe({
       transform: true, // Auto-transform payloads to DTO instances
       whitelist: true, // Strip properties without DTO decorators
       forbidNonWhitelisted: true, // Reject requests containing unknown properties
     }),
   );
   ```

3. **Global Exception Filter, Interceptors & Middleware (`apps/api/src/app.module.ts`)**:
   - **`AllExceptionFilter`**: Catches unhandled exceptions and extracts structured `class-validator` error arrays via `exception.getResponse()`.
   - **`TransformInterceptor`**: Wraps controller return values into `{ data: ... }` for consistent frontend parsing.
   - **`TimeoutInterceptor`**: Throws `RequestTimeoutException` when requests exceed the threshold.
   - **`LoggerMiddleware`**: Logs incoming HTTP methods, routes, status codes, and response times.

---

### Step 8: BFF Proxy, HttpOnly Cookie Auth & API Helpers (`apps/web`)

Instead of exposing JWTs in `localStorage` or writing manual Next.js API routes for every backend endpoint, `apps/web` uses a **Backend-for-Frontend (BFF) Proxy architecture**:

```text
Client Component -> api.post('/posts')
  -> Browser calls http://localhost:3000/api/posts (HttpOnly cookie sent automatically)
  -> Next.js Catch-All Route (app/api/[...path]/route.ts)
  -> Reads access_token cookie & sets Header "Authorization: Bearer <token>"
  -> Forwards to NestJS Backend (http://localhost:8008/posts)
```

#### 8.1 Specific Auth Route Handlers (`apps/web/app/api/auth/*`)

- `/api/auth/signin`, `/api/auth/refresh`, `/api/auth/signout`, `/api/auth/signup` communicate with NestJS `/auth/*` and manage `HttpOnly` cookies (`access_token` and `refresh_token`) via `cookies()` from `next/headers`.

#### 8.2 Catch-All BFF Proxy (`apps/web/app/api/[...path]/route.ts`)

Any request to `/api/*` that doesn't match `/api/auth/*` falls through to `app/api/[...path]/route.ts`, which extracts `req.cookies.get('access_token')`, attaches `Authorization: Bearer ${accessToken}`, and forwards the method, query string, headers, and body to `${env.NEXT_PUBLIC_BACKEND_URL}/${path}`.

#### 8.3 Client Component API Client (`apps/web/lib/api.ts`)

Used in `'use client'` components and Zustand stores:

- Configured with `baseURL: '/api'` and `withCredentials: true`.
- Includes an automatic **401 Refresh Queue Interceptor**: when an `access_token` expires, it pauses concurrent requests, calls `POST /api/auth/refresh`, and replays the failed requests seamlessly.

```tsx
// Usage in any Client Component ('use client')
import { api } from '@/lib/api';

const response = await api.get('/posts?page=1&limit=12');
await api.post('/posts', { title: 'My new post', status: 'public' });
```

#### 8.4 Server Component Fetch Helper (`apps/web/lib/server-api.ts`)

Because relative URLs like `/api` don't exist in the Node.js server runtime without a host, **Server Components** use `serverApi` (or `serverFetch`) from `@/lib/server-api`:

- Automatically reads `access_token` from `next/headers` `cookies()`.
- Calls `env.NEXT_PUBLIC_BACKEND_URL` directly with `Authorization: Bearer ${accessToken}`.

```tsx
// Usage in any Server Component (e.g. app/(protected)/profile/[userName]/page.tsx)
import { serverApi } from '@/lib/server-api';

const res = await serverApi.get(`/users/profile/${userName}`, {
  cache: 'no-store',
});
const { data: profileData } = await res.json();
```

---

### Step 9: Working with Shared UI Components (`@workspace/ui`)

All `shadcn/ui` components live in `packages/ui/src/components` and are styled with Tailwind CSS v4 (`packages/ui/src/styles/globals.css`).

#### Adding New Components

Run the `shadcn` CLI from the root directory pointing to `apps/web`:

```bash
pnpm dlx shadcn@latest add dialog -c apps/web
```

This places the component directly into `packages/ui/src/components/dialog.tsx`.

#### Importing Components in `apps/web`

```tsx
import { Button } from '@workspace/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog';
```
