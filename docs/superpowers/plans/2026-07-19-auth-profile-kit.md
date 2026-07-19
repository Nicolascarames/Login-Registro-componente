# Auth + Profile Kit (core library) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the standalone `src/kit/` library in `Login-Registro-componente` — a React+Vite+Tailwind clone of BabIA's login/register design plus a configurable profile+roles system — with a live preview app, ready to be copied into other projects by a later scaffolding skill.

**Architecture:** Pure, framework-light kit under `src/kit/` (components, hooks, a SQL generator, a Supabase client factory, a config-driven theme) consumed by a thin preview app at the repo root. Every visual/text/backend detail is driven by one `AuthKitConfig` object — no component hardcodes copy, colors, or a Supabase project.

**Tech Stack:** React 18, TypeScript, Vite 5, Tailwind CSS 3, `@supabase/supabase-js` ^2.108, Vitest + React Testing Library, `lucide-react`.

## Global Constraints

- Kit code lives entirely under `src/kit/` and must not import anything from outside that folder (it has to be copyable as a unit).
- No runtime npm/git package — this plan produces source to be copied+templated later, not a published package.
- The kit never provisions Supabase projects; it only connects to one via a URL + anon key already supplied.
- `profiles` never stores `email` — email lives in `auth.users`, edited via `supabase.auth.updateUser({ email })`.
- Roles are an ordered array, lowest privilege first (e.g. `["user", "mid", "admin"]`); privilege comparisons rely on Postgres enum ordering matching array order.
- RLS must be enabled on every new table; only the `anon` key is ever used client-side; `service_role` is never written to any file in this repo.
- Out of scope for this plan: i18n/multi-language, CAPTCHA, MFA, new-project provisioning, the `/generar_login` skill itself (separate plan).
- No footer/nav chrome in the kit — that's each host project's own layout, not the kit's job.

---

### Task 1: Project scaffold (Vite + React + TS + Tailwind + Vitest)

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `postcss.config.js`
- Create: `tailwind.config.js`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/index.css`
- Create: `src/App.tsx`
- Create: `src/setupTests.ts`
- Create: `src/App.test.tsx`
- Create: `.gitignore`
- Create: `.env.example`

**Interfaces:**
- Produces: a working `npm run dev` / `npm run build` / `npm test` pipeline every later task relies on. Tailwind tokens `bg-surface`, `bg-brand-gray`, `text-brand`, `shadow-card` and CSS vars `--color-btn-primary-bg`, `--color-btn-primary-text`, `--shadow-card`, `--brand-rgb`, `--color-brand`, `--color-surface` are available to every component from Task 7 onward.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "login-registro-componente",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "description": "Clon reutilizable del login/registro/perfil de BabIA — kit React+Vite+Tailwind configurable por proyecto.",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.108.2",
    "lucide-react": "^0.454.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.3",
    "autoprefixer": "^10.4.20",
    "jsdom": "^25.0.1",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.14",
    "typescript": "^5.6.3",
    "vite": "^5.4.10",
    "vitest": "^2.1.4"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 3: Create `vite.config.ts`**

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.ts",
  },
});
```

- [ ] **Step 4: Create `postcss.config.js`**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 5: Create `tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "var(--color-surface)",
        "brand-gray": "var(--color-surface)",
        brand: "rgb(var(--brand-rgb) / <alpha-value>)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 6: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Login-Registro-componente — preview</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Create `src/main.tsx`**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 8: Create `src/index.css`**

`src/kit/config/theme.css` (created in Task 2, Step 1) holds the actual design tokens — kept inside `src/kit/` so the whole visual theme travels with the kit when it's copied elsewhere. This file just pulls Tailwind in and imports that stylesheet for the preview app's own use.

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
@import "./kit/config/theme.css";

body {
  @apply bg-black text-white antialiased;
}

input::placeholder,
textarea::placeholder {
  color: rgba(255, 255, 255, 0.22);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.spin {
  animation: spin 1s linear infinite;
}
```

> Note: this file imports `./kit/config/theme.css`, which does not exist until Task 2 Step 1 creates it — `npm test` (Step 15 below) does not touch CSS, so this is safe, but `npm run dev`/`npm run build` won't have real styling until Task 2 lands. That's fine; Task 1's only job is a working dev/test pipeline.

- [ ] **Step 9: Create `src/App.tsx` (placeholder, replaced in Task 13)**

```tsx
export default function App() {
  return (
    <div className="p-8 text-white">
      Login-Registro-componente preview — pendiente (Task 13)
    </div>
  );
}
```

- [ ] **Step 10: Create `src/setupTests.ts`**

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 11: Create `.gitignore`**

```
node_modules
dist
.env
.env.local
```

- [ ] **Step 12: Create `.env.example`**

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

- [ ] **Step 13: Install dependencies**

Run: `npm install`
Expected: installs without errors, creates `package-lock.json`.

- [ ] **Step 14: Write the smoke test — `src/App.test.tsx`**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the preview placeholder", () => {
    render(<App />);
    expect(screen.getByText(/Login-Registro-componente preview/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 15: Run tests to verify the pipeline works**

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 16: Commit**

```bash
git add package.json tsconfig.json vite.config.ts postcss.config.js tailwind.config.js index.html src .gitignore .env.example package-lock.json
git commit -m "chore: scaffold Vite+React+TS+Tailwind+Vitest project"
```

---

### Task 2: Kit config types + example config + `KitProvider`

**Files:**
- Create: `src/kit/types.ts`
- Create: `src/kit/config/theme.css`
- Create: `src/kit/config/kit.config.example.ts`
- Create: `src/kit/context/KitProvider.tsx`
- Test: `src/kit/context/KitProvider.test.tsx`

**Interfaces:**
- Produces: `AuthKitConfig` type (and its sub-types `AuthKitTexts`, `AuthVariant`, `SocialMode`, `SocialProvider`) from `src/kit/types.ts`; `KitProvider({ config, client, children })` component and `useAuthKitConfig()` hook (returns `{ config: AuthKitConfig; client: SupabaseClient }`, throws if used outside `KitProvider`) from `src/kit/context/KitProvider.tsx`. Every later kit hook/component consumes `useAuthKitConfig()`.
- Consumes: nothing from earlier tasks except the project scaffold.

- [ ] **Step 1: Create `src/kit/types.ts`**

```ts
export type AuthVariant = "split" | "centered";
export type SocialMode = "hidden" | "placeholder" | "enabled";
export type SocialProvider = "google" | "github";

export interface AuthKitTexts {
  loginTitle: string;
  loginSubtitle: string;
  signupTitle: string;
  signupSubtitle: string;
  heroLoginTitle: string;
  heroSignupTitle: string;
  heroSubtitle: string;
  steps: [string, string, string];
  forgotTitle: string;
  forgotSubtitle: string;
  emailLabel: string;
  passwordLabel: string;
  firstNameLabel: string;
  lastNameLabel: string;
  passwordHint: string;
  submitLogin: string;
  submitSignup: string;
  submitForgot: string;
  switchToSignup: string;
  switchToLogin: string;
  signupPromptText: string;
  loginPromptText: string;
  backToLogin: string;
  forgotLink: string;
  confirmEmailInfo: string;
  genericAuthError: string;
  invalidEmailError: string;
  passwordTooShortError: string;
  firstNameRequiredError: string;
  resetSentInfo: string;
  resetFailedError: string;
  socialPlaceholderMessage: string;
}

export interface AuthKitBrand {
  name: string;
  logoIcon?: string;
}

export interface AuthKitConfig {
  brand: AuthKitBrand;
  auth: {
    variant: AuthVariant;
    heroMediaType: "video" | "image";
    heroMediaSrc: string;
    heroGradient: string;
    texts: AuthKitTexts;
  };
  social: {
    mode: SocialMode;
    providers: SocialProvider[];
  };
  supabase: {
    url: string;
    anonKey: string;
    schema: string;
  };
  roles: string[];
  storageBucket: string;
}
```

- [ ] **Step 2: Create `src/kit/config/theme.css`**

The kit's actual design tokens live here, not in the repo-root `src/index.css` — this keeps `src/kit/` copyable as a self-contained unit (Global Constraints). A host project that copies `src/kit/` imports this file from its own global CSS and merges the three custom Tailwind tokens it references (`surface`, `brand-gray`, `brand`, `shadow-card` — see `tailwind.config.js`) into its own config; that per-project wiring is the job of the separately-planned `/generar_login` skill, not this repo.

```css
:root {
  --color-bg: #000000;
  --color-surface: #1a1a1a;
  --brand-rgb: 124 92 255;
  --color-brand: #7c5cff;
  --color-btn-primary-bg: #ffffff;
  --color-btn-primary-text: #000000;
  --shadow-card: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}
```

- [ ] **Step 3: Create `src/kit/config/kit.config.example.ts`**

```ts
import type { AuthKitConfig } from "../types";

export const authKitConfig: AuthKitConfig = {
  brand: {
    name: "BabIA",
    logoIcon: "Moon",
  },
  auth: {
    variant: "split",
    heroMediaType: "video",
    heroMediaSrc:
      "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260506_081238_406ed0e3-5d83-436e-a512-0bbff7ec5b95.mp4",
    heroGradient: "linear-gradient(180deg,#b9a7ff 0%,#6a3fd6 28%,#1a1140 62%,#000 100%)",
    texts: {
      loginTitle: "Welcome back",
      loginSubtitle: "Log in to continue to your studio.",
      signupTitle: "Create New Profile",
      signupSubtitle: "Input your basic details to begin the journey.",
      heroLoginTitle: "Welcome back",
      heroSignupTitle: "Join BabIA",
      heroSubtitle: "Follow these 3 quick phases to activate your space.",
      steps: ["Register your identity", "Configure your studio", "Finalize your profile"],
      forgotTitle: "Reset password",
      forgotSubtitle: "Enter your email and we'll send you a reset link.",
      emailLabel: "Email",
      passwordLabel: "Password",
      firstNameLabel: "First Name",
      lastNameLabel: "Last Name",
      passwordHint: "Requires at least 8 symbols.",
      submitLogin: "Log in",
      submitSignup: "Create Account",
      submitForgot: "Send reset link",
      switchToSignup: "Sign up",
      switchToLogin: "Log in",
      signupPromptText: "New here? ",
      loginPromptText: "Member of the team? ",
      backToLogin: "Back to log in",
      forgotLink: "Forgot password?",
      confirmEmailInfo: "Account created! Check your email to confirm before logging in.",
      genericAuthError: "Authentication failed. Please try again.",
      invalidEmailError: "Please enter a valid email address.",
      passwordTooShortError: "Password must be at least 8 characters.",
      firstNameRequiredError: "Please enter your first name.",
      resetSentInfo: "Check your inbox — we sent you a reset link.",
      resetFailedError: "Could not send reset email. Please try again.",
      socialPlaceholderMessage:
        "Sign in with Google and GitHub is coming soon. Please use your email and password for now.",
    },
  },
  social: {
    mode: "placeholder",
    providers: ["google", "github"],
  },
  supabase: {
    // Fallbacks let the preview app boot (and show the design) even with no .env —
    // createClient() throws synchronously on an empty URL. Real auth calls will fail
    // gracefully (caught by useAuth) until real values are supplied.
    url: import.meta.env.VITE_SUPABASE_URL || "https://placeholder.supabase.co",
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "placeholder-anon-key",
    schema: "public",
  },
  roles: ["user", "mid", "admin"],
  storageBucket: "login-registro-componente-avatars",
};
```

- [ ] **Step 4: Create `src/kit/context/KitProvider.tsx`**

```tsx
import { createContext, useContext, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthKitConfig } from "../types";

interface KitContextValue {
  config: AuthKitConfig;
  client: SupabaseClient;
}

const KitContext = createContext<KitContextValue | null>(null);

interface KitProviderProps extends KitContextValue {
  children: ReactNode;
}

export function KitProvider({ config, client, children }: KitProviderProps) {
  return <KitContext.Provider value={{ config, client }}>{children}</KitContext.Provider>;
}

export function useAuthKitConfig(): KitContextValue {
  const ctx = useContext(KitContext);
  if (!ctx) {
    throw new Error("useAuthKitConfig must be used within a KitProvider");
  }
  return ctx;
}
```

- [ ] **Step 5: Write the failing test — `src/kit/context/KitProvider.test.tsx`**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { KitProvider, useAuthKitConfig } from "./KitProvider";
import { authKitConfig } from "../config/kit.config.example";

const fakeClient = {} as SupabaseClient;

function Consumer() {
  const { config, client } = useAuthKitConfig();
  return (
    <div>
      <span>{config.brand.name}</span>
      <span>{client === fakeClient ? "same-client" : "different-client"}</span>
    </div>
  );
}

describe("KitProvider", () => {
  it("exposes config and client to descendants", () => {
    render(
      <KitProvider config={authKitConfig} client={fakeClient}>
        <Consumer />
      </KitProvider>
    );
    expect(screen.getByText("BabIA")).toBeInTheDocument();
    expect(screen.getByText("same-client")).toBeInTheDocument();
  });

  it("throws when used outside a KitProvider", () => {
    function Broken() {
      useAuthKitConfig();
      return null;
    }
    expect(() => render(<Broken />)).toThrow("useAuthKitConfig must be used within a KitProvider");
  });
});
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test -- KitProvider`
Expected: PASS (2 tests).

- [ ] **Step 7: Commit**

```bash
git add src/kit/types.ts src/kit/config/theme.css src/kit/config/kit.config.example.ts src/kit/context/KitProvider.tsx src/kit/context/KitProvider.test.tsx
git commit -m "feat(kit): add AuthKitConfig type, theme tokens, example config and KitProvider"
```

---

### Task 3: SQL generator (`generateAuthSql`)

**Files:**
- Create: `src/kit/sql/generateAuthSql.ts`
- Test: `src/kit/sql/generateAuthSql.test.ts`

**Interfaces:**
- Produces: `generateAuthSql(options: GenerateAuthSqlOptions): string` and `GenerateAuthSqlOptions { schema: string; roles: string[]; bucket: string }`, both exported from `src/kit/sql/generateAuthSql.ts`. This is the function the (future, separate-plan) `/generar_login` skill calls to produce the migration file.
- Consumes: nothing from earlier tasks — pure function, no React, no Supabase client.

- [ ] **Step 1: Write the failing tests — `src/kit/sql/generateAuthSql.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { generateAuthSql } from "./generateAuthSql";

describe("generateAuthSql", () => {
  it("generates public-schema SQL without a schema-create statement", () => {
    const sql = generateAuthSql({ schema: "public", roles: ["user", "mid", "admin"], bucket: "acme-avatars" });
    expect(sql).not.toContain("create schema if not exists public;");
    expect(sql).toContain("create type public.app_role as enum ('user', 'mid', 'admin');");
    expect(sql).toContain("role public.app_role not null default 'user'");
    expect(sql).toContain("role = 'admin'");
    expect(sql).toContain("'acme-avatars'");
    expect(sql).toContain("public.is_admin()");
  });

  it("generates a schema-create statement for a custom schema", () => {
    const sql = generateAuthSql({ schema: "acme", roles: ["user", "admin"], bucket: "acme-avatars" });
    expect(sql).toContain("create schema if not exists acme;");
    expect(sql).toContain("create type acme.app_role as enum ('user', 'admin');");
    expect(sql).toContain("acme.is_admin()");
  });

  it("throws with fewer than 2 roles", () => {
    expect(() => generateAuthSql({ schema: "public", roles: ["admin"], bucket: "x-avatars" })).toThrow(
      /at least 2 entries/
    );
  });

  it("throws with an invalid schema name", () => {
    expect(() =>
      generateAuthSql({ schema: "Acme-1", roles: ["user", "admin"], bucket: "x-avatars" })
    ).toThrow(/Invalid schema name/);
  });

  it("throws with duplicate role names", () => {
    expect(() =>
      generateAuthSql({ schema: "public", roles: ["user", "user", "admin"], bucket: "x-avatars" })
    ).toThrow(/Duplicate role name/);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- generateAuthSql`
Expected: FAIL with "Cannot find module './generateAuthSql'" (file doesn't exist yet).

- [ ] **Step 3: Implement `src/kit/sql/generateAuthSql.ts`**

```ts
export interface GenerateAuthSqlOptions {
  schema: string;
  roles: string[];
  bucket: string;
}

const IDENTIFIER_RE = /^[a-z][a-z0-9_]*$/;

function assertValidOptions({ schema, roles, bucket }: GenerateAuthSqlOptions): void {
  if (!IDENTIFIER_RE.test(schema)) {
    throw new Error(
      `Invalid schema name: "${schema}". Use lowercase letters, digits and underscores, starting with a letter.`
    );
  }
  if (roles.length < 2) {
    throw new Error("roles must contain at least 2 entries (lowest privilege first, highest last).");
  }
  const seen = new Set<string>();
  for (const role of roles) {
    if (!IDENTIFIER_RE.test(role)) {
      throw new Error(
        `Invalid role name: "${role}". Use lowercase letters, digits and underscores, starting with a letter.`
      );
    }
    if (seen.has(role)) {
      throw new Error(`Duplicate role name: "${role}".`);
    }
    seen.add(role);
  }
  if (!IDENTIFIER_RE.test(bucket.replace(/-/g, "_"))) {
    throw new Error(`Invalid bucket name: "${bucket}".`);
  }
}

export function generateAuthSql(options: GenerateAuthSqlOptions): string {
  assertValidOptions(options);
  const { schema, roles, bucket } = options;
  const rolesCsv = roles.map((r) => `'${r}'`).join(", ");
  const lowestRole = roles[0];
  const topRole = roles[roles.length - 1];
  const schemaCreate = schema === "public" ? "" : `create schema if not exists ${schema};\n\n`;

  return `-- Auto-generated by generateAuthSql — auth + profile + roles for schema "${schema}".
-- Roles (lowest to highest privilege): ${roles.join(", ")}.

${schemaCreate}do $$ begin
  create type ${schema}.app_role as enum (${rolesCsv});
exception when duplicate_object then null;
end $$;

create table if not exists ${schema}.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  first_name text,
  last_name text,
  avatar_url text,
  role ${schema}.app_role not null default '${lowestRole}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table ${schema}.profiles enable row level security;

create or replace function ${schema}.get_my_role()
returns ${schema}.app_role
language sql security definer stable
set search_path = ${schema}, public
as $$
  select role from ${schema}.profiles where id = auth.uid();
$$;

create or replace function ${schema}.is_admin()
returns boolean
language sql security definer stable
set search_path = ${schema}, public
as $$
  select exists (
    select 1 from ${schema}.profiles where id = auth.uid() and role = '${topRole}'
  );
$$;

create or replace function ${schema}.is_role_at_least(min_role ${schema}.app_role)
returns boolean
language sql security definer stable
set search_path = ${schema}, public
as $$
  select exists (
    select 1 from ${schema}.profiles where id = auth.uid() and role >= min_role
  );
$$;

create or replace function ${schema}.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ${schema}, public
as $$
begin
  insert into ${schema}.profiles (id, username, first_name, last_name, role)
  values (
    new.id,
    split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 6),
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    '${lowestRole}'
  );
  return new;
end;
$$;

drop trigger if exists ${schema}_handle_new_user on auth.users;
create trigger ${schema}_handle_new_user
  after insert on auth.users
  for each row execute function ${schema}.handle_new_user();

create or replace function ${schema}.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on ${schema}.profiles;
create trigger set_profiles_updated_at
  before update on ${schema}.profiles
  for each row execute function ${schema}.set_updated_at();

create or replace function ${schema}.prevent_role_change()
returns trigger
language plpgsql security definer
set search_path = ${schema}, public
as $$
begin
  if new.role is distinct from old.role and not ${schema}.is_admin() then
    raise exception 'Only an admin can change a user role';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_role_change on ${schema}.profiles;
create trigger enforce_role_change
  before update on ${schema}.profiles
  for each row execute function ${schema}.prevent_role_change();

drop policy if exists "${schema}_profiles_select_all" on ${schema}.profiles;
create policy "${schema}_profiles_select_all"
  on ${schema}.profiles for select using (true);

drop policy if exists "${schema}_profiles_insert_own" on ${schema}.profiles;
create policy "${schema}_profiles_insert_own"
  on ${schema}.profiles for insert with check (auth.uid() = id);

drop policy if exists "${schema}_profiles_update_own" on ${schema}.profiles;
create policy "${schema}_profiles_update_own"
  on ${schema}.profiles for update
  using (auth.uid() = id);

drop policy if exists "${schema}_profiles_update_admin" on ${schema}.profiles;
create policy "${schema}_profiles_update_admin"
  on ${schema}.profiles for update
  using (${schema}.is_admin());

drop policy if exists "${schema}_profiles_delete_admin" on ${schema}.profiles;
create policy "${schema}_profiles_delete_admin"
  on ${schema}.profiles for delete using (${schema}.is_admin());

insert into storage.buckets (id, name, public)
values ('${bucket}', '${bucket}', true)
on conflict (id) do nothing;

drop policy if exists "${bucket}_public_read" on storage.objects;
create policy "${bucket}_public_read"
  on storage.objects for select using (bucket_id = '${bucket}');

drop policy if exists "${bucket}_write_own" on storage.objects;
create policy "${bucket}_write_own"
  on storage.objects for insert
  with check (bucket_id = '${bucket}' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "${bucket}_update_own" on storage.objects;
create policy "${bucket}_update_own"
  on storage.objects for update
  using (bucket_id = '${bucket}' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "${bucket}_delete_own" on storage.objects;
create policy "${bucket}_delete_own"
  on storage.objects for delete
  using (bucket_id = '${bucket}' and (storage.foldername(name))[1] = auth.uid()::text);

-- Manual step (dashboard, not SQL): Auth settings → enable "Leaked password protection",
-- "Confirm email", and "Secure email change". Never store the service_role key in this repo.
-- Bootstrap your first admin manually:
--   update ${schema}.profiles set role = '${topRole}' where username = 'YOUR_USERNAME';
`;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- generateAuthSql`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/sql/generateAuthSql.ts src/kit/sql/generateAuthSql.test.ts
git commit -m "feat(kit): add generateAuthSql SQL migration generator"
```

---

### Task 4: Supabase client factory

**Files:**
- Create: `src/kit/lib/supabaseClient.ts`
- Test: `src/kit/lib/supabaseClient.test.ts`

**Interfaces:**
- Consumes: `AuthKitConfig["supabase"]` shape (`{ url, anonKey, schema }`) from `src/kit/types.ts` (Task 2).
- Produces: `createAuthKitClient(config: AuthKitConfig["supabase"]): SupabaseClient`, used by the preview app (Task 13) and, later, by every project the kit is copied into.

- [ ] **Step 1: Write the failing test — `src/kit/lib/supabaseClient.test.ts`**

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const createClientMock = vi.fn(() => ({ mocked: true }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => createClientMock(...args),
}));

import { createAuthKitClient } from "./supabaseClient";

describe("createAuthKitClient", () => {
  beforeEach(() => {
    createClientMock.mockClear();
  });

  it("creates a plain client for the public schema", () => {
    createAuthKitClient({ url: "https://x.supabase.co", anonKey: "anon-key", schema: "public" });
    expect(createClientMock).toHaveBeenCalledWith("https://x.supabase.co", "anon-key", undefined);
  });

  it("passes db.schema for a custom schema", () => {
    createAuthKitClient({ url: "https://x.supabase.co", anonKey: "anon-key", schema: "acme" });
    expect(createClientMock).toHaveBeenCalledWith("https://x.supabase.co", "anon-key", {
      db: { schema: "acme" },
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- supabaseClient`
Expected: FAIL with "Cannot find module './supabaseClient'".

- [ ] **Step 3: Implement `src/kit/lib/supabaseClient.ts`**

```ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuthKitConfig } from "../types";

export function createAuthKitClient(config: AuthKitConfig["supabase"]): SupabaseClient {
  const options = config.schema === "public" ? undefined : { db: { schema: config.schema } };
  return createClient(config.url, config.anonKey, options);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- supabaseClient`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/lib/supabaseClient.ts src/kit/lib/supabaseClient.test.ts
git commit -m "feat(kit): add createAuthKitClient factory"
```

---

### Task 5: `useAuth` hook

**Files:**
- Create: `src/kit/hooks/useAuth.ts`
- Test: `src/kit/hooks/useAuth.test.ts`

**Interfaces:**
- Consumes: `useAuthKitConfig()` from `src/kit/context/KitProvider.tsx` (Task 2), specifically `client.auth.*`.
- Produces: `useAuth(): UseAuthResult` where `UseAuthResult = { user: User | null; session: Session | null; loading: boolean; signUp(input: SignUpInput): Promise<void>; signIn(input: SignInInput): Promise<void>; signOut(): Promise<void>; resetPassword(email: string): Promise<void> }`, `SignUpInput = { firstName: string; lastName: string; email: string; password: string }`, `SignInInput = { email: string; password: string }`, and `EmailConfirmationRequiredError` (an `Error` subclass) — all from `src/kit/hooks/useAuth.ts`. Task 8 (`AuthCard`) consumes all of these.

- [ ] **Step 1: Write the failing tests — `src/kit/hooks/useAuth.test.ts`**

```ts
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockClient = {
  auth: {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    resetPasswordForEmail: vi.fn(),
  },
};

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ client: mockClient, config: {} }),
}));

import { EmailConfirmationRequiredError, useAuth } from "./useAuth";

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClient.auth.getSession.mockResolvedValue({ data: { session: null } });
    mockClient.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  it("starts loading, then resolves to no session", async () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it("signUp throws EmailConfirmationRequiredError when no session comes back", async () => {
    mockClient.auth.signUp.mockResolvedValue({ data: { user: { id: "1" }, session: null }, error: null });
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(
      result.current.signUp({ firstName: "Alex", lastName: "S", email: "a@b.com", password: "12345678" })
    ).rejects.toBeInstanceOf(EmailConfirmationRequiredError);
  });

  it("signIn calls signInWithPassword and throws on error", async () => {
    mockClient.auth.signInWithPassword.mockResolvedValue({ error: { message: "bad" } });
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(result.current.signIn({ email: "a@b.com", password: "x" })).rejects.toEqual({
      message: "bad",
    });
    expect(mockClient.auth.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.com", password: "x" });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- useAuth`
Expected: FAIL with "Cannot find module './useAuth'".

- [ ] **Step 3: Implement `src/kit/hooks/useAuth.ts`**

```ts
import { useCallback, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useAuthKitConfig } from "../context/KitProvider";

export class EmailConfirmationRequiredError extends Error {
  constructor() {
    super("Email confirmation required");
    this.name = "EmailConfirmationRequiredError";
  }
}

export interface SignUpInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface UseAuthResult {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

export function useAuth(): UseAuthResult {
  const { client } = useAuthKitConfig();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, [client]);

  const signUp = useCallback(
    async ({ firstName, lastName, email, password }: SignUpInput) => {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { first_name: firstName, last_name: lastName } },
      });
      if (error) throw error;
      if (data.user && !data.session) throw new EmailConfirmationRequiredError();
    },
    [client]
  );

  const signIn = useCallback(
    async ({ email, password }: SignInInput) => {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    [client]
  );

  const signOut = useCallback(async () => {
    const { error } = await client.auth.signOut();
    if (error) throw error;
  }, [client]);

  const resetPassword = useCallback(
    async (email: string) => {
      const { error } = await client.auth.resetPasswordForEmail(email);
      if (error) throw error;
    },
    [client]
  );

  return { user: session?.user ?? null, session, loading, signUp, signIn, signOut, resetPassword };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- useAuth`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/hooks/useAuth.ts src/kit/hooks/useAuth.test.ts
git commit -m "feat(kit): add useAuth hook"
```

---

### Task 6: `useProfile` hook

**Files:**
- Create: `src/kit/hooks/useProfile.ts`
- Test: `src/kit/hooks/useProfile.test.ts`

**Interfaces:**
- Consumes: `useAuthKitConfig()` (Task 2) for `client` and `config.storageBucket`; `useAuth()` (Task 5) for `user`.
- Produces: `Profile` type (`{ id, username, first_name, last_name, avatar_url, role, created_at, updated_at }`) and `useProfile(): UseProfileResult` where `UseProfileResult = { profile: Profile | null; loading: boolean; error: string | null; updateUsername(username: string): Promise<void>; uploadAvatar(file: File): Promise<void>; changeEmail(newEmail: string): Promise<void>; refresh(): Promise<void> }` — from `src/kit/hooks/useProfile.ts`. Tasks 9 (`ProfileForm`) and 11/12 (`RoleGate`, `AdminPanel`) consume `Profile` and this hook.

- [ ] **Step 1: Write the failing tests — `src/kit/hooks/useProfile.test.ts`**

```ts
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUser = { id: "user-1" };

vi.mock("./useAuth", () => ({
  useAuth: () => ({ user: mockUser }),
}));

const singleMock = vi.fn();
const updateEqMock = vi.fn();
const fromMock = vi.fn(() => ({
  select: () => ({ eq: () => ({ single: singleMock }) }),
  update: (values: Record<string, unknown>) => ({
    eq: (col: string, val: string) => updateEqMock(values, col, val),
  }),
}));

const uploadMock = vi.fn();
const getPublicUrlMock = vi.fn();
const storageFromMock = vi.fn(() => ({ upload: uploadMock, getPublicUrl: getPublicUrlMock }));
const updateUserMock = vi.fn();

const mockClient = {
  from: fromMock,
  storage: { from: storageFromMock },
  auth: { updateUser: updateUserMock },
};

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ client: mockClient, config: { storageBucket: "acme-avatars" } }),
}));

import { useProfile } from "./useProfile";

describe("useProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    singleMock.mockResolvedValue({
      data: {
        id: "user-1",
        username: "alex",
        first_name: "Alex",
        last_name: "S",
        avatar_url: null,
        role: "user",
        created_at: "now",
        updated_at: "now",
      },
      error: null,
    });
    updateEqMock.mockResolvedValue({ error: null });
    uploadMock.mockResolvedValue({ error: null });
    getPublicUrlMock.mockReturnValue({ data: { publicUrl: "https://cdn/acme-avatars/user-1/avatar.png" } });
    updateUserMock.mockResolvedValue({ error: null });
  });

  it("loads the profile for the current user", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.profile?.username).toBe("alex");
  });

  it("updateUsername updates the row and local state", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await result.current.updateUsername("newname");
    expect(updateEqMock).toHaveBeenCalledWith({ username: "newname" }, "id", "user-1");
    await waitFor(() => expect(result.current.profile?.username).toBe("newname"));
  });

  it("uploadAvatar uploads the file and stores the public URL", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const file = new File(["x"], "photo.png", { type: "image/png" });
    await result.current.uploadAvatar(file);
    expect(uploadMock).toHaveBeenCalled();
    await waitFor(() =>
      expect(result.current.profile?.avatar_url).toBe("https://cdn/acme-avatars/user-1/avatar.png")
    );
  });

  it("changeEmail calls auth.updateUser", async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await result.current.changeEmail("new@x.com");
    expect(updateUserMock).toHaveBeenCalledWith({ email: "new@x.com" });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- useProfile`
Expected: FAIL with "Cannot find module './useProfile'".

- [ ] **Step 3: Implement `src/kit/hooks/useProfile.ts`**

```ts
import { useCallback, useEffect, useState } from "react";
import { useAuthKitConfig } from "../context/KitProvider";
import { useAuth } from "./useAuth";

export interface Profile {
  id: string;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface UseProfileResult {
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  updateUsername: (username: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  changeEmail: (newEmail: string) => Promise<void>;
  refresh: () => Promise<void>;
}

export function useProfile(): UseProfileResult {
  const { client, config } = useAuthKitConfig();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: fetchError } = await client.from("profiles").select("*").eq("id", user.id).single();
    if (fetchError) {
      setError(fetchError.message);
    } else {
      setProfile(data as Profile);
      setError(null);
    }
    setLoading(false);
  }, [client, user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateUsername = useCallback(
    async (username: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error: updateError } = await client.from("profiles").update({ username }).eq("id", user.id);
      if (updateError) throw updateError;
      setProfile((p) => (p ? { ...p, username } : p));
    },
    [client, user]
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!user) throw new Error("Not authenticated");
      const extension = file.name.split(".").pop() ?? "png";
      const path = `${user.id}/avatar-${Date.now()}.${extension}`;
      const { error: uploadError } = await client.storage
        .from(config.storageBucket)
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: publicUrlData } = client.storage.from(config.storageBucket).getPublicUrl(path);
      const avatarUrl = publicUrlData.publicUrl;
      const { error: updateError } = await client
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", user.id);
      if (updateError) throw updateError;
      setProfile((p) => (p ? { ...p, avatar_url: avatarUrl } : p));
    },
    [client, config.storageBucket, user]
  );

  const changeEmail = useCallback(
    async (newEmail: string) => {
      const { error: updateError } = await client.auth.updateUser({ email: newEmail });
      if (updateError) throw updateError;
    },
    [client]
  );

  return { profile, loading, error, updateUsername, uploadAvatar, changeEmail, refresh };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- useProfile`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/hooks/useProfile.ts src/kit/hooks/useProfile.test.ts
git commit -m "feat(kit): add useProfile hook"
```

---

### Task 7: Presentational primitives

**Files:**
- Create: `src/kit/components/InputGroup.tsx`
- Create: `src/kit/components/PrimaryButton.tsx`
- Create: `src/kit/components/SocialButton.tsx`
- Create: `src/kit/components/StepItem.tsx`
- Create: `src/kit/components/SocialPlaceholderModal.tsx`
- Test: `src/kit/components/primitives.test.tsx`

**Interfaces:**
- Consumes: nothing (pure presentational, no hooks, no config) except CSS tokens from Task 1 (`bg-brand-gray`, `--color-btn-primary-bg`, `--color-btn-primary-text`).
- Produces: `InputGroup`, `PrimaryButton`, `SocialButton`, `StepItem`, `SocialPlaceholderModal` components consumed by `AuthCard` in Task 8.

- [ ] **Step 1: Write the failing tests — `src/kit/components/primitives.test.tsx`**

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InputGroup } from "./InputGroup";
import { PrimaryButton } from "./PrimaryButton";
import { SocialButton } from "./SocialButton";
import { StepItem } from "./StepItem";
import { SocialPlaceholderModal } from "./SocialPlaceholderModal";

describe("InputGroup", () => {
  it("renders a labelled input and forwards value changes", () => {
    const onChange = vi.fn();
    render(<InputGroup label="Email" value="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    expect(onChange).toHaveBeenCalled();
  });
});

describe("PrimaryButton", () => {
  it("disables the button while loading", () => {
    render(<PrimaryButton loading>Submit</PrimaryButton>);
    expect(screen.getByRole("button", { name: /submit/i })).toBeDisabled();
  });
});

describe("SocialButton", () => {
  it("calls onClick when clicked", () => {
    const onClick = vi.fn();
    render(<SocialButton icon={<span />} label="Google" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: /google/i }));
    expect(onClick).toHaveBeenCalled();
  });
});

describe("StepItem", () => {
  it("renders the step number and text", () => {
    render(<StepItem number={1} text="Register your identity" active />);
    expect(screen.getByText("Register your identity")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });
});

describe("SocialPlaceholderModal", () => {
  it("shows the configured message and closes on click", () => {
    const onClose = vi.fn();
    render(<SocialPlaceholderModal message="Coming soon" onClose={onClose} />);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /got it/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- primitives`
Expected: FAIL with "Cannot find module './InputGroup'" (and the other four).

- [ ] **Step 3: Implement `src/kit/components/InputGroup.tsx`**

```tsx
import type { InputHTMLAttributes, ReactNode } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  trailing?: ReactNode;
}

export function InputGroup({ label, trailing, className = "", ...inputProps }: Props) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-white">{label}</span>
      <div className="relative">
        <input
          {...inputProps}
          className={`h-[52px] w-full rounded-xl border border-transparent bg-brand-gray px-4 text-[15px] text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-white/20 ${
            trailing ? "pr-12" : ""
          } ${className}`}
        />
        {trailing && <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
    </label>
  );
}
```

- [ ] **Step 4: Implement `src/kit/components/PrimaryButton.tsx`**

```tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  loading?: boolean;
}

export function PrimaryButton({ children, loading = false, className = "", disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`flex h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--color-btn-primary-bg)] text-base font-semibold text-[var(--color-btn-primary-text)] transition-transform hover:bg-white/90 active:scale-[0.98] disabled:opacity-80 ${className}`}
    >
      {loading && (
        <span className="spin inline-block h-4 w-4 rounded-full border-2 border-black/30 border-t-black" />
      )}
      {children}
    </button>
  );
}
```

- [ ] **Step 5: Implement `src/kit/components/SocialButton.tsx`**

```tsx
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
}

export function SocialButton({ icon, label, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[52px] items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-black text-[15px] font-medium text-white transition-colors hover:bg-white/5"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
```

- [ ] **Step 6: Implement `src/kit/components/StepItem.tsx`**

```tsx
interface Props {
  number: number | string;
  text: string;
  active?: boolean;
}

export function StepItem({ number, text, active = false }: Props) {
  return (
    <div
      className={`flex items-center gap-3.5 rounded-2xl px-[18px] py-4 ${
        active ? "border border-white bg-white text-black" : "bg-brand-gray text-white"
      }`}
    >
      <span
        className={`grid h-7 w-7 place-items-center rounded-full text-[13px] font-semibold ${
          active ? "bg-black text-white" : "bg-white/10 text-white/40"
        }`}
      >
        {number}
      </span>
      <span className="text-[15px] font-medium">{text}</span>
    </div>
  );
}
```

- [ ] **Step 7: Implement `src/kit/components/SocialPlaceholderModal.tsx`**

```tsx
import { Wrench, X } from "lucide-react";

interface Props {
  message: string;
  onClose: () => void;
}

export function SocialPlaceholderModal({ message, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mx-4 w-full max-w-sm rounded-2xl border border-white/10 bg-[#0f0f11] p-8 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-white/5">
          <Wrench className="h-7 w-7 text-white/50" />
        </div>
        <h3 className="text-xl font-semibold">Temporarily unavailable</h3>
        <p className="mt-2.5 text-sm leading-relaxed text-white/50">{message}</p>
        <button
          onClick={onClose}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white/8 py-3 text-sm font-medium text-white transition-colors hover:bg-white/12"
        >
          <X className="h-4 w-4" />
          Got it
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Run tests to verify they pass**

Run: `npm test -- primitives`
Expected: PASS (5 tests).

- [ ] **Step 9: Commit**

```bash
git add src/kit/components/InputGroup.tsx src/kit/components/PrimaryButton.tsx src/kit/components/SocialButton.tsx src/kit/components/StepItem.tsx src/kit/components/SocialPlaceholderModal.tsx src/kit/components/primitives.test.tsx
git commit -m "feat(kit): add presentational primitives (InputGroup, PrimaryButton, SocialButton, StepItem, SocialPlaceholderModal)"
```

---

### Task 8: `AuthCard` (login / register / forgot — clone of BabIA's `AuthPage`)

**Files:**
- Create: `src/kit/components/AuthCard.tsx`
- Test: `src/kit/components/AuthCard.test.tsx`

**Interfaces:**
- Consumes: `useAuthKitConfig()` (Task 2) for `config`; `useAuth()` + `EmailConfirmationRequiredError` (Task 5); `InputGroup`, `PrimaryButton`, `SocialButton`, `StepItem`, `SocialPlaceholderModal` (Task 7).
- Produces: `AuthCard({ onAuthenticated? }: AuthCardProps)` — the full login/register/forgot-password screen, both `split` and `centered` variants, driven entirely by `config.auth` / `config.social` / `config.brand`. Consumed by the preview app in Task 13, and later copied whole into any host project by the (separately planned) `/generar_login` skill.

- [ ] **Step 1: Write the failing tests — `src/kit/components/AuthCard.test.tsx`**

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authKitConfig } from "../config/kit.config.example";
import type { AuthKitConfig } from "../types";

let currentConfig: AuthKitConfig = authKitConfig;
const signInMock = vi.fn();
const signUpMock = vi.fn();
const resetPasswordMock = vi.fn();

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ config: currentConfig, client: {} }),
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ signIn: signInMock, signUp: signUpMock, resetPassword: resetPasswordMock }),
  EmailConfirmationRequiredError: class EmailConfirmationRequiredError extends Error {},
}));

import { AuthCard } from "./AuthCard";

describe("AuthCard", () => {
  const t = authKitConfig.auth.texts;

  beforeEach(() => {
    vi.clearAllMocks();
    currentConfig = authKitConfig;
    signInMock.mockResolvedValue(undefined);
  });

  it("renders the login form by default with the configured title", () => {
    render(<AuthCard />);
    expect(screen.getByText(t.loginTitle)).toBeInTheDocument();
  });

  it("switches to signup and shows first/last name fields", () => {
    render(<AuthCard />);
    fireEvent.click(screen.getByTestId("auth-tab-signup"));
    expect(screen.getByLabelText(t.firstNameLabel)).toBeInTheDocument();
  });

  it("shows the social placeholder modal in placeholder mode", () => {
    render(<AuthCard />);
    fireEvent.click(screen.getByRole("button", { name: "Google" }));
    expect(screen.getByText(t.socialPlaceholderMessage)).toBeInTheDocument();
  });

  it("hides social buttons when social.mode is hidden", () => {
    currentConfig = { ...authKitConfig, social: { mode: "hidden", providers: [] } };
    render(<AuthCard />);
    expect(screen.queryByRole("button", { name: "Google" })).not.toBeInTheDocument();
  });

  it("shows a validation error for an invalid email on submit", () => {
    render(<AuthCard />);
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: "not-an-email" } });
    fireEvent.change(screen.getByLabelText(t.passwordLabel), { target: { value: "password123" } });
    fireEvent.click(screen.getByTestId("auth-submit"));
    expect(screen.getByText(t.invalidEmailError)).toBeInTheDocument();
  });

  it("calls signIn with valid credentials", async () => {
    render(<AuthCard />);
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText(t.passwordLabel), { target: { value: "password123" } });
    fireEvent.click(screen.getByTestId("auth-submit"));
    await waitFor(() =>
      expect(signInMock).toHaveBeenCalledWith({ email: "a@b.com", password: "password123" })
    );
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- AuthCard`
Expected: FAIL with "Cannot find module './AuthCard'".

- [ ] **Step 3: Implement `src/kit/components/AuthCard.tsx`**

```tsx
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Chrome, Eye, EyeOff, Github, User as UserIcon } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { useAuthKitConfig } from "../context/KitProvider";
import { EmailConfirmationRequiredError, useAuth } from "../hooks/useAuth";
import { InputGroup } from "./InputGroup";
import { PrimaryButton } from "./PrimaryButton";
import { SocialButton } from "./SocialButton";
import { StepItem } from "./StepItem";
import { SocialPlaceholderModal } from "./SocialPlaceholderModal";

type Mode = "signup" | "login" | "forgot";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export interface AuthCardProps {
  onAuthenticated?: () => void;
}

export function AuthCard({ onAuthenticated }: AuthCardProps) {
  const { config } = useAuthKitConfig();
  const { signUp, signIn, resetPassword } = useAuth();
  const { auth, brand, social } = config;
  const t = auth.texts;

  const LogoIcon =
    (LucideIcons as unknown as Record<string, typeof UserIcon>)[brand.logoIcon ?? ""] ?? UserIcon;

  const [mode, setMode] = useState<Mode>("login");
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [showSocialModal, setShowSocialModal] = useState(false);

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  function switchMode(m: "signup" | "login") {
    setMode(m);
    setError("");
    setInfo("");
  }

  async function handleForgot(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(form.email)) return setError(t.invalidEmailError);
    setLoading(true);
    try {
      await resetPassword(form.email);
      setInfo(t.resetSentInfo);
    } catch {
      setError(t.resetFailedError);
    } finally {
      setLoading(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!EMAIL_RE.test(form.email)) return setError(t.invalidEmailError);
    if (form.password.length < 8) return setError(t.passwordTooShortError);
    if (isSignup && !form.firstName.trim()) return setError(t.firstNameRequiredError);
    setLoading(true);
    try {
      if (isSignup) {
        await signUp(form);
      } else {
        await signIn({ email: form.email, password: form.password });
      }
      onAuthenticated?.();
    } catch (err) {
      if (err instanceof EmailConfirmationRequiredError) {
        setInfo(t.confirmEmailInfo);
      } else {
        setError(t.genericAuthError);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSocialClick() {
    if (social.mode === "placeholder") setShowSocialModal(true);
  }

  const socialButtons =
    social.mode === "hidden" ? null : (
      <div className="grid grid-cols-2 gap-4">
        {social.providers.includes("google") && (
          <SocialButton
            icon={<Chrome className="h-[18px] w-[18px]" />}
            label="Google"
            onClick={handleSocialClick}
          />
        )}
        {social.providers.includes("github") && (
          <SocialButton
            icon={<Github className="h-[18px] w-[18px]" />}
            label="Github"
            onClick={handleSocialClick}
          />
        )}
      </div>
    );

  const forgotForm = (
    <form onSubmit={handleForgot} className="flex w-full max-w-xl flex-col gap-5 sm:gap-6">
      <div>
        <h1 className="text-[38px] font-medium leading-tight tracking-tight">{t.forgotTitle}</h1>
        <p className="mt-2 text-base text-white/40">{t.forgotSubtitle}</p>
      </div>
      <InputGroup label={t.emailLabel} type="email" value={form.email} onChange={set("email")} />
      {error && (
        <div className="rounded-[10px] border border-red-400/25 bg-red-400/10 px-3.5 py-2.5 text-[13px] text-red-200">
          {error}
        </div>
      )}
      {info && (
        <div className="rounded-[10px] border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-[13px] text-emerald-200">
          {info}
        </div>
      )}
      <PrimaryButton type="submit" loading={loading} data-testid="auth-submit" className="mt-1">
        {t.submitForgot}
      </PrimaryButton>
      <button
        type="button"
        onClick={() => switchMode("login")}
        className="text-center text-sm text-white/40 hover:text-white"
      >
        {t.backToLogin}
      </button>
    </form>
  );

  const mainForm = (
    <form onSubmit={submit} className="flex w-full max-w-xl flex-col gap-5 sm:gap-6">
      <div className="flex gap-1 self-start rounded-xl bg-surface p-1">
        {(["signup", "login"] as const).map((m) => (
          <button
            key={m}
            type="button"
            data-testid={`auth-tab-${m}`}
            onClick={() => switchMode(m)}
            className={`rounded-[9px] px-[18px] py-2 text-sm font-medium transition-colors ${
              mode === m ? "bg-white text-black" : "text-white/55 hover:text-white"
            }`}
          >
            {m === "signup" ? t.switchToSignup : t.switchToLogin}
          </button>
        ))}
      </div>

      <div>
        <h1 className="text-[38px] font-medium leading-tight tracking-tight">
          {isSignup ? t.signupTitle : t.loginTitle}
        </h1>
        <p className="mt-2 text-base text-white/40">{isSignup ? t.signupSubtitle : t.loginSubtitle}</p>
      </div>

      {socialButtons}

      {social.mode !== "hidden" && (
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-white/40">OR</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>
      )}

      {isSignup && (
        <div className="grid grid-cols-2 gap-4">
          <InputGroup label={t.firstNameLabel} value={form.firstName} onChange={set("firstName")} />
          <InputGroup label={t.lastNameLabel} value={form.lastName} onChange={set("lastName")} />
        </div>
      )}

      <InputGroup label={t.emailLabel} type="email" value={form.email} onChange={set("email")} />

      <div>
        <InputGroup
          label={t.passwordLabel}
          type={show ? "text" : "password"}
          value={form.password}
          onChange={set("password")}
          trailing={
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label="Toggle password"
              className="text-white/50"
            >
              {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          }
        />
        {isSignup ? (
          <p className="mt-2 text-[13px] text-white/40">{t.passwordHint}</p>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode("forgot");
              setError("");
              setInfo("");
            }}
            className="mt-2 text-[13px] text-white/55 hover:text-white"
          >
            {t.forgotLink}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-[10px] border border-red-400/25 bg-red-400/10 px-3.5 py-2.5 text-[13px] text-red-200">
          {error}
        </div>
      )}
      {info && (
        <div className="rounded-[10px] border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-[13px] text-emerald-200">
          {info}
        </div>
      )}

      <PrimaryButton type="submit" loading={loading} data-testid="auth-submit" className="mt-1">
        {isSignup ? t.submitSignup : t.submitLogin}
      </PrimaryButton>

      <p className="text-center text-sm text-white/40">
        {isSignup ? t.loginPromptText : t.signupPromptText}
        <button
          type="button"
          onClick={() => switchMode(isSignup ? "login" : "signup")}
          className="font-semibold text-white"
        >
          {isSignup ? t.switchToLogin : t.switchToSignup}
        </button>
      </p>
    </form>
  );

  const activeForm = isForgot ? forgotForm : mainForm;

  const heroMedia = (className: string) =>
    auth.heroMediaType === "video" ? (
      <video autoPlay muted loop playsInline className={className}>
        <source src={auth.heroMediaSrc} type="video/mp4" />
      </video>
    ) : (
      <img src={auth.heroMediaSrc} alt="" className={className} />
    );

  const hero = (
    <div
      className="relative flex h-full flex-col items-center justify-end overflow-hidden rounded-3xl px-12 pb-32 shadow-2xl"
      style={{ background: auth.heroGradient }}
    >
      {heroMedia("absolute inset-0 h-full w-full object-cover")}
      <div className="absolute inset-0 bg-black/15" />
      <div className="relative z-10 w-full max-w-xs space-y-8">
        <div className="flex items-center gap-2.5">
          <LogoIcon className="h-[18px] w-[18px] fill-white text-white" />
          <span className="text-xl font-semibold tracking-tight">{brand.name}</span>
        </div>
        <div>
          <h2 className="whitespace-nowrap text-4xl font-medium tracking-tight">
            {isSignup ? t.heroSignupTitle : t.heroLoginTitle}
          </h2>
          <p className="mt-3 px-1 text-sm leading-relaxed text-white/60">{t.heroSubtitle}</p>
        </div>
        <div className="space-y-2.5">
          {t.steps.map((step, i) => (
            <StepItem key={step} number={i + 1} text={step} active={i === 0} />
          ))}
        </div>
      </div>
    </div>
  );

  const socialModal = showSocialModal && (
    <SocialPlaceholderModal message={t.socialPlaceholderMessage} onClose={() => setShowSocialModal(false)} />
  );

  if (auth.variant === "centered") {
    return (
      <main className="relative flex min-h-screen w-full items-center justify-center p-6">
        {heroMedia("fixed inset-0 z-0 h-full w-full object-cover")}
        <div className="fixed inset-0 z-[1] bg-gradient-to-b from-black/45 to-black/80" />
        <div className="relative z-[2] w-full max-w-xl rounded-[28px] border border-white/10 bg-[#0a0a0c]/70 p-8 shadow-card backdrop-blur-xl sm:p-12">
          <div className="mb-6 flex items-center gap-2.5">
            <LogoIcon className="h-[18px] w-[18px] fill-white text-white" />
            <span className="text-lg font-semibold">{brand.name}</span>
          </div>
          {activeForm}
        </div>
        {socialModal}
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-black">
      <main className="relative flex flex-1 w-full gap-4 lg:h-screen lg:overflow-hidden lg:p-4">
        <div className="absolute inset-0 z-0 overflow-hidden lg:hidden">
          {heroMedia("h-full w-full object-cover")}
          <div className="absolute inset-0 bg-black/72" />
        </div>
        <div className="hidden w-[52%] shrink-0 lg:block">{hero}</div>
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-12 sm:px-12 lg:px-16 lg:py-6 xl:px-24">
          {activeForm}
        </div>
      </main>
      {socialModal}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- AuthCard`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/components/AuthCard.tsx src/kit/components/AuthCard.test.tsx
git commit -m "feat(kit): add AuthCard (login/register/forgot, split+centered variants)"
```

---

### Task 9: `ProfileForm` (shared core: avatar, username, change email)

**Files:**
- Create: `src/kit/components/ProfileForm.tsx`
- Test: `src/kit/components/ProfileForm.test.tsx`

**Interfaces:**
- Consumes: `useProfile()` (Task 6) for `profile`, `loading`, `updateUsername`, `uploadAvatar`, `changeEmail`; `InputGroup`, `PrimaryButton` (Task 7).
- Produces: `ProfileForm()` — no props, renders avatar upload + username edit + email-change flow. Consumed by `ProfilePage`, `ProfileModal`, `ProfileDrawer` in Task 10. Text copy here is plain literal strings (not part of `AuthKitConfig` — only the Login/Register screen's copy is config-driven per the design spec).

- [ ] **Step 1: Write the failing tests — `src/kit/components/ProfileForm.test.tsx`**

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateUsernameMock = vi.fn();
const uploadAvatarMock = vi.fn();
const changeEmailMock = vi.fn();

const baseProfile = {
  id: "user-1",
  username: "alex",
  first_name: "Alex",
  last_name: "S",
  avatar_url: null,
  role: "user",
  created_at: "now",
  updated_at: "now",
};

let mockState: { profile: typeof baseProfile | null; loading: boolean } = {
  profile: baseProfile,
  loading: false,
};

vi.mock("../hooks/useProfile", () => ({
  useProfile: () => ({
    ...mockState,
    updateUsername: updateUsernameMock,
    uploadAvatar: uploadAvatarMock,
    changeEmail: changeEmailMock,
    error: null,
    refresh: vi.fn(),
  }),
}));

import { ProfileForm } from "./ProfileForm";

describe("ProfileForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = { profile: baseProfile, loading: false };
    updateUsernameMock.mockResolvedValue(undefined);
    uploadAvatarMock.mockResolvedValue(undefined);
    changeEmailMock.mockResolvedValue(undefined);
  });

  it("shows a loading state while the profile loads", () => {
    mockState = { profile: null, loading: true };
    render(<ProfileForm />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it("renders the current username and role", () => {
    render(<ProfileForm />);
    expect(screen.getByDisplayValue("alex")).toBeInTheDocument();
    expect(screen.getByText("user")).toBeInTheDocument();
  });

  it("saves a new username", async () => {
    render(<ProfileForm />);
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "newname" } });
    fireEvent.click(screen.getByTestId("profile-save-username"));
    await waitFor(() => expect(updateUsernameMock).toHaveBeenCalledWith("newname"));
  });

  it("uploads a new avatar file", async () => {
    render(<ProfileForm />);
    const file = new File(["x"], "photo.png", { type: "image/png" });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(uploadAvatarMock).toHaveBeenCalledWith(file));
  });

  it("reveals the email form and submits a new email", async () => {
    render(<ProfileForm />);
    fireEvent.click(screen.getByTestId("profile-edit-email"));
    fireEvent.change(screen.getByLabelText("New email"), { target: { value: "new@x.com" } });
    fireEvent.click(screen.getByTestId("profile-save-email"));
    await waitFor(() => expect(changeEmailMock).toHaveBeenCalledWith("new@x.com"));
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- ProfileForm`
Expected: FAIL with "Cannot find module './ProfileForm'".

- [ ] **Step 3: Implement `src/kit/components/ProfileForm.tsx`**

```tsx
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useProfile } from "../hooks/useProfile";
import { InputGroup } from "./InputGroup";
import { PrimaryButton } from "./PrimaryButton";

export function ProfileForm() {
  const { profile, loading, updateUsername, uploadAvatar, changeEmail } = useProfile();
  const [username, setUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [editingEmail, setEditingEmail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (loading || !profile) {
    return <div className="p-6 text-white/50">Loading…</div>;
  }

  const currentUsername = username || profile.username || "";

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setMessage(null);
    try {
      await uploadAvatar(file);
      setMessage({ type: "success", text: "Avatar updated" });
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not upload avatar" });
    } finally {
      setSaving(false);
    }
  }

  async function handleUsernameSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await updateUsername(currentUsername);
      setMessage({ type: "success", text: "Profile updated" });
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  }

  async function handleEmailSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await changeEmail(newEmail);
      setMessage({ type: "success", text: "Check both your old and new inbox to confirm the email change" });
      setEditingEmail(false);
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Could not change email" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-brand-gray"
          aria-label="Change avatar"
        >
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="grid h-full w-full place-items-center text-lg font-semibold text-white/60">
              {(profile.username ?? "?").slice(0, 1).toUpperCase()}
            </span>
          )}
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        <div>
          <p className="text-sm font-semibold text-white">{profile.username}</p>
          <p className="text-xs capitalize text-white/40">{profile.role}</p>
        </div>
      </div>

      <form onSubmit={handleUsernameSave} className="flex flex-col gap-4">
        <InputGroup label="Username" value={currentUsername} onChange={(e) => setUsername(e.target.value)} />
        <PrimaryButton type="submit" loading={saving} data-testid="profile-save-username">
          Save changes
        </PrimaryButton>
      </form>

      {editingEmail ? (
        <form onSubmit={handleEmailSave} className="flex flex-col gap-4">
          <InputGroup label="New email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <PrimaryButton type="submit" loading={saving} data-testid="profile-save-email">
            Confirm email change
          </PrimaryButton>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setEditingEmail(true)}
          data-testid="profile-edit-email"
          className="text-left text-sm text-white/55 hover:text-white"
        >
          Change email
        </button>
      )}

      {message && (
        <p className={message.type === "success" ? "text-sm text-emerald-300" : "text-sm text-red-300"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- ProfileForm`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/components/ProfileForm.tsx src/kit/components/ProfileForm.test.tsx
git commit -m "feat(kit): add ProfileForm (avatar, username, change email)"
```

---

### Task 10: Profile layout wrappers — `ProfilePage`, `ProfileModal`, `ProfileDrawer`

**Files:**
- Create: `src/kit/components/ProfilePage.tsx`
- Create: `src/kit/components/ProfileModal.tsx`
- Create: `src/kit/components/ProfileDrawer.tsx`
- Test: `src/kit/components/profileLayouts.test.tsx`

**Interfaces:**
- Consumes: `ProfileForm` (Task 9).
- Produces: `ProfilePage()` (no props, full-page layout), `ProfileModal({ onClose })`, `ProfileDrawer({ onClose })`. When the (separately planned) `/generar_login` skill copies the kit into a host project, it copies only the one layout file the interview picked — these three are independent, swappable shells around the same `ProfileForm`. Default styling here is a sensible dark-theme default; a host project restyling this wrapper to match its own design is expected and out of scope for this repo.

- [ ] **Step 1: Write the failing tests — `src/kit/components/profileLayouts.test.tsx`**

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks/useProfile", () => ({
  useProfile: () => ({
    profile: null,
    loading: true,
    error: null,
    updateUsername: vi.fn(),
    uploadAvatar: vi.fn(),
    changeEmail: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import { ProfilePage } from "./ProfilePage";
import { ProfileModal } from "./ProfileModal";
import { ProfileDrawer } from "./ProfileDrawer";

describe("ProfilePage", () => {
  it("renders the page title and the shared ProfileForm", () => {
    render(<ProfilePage />);
    expect(screen.getByText("Your profile")).toBeInTheDocument();
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });
});

describe("ProfileModal", () => {
  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<ProfileModal onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("ProfileDrawer", () => {
  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<ProfileDrawer onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- profileLayouts`
Expected: FAIL with "Cannot find module './ProfilePage'" (and the other two).

- [ ] **Step 3: Implement `src/kit/components/ProfilePage.tsx`**

```tsx
import { ProfileForm } from "./ProfileForm";

export function ProfilePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black p-6">
      <div className="w-full max-w-lg rounded-[28px] border border-white/10 bg-surface p-8 shadow-card">
        <h1 className="mb-6 text-2xl font-semibold text-white">Your profile</h1>
        <ProfileForm />
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Implement `src/kit/components/ProfileModal.tsx`**

```tsx
import { X } from "lucide-react";
import { ProfileForm } from "./ProfileForm";

interface Props {
  onClose: () => void;
}

export function ProfileModal({ onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mx-4 w-full max-w-lg rounded-[28px] border border-white/10 bg-surface p-8 shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Your profile</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-white/50 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ProfileForm />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Implement `src/kit/components/ProfileDrawer.tsx`**

```tsx
import { X } from "lucide-react";
import { ProfileForm } from "./ProfileForm";

interface Props {
  onClose: () => void;
}

export function ProfileDrawer({ onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        className="h-full w-full max-w-sm overflow-y-auto border-l border-white/10 bg-surface p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Your profile</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-white/50 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ProfileForm />
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test -- profileLayouts`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
git add src/kit/components/ProfilePage.tsx src/kit/components/ProfileModal.tsx src/kit/components/ProfileDrawer.tsx src/kit/components/profileLayouts.test.tsx
git commit -m "feat(kit): add ProfilePage, ProfileModal and ProfileDrawer layouts"
```

---

### Task 11: `RoleGate`

**Files:**
- Create: `src/kit/components/RoleGate.tsx`
- Test: `src/kit/components/RoleGate.test.tsx`

**Interfaces:**
- Consumes: `useAuthKitConfig()` (Task 2) for `config.roles`; `useProfile()` (Task 6) for `profile`/`loading`.
- Produces: `RoleGate({ minRole: string; children: ReactNode; fallback?: ReactNode })`. Renders `children` only if the current profile's role is at or above `minRole` in `config.roles` order (same ordering the SQL generator's `is_role_at_least` relies on). Consumed by Task 12 (`AdminPanel`'s host usage) and by host projects gating admin-only routes/nav items.

- [ ] **Step 1: Write the failing tests — `src/kit/components/RoleGate.test.tsx`**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

let mockProfileState: { profile: { role: string } | null; loading: boolean } = {
  profile: { role: "mid" },
  loading: false,
};

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ config: { roles: ["user", "mid", "admin"] }, client: {} }),
}));

vi.mock("../hooks/useProfile", () => ({
  useProfile: () => mockProfileState,
}));

import { RoleGate } from "./RoleGate";

describe("RoleGate", () => {
  it("renders children when the profile role meets the minimum", () => {
    mockProfileState = { profile: { role: "mid" }, loading: false };
    render(
      <RoleGate minRole="user">
        <span>secret</span>
      </RoleGate>
    );
    expect(screen.getByText("secret")).toBeInTheDocument();
  });

  it("renders the fallback when the profile role is below the minimum", () => {
    mockProfileState = { profile: { role: "user" }, loading: false };
    render(
      <RoleGate minRole="admin" fallback={<span>nope</span>}>
        <span>secret</span>
      </RoleGate>
    );
    expect(screen.getByText("nope")).toBeInTheDocument();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("renders nothing while loading", () => {
    mockProfileState = { profile: null, loading: true };
    const { container } = render(
      <RoleGate minRole="user">
        <span>secret</span>
      </RoleGate>
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("throws for an unknown role", () => {
    mockProfileState = { profile: { role: "mid" }, loading: false };
    expect(() =>
      render(
        <RoleGate minRole="superadmin">
          <span>secret</span>
        </RoleGate>
      )
    ).toThrow(/not one of the configured roles/);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- RoleGate`
Expected: FAIL with "Cannot find module './RoleGate'".

- [ ] **Step 3: Implement `src/kit/components/RoleGate.tsx`**

```tsx
import type { ReactNode } from "react";
import { useAuthKitConfig } from "../context/KitProvider";
import { useProfile } from "../hooks/useProfile";

interface Props {
  minRole: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export function RoleGate({ minRole, children, fallback = null }: Props) {
  const { config } = useAuthKitConfig();
  const { profile, loading } = useProfile();

  if (loading) return null;
  if (!profile) return <>{fallback}</>;

  const minIndex = config.roles.indexOf(minRole);
  if (minIndex === -1) {
    throw new Error(`RoleGate: "${minRole}" is not one of the configured roles (${config.roles.join(", ")}).`);
  }
  const roleIndex = config.roles.indexOf(profile.role);
  return roleIndex >= minIndex ? <>{children}</> : <>{fallback}</>;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- RoleGate`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/components/RoleGate.tsx src/kit/components/RoleGate.test.tsx
git commit -m "feat(kit): add RoleGate"
```

---

### Task 12: `AdminPanel`

**Files:**
- Create: `src/kit/components/AdminPanel.tsx`
- Test: `src/kit/components/AdminPanel.test.tsx`

**Interfaces:**
- Consumes: `useAuthKitConfig()` (Task 2) for `client` and `config.roles`; `useAuth()` (Task 5) for the current `user`; `Profile` type (Task 6).
- Produces: `AdminPanel()` — user table with a role `<select>` (options = `config.roles`) and a delete button, both disabled on the current user's own row. Host projects wrap this in `<RoleGate minRole={topRole}>` (Task 11) and decide how it's reached (nav item, route, modal).

- [ ] **Step 1: Write the failing tests — `src/kit/components/AdminPanel.test.tsx`**

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const orderMock = vi.fn();
const selectMock = vi.fn(() => ({ order: orderMock }));
const updateEqMock = vi.fn();
const updateMock = vi.fn((values: Record<string, unknown>) => ({
  eq: (col: string, val: string) => updateEqMock(values, col, val),
}));
const deleteEqMock = vi.fn();
const deleteMock = vi.fn(() => ({ eq: deleteEqMock }));
const fromMock = vi.fn(() => ({ select: selectMock, update: updateMock, delete: deleteMock }));

const mockClient = { from: fromMock };

vi.mock("../context/KitProvider", () => ({
  useAuthKitConfig: () => ({ client: mockClient, config: { roles: ["user", "mid", "admin"] } }),
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

import { AdminPanel } from "./AdminPanel";

const profiles = [
  {
    id: "user-1",
    username: "alex",
    first_name: "Alex",
    last_name: "S",
    avatar_url: null,
    role: "admin",
    created_at: "now",
    updated_at: "now",
  },
  {
    id: "user-2",
    username: "sam",
    first_name: "Sam",
    last_name: "T",
    avatar_url: null,
    role: "user",
    created_at: "now",
    updated_at: "now",
  },
];

describe("AdminPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orderMock.mockResolvedValue({ data: profiles, error: null });
    updateEqMock.mockResolvedValue({ error: null });
    deleteEqMock.mockResolvedValue({ error: null });
  });

  it("lists users with their role", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("alex")).toBeInTheDocument());
    expect(screen.getByText("sam")).toBeInTheDocument();
  });

  it("disables the role dropdown and delete button for the current user", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("alex")).toBeInTheDocument());
    expect(screen.getByLabelText("Role for alex")).toBeDisabled();
    expect(screen.getByLabelText("Delete alex")).toBeDisabled();
  });

  it("changes another user's role", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("sam")).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText("Role for sam"), { target: { value: "mid" } });
    await waitFor(() => expect(updateEqMock).toHaveBeenCalledWith({ role: "mid" }, "id", "user-2"));
  });

  it("deletes another user", async () => {
    render(<AdminPanel />);
    await waitFor(() => expect(screen.getByText("sam")).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText("Delete sam"));
    await waitFor(() => expect(deleteEqMock).toHaveBeenCalledWith("id", "user-2"));
    await waitFor(() => expect(screen.queryByText("sam")).not.toBeInTheDocument());
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- AdminPanel`
Expected: FAIL with "Cannot find module './AdminPanel'".

- [ ] **Step 3: Implement `src/kit/components/AdminPanel.tsx`**

```tsx
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { useAuthKitConfig } from "../context/KitProvider";
import { useAuth } from "../hooks/useAuth";
import type { Profile } from "../hooks/useProfile";

export function AdminPanel() {
  const { client, config } = useAuthKitConfig();
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data, error: fetchError } = await client
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (fetchError) {
        setError(fetchError.message);
      } else {
        setProfiles((data ?? []) as Profile[]);
        setError(null);
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function handleRoleChange(userId: string, role: string) {
    const previous = profiles;
    setProfiles((prev) => prev.map((p) => (p.id === userId ? { ...p, role } : p)));
    const { error: updateError } = await client.from("profiles").update({ role }).eq("id", userId);
    if (updateError) {
      setProfiles(previous);
      setError(`Could not change role: ${updateError.message}`);
    }
  }

  async function handleDelete(userId: string) {
    const { error: deleteError } = await client.from("profiles").delete().eq("id", userId);
    if (deleteError) {
      setError(`Could not delete user: ${deleteError.message}`);
      return;
    }
    setProfiles((prev) => prev.filter((p) => p.id !== userId));
  }

  if (loading) {
    return <div className="p-6 text-white/50">Loading…</div>;
  }

  return (
    <div className="flex flex-col gap-3 p-6">
      <h2 className="text-xl font-semibold text-white">Users</h2>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <table className="w-full text-left text-sm text-white">
        <thead>
          <tr className="text-white/40">
            <th className="pb-2 font-normal">User</th>
            <th className="pb-2 font-normal">Role</th>
            <th className="pb-2 font-normal" />
          </tr>
        </thead>
        <tbody>
          {profiles.map((p) => {
            const isSelf = p.id === user?.id;
            return (
              <tr key={p.id} className="border-t border-white/10">
                <td className="py-2">{p.username ?? p.id}</td>
                <td>
                  <select
                    value={p.role}
                    disabled={isSelf}
                    aria-label={`Role for ${p.username ?? p.id}`}
                    onChange={(e) => handleRoleChange(p.id, e.target.value)}
                    className="rounded-md border border-white/10 bg-surface px-2 py-1 disabled:opacity-50"
                  >
                    {config.roles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="text-right">
                  <button
                    type="button"
                    disabled={isSelf}
                    aria-label={`Delete ${p.username ?? p.id}`}
                    onClick={() => handleDelete(p.id)}
                    className="text-red-300 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- AdminPanel`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/kit/components/AdminPanel.tsx src/kit/components/AdminPanel.test.tsx
git commit -m "feat(kit): add AdminPanel"
```

---

### Task 13: Wire the preview app

**Files:**
- Modify: `src/App.tsx` (replace the Task 1 placeholder)
- Modify: `src/App.test.tsx` (replace the Task 1 smoke test)

**Interfaces:**
- Consumes: everything from Tasks 2–12 (`createAuthKitClient`, `authKitConfig`, `KitProvider`, `useAuth`, `AuthCard`, `ProfilePage`, `ProfileModal`, `ProfileDrawer`, `AdminPanel`, `RoleGate`).
- Produces: a runnable `npm run dev` preview showing the real cloned login/register design, and (once signed in) a switcher between the three profile layouts and the admin panel — this is the manual visual-verification surface for everything built in this plan.

- [ ] **Step 1: Replace the failing test — `src/App.test.tsx`**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: {}, from: () => ({}), storage: { from: () => ({}) } }),
}));

vi.mock("./kit/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    session: null,
    loading: false,
    signOut: vi.fn(),
    signIn: vi.fn(),
    signUp: vi.fn(),
    resetPassword: vi.fn(),
  }),
  EmailConfirmationRequiredError: class EmailConfirmationRequiredError extends Error {},
}));

import App from "./App";
import { authKitConfig } from "./kit/config/kit.config.example";

describe("App", () => {
  it("shows the AuthCard login form when signed out", () => {
    render(<App />);
    expect(screen.getByText(authKitConfig.auth.texts.loginTitle)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- App.test`
Expected: FAIL — the placeholder `App.tsx` still renders "Login-Registro-componente preview — pendiente", not the login title.

- [ ] **Step 3: Implement `src/App.tsx`**

```tsx
import { useState } from "react";
import { createAuthKitClient } from "./kit/lib/supabaseClient";
import { authKitConfig } from "./kit/config/kit.config.example";
import { KitProvider } from "./kit/context/KitProvider";
import { useAuth } from "./kit/hooks/useAuth";
import { AuthCard } from "./kit/components/AuthCard";
import { ProfilePage } from "./kit/components/ProfilePage";
import { ProfileModal } from "./kit/components/ProfileModal";
import { ProfileDrawer } from "./kit/components/ProfileDrawer";
import { AdminPanel } from "./kit/components/AdminPanel";
import { RoleGate } from "./kit/components/RoleGate";

const client = createAuthKitClient(authKitConfig.supabase);

type View = "profile-page" | "profile-modal" | "profile-drawer" | "admin";
const VIEWS: View[] = ["profile-page", "profile-modal", "profile-drawer", "admin"];

function PreviewSwitcher() {
  const { user, loading, signOut } = useAuth();
  const [view, setView] = useState<View>("profile-page");

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-white/50">Loading…</div>;
  }

  if (!user) {
    return <AuthCard />;
  }

  return (
    <div>
      <nav className="flex flex-wrap gap-2 border-b border-white/10 bg-black p-4">
        {VIEWS.map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              view === v ? "bg-white text-black" : "bg-surface text-white/70"
            }`}
          >
            {v}
          </button>
        ))}
        <button
          onClick={() => signOut()}
          className="ml-auto rounded-lg bg-surface px-3 py-1.5 text-sm text-white/70"
        >
          Sign out
        </button>
      </nav>

      {view === "profile-page" && <ProfilePage />}
      {view === "profile-modal" && <ProfileModal onClose={() => setView("profile-page")} />}
      {view === "profile-drawer" && <ProfileDrawer onClose={() => setView("profile-page")} />}
      {view === "admin" && (
        <RoleGate minRole="admin" fallback={<p className="p-6 text-white/50">Admins only.</p>}>
          <AdminPanel />
        </RoleGate>
      )}
    </div>
  );
}

export default function App() {
  return (
    <KitProvider config={authKitConfig} client={client}>
      <PreviewSwitcher />
    </KitProvider>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (every test file from Tasks 1–13 — 44 tests in total: 1 App + 2 KitProvider + 5 generateAuthSql + 2 supabaseClient + 3 useAuth + 4 useProfile + 5 primitives + 6 AuthCard + 5 ProfileForm + 3 profileLayouts + 4 RoleGate + 4 AdminPanel).

- [ ] **Step 5: Manual visual verification**

Run: `npm run dev`, open the printed local URL in a browser.
Expected:
- The split-variant login screen renders: left video hero with "Welcome back" / step list, right form with tabs, Google/GitHub buttons, email/password fields, working password-visibility toggle.
- Clicking "Google" or "Github" opens the "Temporarily unavailable" placeholder modal with the configured message.
- Switching to the "Sign up" tab reveals First Name / Last Name fields.
- Typing an invalid email and submitting shows the inline validation error, styled in the red banner.
- (Signing up/in for real requires a live Supabase project — with the placeholder URL this will show the generic auth error, which is expected without real credentials.)

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/App.test.tsx
git commit -m "feat: wire preview app (AuthCard + profile layouts + admin panel)"
```
