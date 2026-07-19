# Auth + Profile Kit — diseño

Fecha: 2026-07-19

## Objetivo

Extraer el diseño de login/registro de BabIA (`C:\GitHub\BabIA\src\pages\AuthPage.tsx` y
componentes asociados) a un kit React+Vite reutilizable, distribuido vía una skill de
Claude Code (`/generar_login`) que entrevista al usuario y lo instala (copiando y
plantillando código) en cualquier proyecto React+Vite+Tailwind, con Supabase configurable
(proyecto compartido multi-schema o aislado) y un sistema de perfil de usuario con roles
configurables (admin/mid/user por defecto).

## Repo: `C:\GitHub\Login-Registro-componente`

Dos cosas en un repo:

1. **App de desarrollo/preview** en la raíz — Vite + React + TS + Tailwind, sirve para ver
   y afinar el diseño clonado de BabIA en vivo, contra un Supabase de prueba, sin tocar
   ningún proyecto real.
2. **`src/kit/`** — unidad portable que la skill copia a otros proyectos. Solo depende de
   React, Tailwind y `@supabase/supabase-js`; nada del resto del repo.

```
kit/
  components/
    AuthCard.tsx          (variantes split / centered, clon exacto de BabIA)
    InputGroup.tsx, PrimaryButton.tsx, SocialButton.tsx, StepItem.tsx
    ProfilePage.tsx / ProfileModal.tsx / ProfileDrawer.tsx  (comparten ProfileForm.tsx)
    AdminPanel.tsx         (tabla usuarios, cambiar rol, borrar — patrón Desktop_Nav)
    RoleGate.tsx           (protected route + gate por rol mínimo)
  hooks/
    useAuth.ts, useProfile.ts
  lib/
    supabaseClient.ts      (factory; aplica db.schema si el modo es compartido)
  config/
    kit.config.example.ts  (plantilla; la skill genera kit.config.ts real)
    theme.css              (variables --color-btn-primary-bg, etc., overridable)
  sql/
    auth-roles.sql.tpl     (placeholders {{schema}}, {{roles_csv}}, {{bucket}})
  types.ts
```

Todo texto/branding vive en `kit.config.ts` (strings + colores + roles + flags), nunca
hardcodeado en componentes — mismo patrón que `ASSETS`/`options.ts` de BabIA.

## Distribución

Kit de código copiado, no paquete npm/git instalable. La skill copia y plantilla los
archivos fuente de `src/kit/` dentro del repo destino (estilo shadcn/ui). Sin dependencia
en runtime, control total del tema Tailwind por proyecto, sin versión que romper entre
kit y consumidor.

## Supabase

La skill **nunca provisiona un proyecto Supabase nuevo** — solo conecta a uno existente
(pide URL + anon key, o los detecta en `.env`) y genera SQL para que el usuario lo
aplique. Dos modos, elegidos en la entrevista:

- **Compartido** (proyecto Caramesgarcianico, ref `rucrcjcizdbsdrqmrcon`) — mismo
  `auth.users` que Desktop_Nav/CriptoFiscal/Game_Nav/Porfolio_Nico_V2. La entrevista pide
  un slug de proyecto (ej. `mi_app`); el SQL crea `schema {{slug}}` y todo dentro de él;
  el cliente generado usa `createClient(url, key, { db: { schema: '{{slug}}' } })`.
- **Aislado** — proyecto Supabase propio ya creado por el usuario (como BabIA). SQL va a
  `public`, cliente sin `db.schema`.

## Roles (configurables)

La entrevista pide una lista ordenada de menor a mayor privilegio (default sugerido
`user, mid, admin`, pero el usuario puede dar otra lista/longitud). El generador de SQL
construye dinámicamente:

```sql
create type {{schema}}.app_role as enum ({{roles_csv}});
```

Funciones `is_admin()` (rol tope) / `is_role_at_least(role)` generadas parametrizadas
sobre esa lista, mismo patrón `SECURITY DEFINER` que evita recursión en RLS ya probado en
Desktop_Nav (`desktop_nav.sql`). Trigger `prevent_role_change`: solo el rol tope puede
cambiar el rol de otro usuario, nadie cambia el propio. RLS de `profiles`: select
público, update solo propio (el rol tope puede tocar cualquiera), delete solo el rol tope.

## Esquema `profiles` generado

```sql
id uuid primary key references auth.users(id) on delete cascade,
username text unique,
first_name text,
last_name text,
avatar_url text,
role {{schema}}.app_role not null default '{{lowest_role}}',
created_at timestamptz default now(),
updated_at timestamptz default now()
```

- `email` no se duplica aquí — vive en `auth.users`, se edita vía
  `supabase.auth.updateUser({ email })` (Supabase confirma en ambas direcciones si
  "Secure email change" está activo).
- `username` no se pide en el signup (el clon de BabIA solo tiene firstName/lastName/
  email/password) — se autogenera del prefijo del email en el trigger `handle_new_user`
  y se puede cambiar después desde Profile.
- Bucket de avatar: `{{schema-o-nombre-proyecto}}-avatars`, políticas storage calcadas de
  Desktop_Nav (lectura pública, escritura solo dueño de `{user_id}/...`).

## Seguridad

Automatizado por el SQL/cliente generado (RLS en todas las tablas nuevas, trigger de
protección de rol, anon key únicamente en `.env` del cliente). Lo que es config del
dashboard Supabase (no vía SQL) queda como checklist manual impreso al final de la skill:

- Activar "Leaked password protection" en Auth settings.
- Activar "Confirm email" antes de permitir login.
- Confirmar que "Secure email change" está activo.
- Nunca versionar la `service_role` key.

## Diseño Login/Register

Clon exacto del diseño de BabIA (`AuthPage.tsx` + `InputGroup`/`PrimaryButton`/
`SocialButton`/`StepItem`/`Footer`), configurable en:

- Variante: split (vídeo hero + formulario) o centered (vídeo fullscreen + tarjeta).
- Branding: nombre, logo, vídeo/imagen hero, color de acento.
- Textos: título/subtítulo/labels/botones — objeto de config simple, un idioma por
  proyecto (sin i18n multi-idioma en v1).
- Sociales (Google/Github): ocultar, placeholder deshabilitado ("coming soon", como hoy
  en BabIA), o activar de verdad contra providers OAuth de Supabase.

## Diseño Profile

A diferencia de Login/Register, el Profile debe adaptarse al diseño del proyecto
destino, no clonar el de BabIA. Tres layouts posibles — `ProfilePage.tsx`,
`ProfileModal.tsx`, `ProfileDrawer.tsx` — comparten un `ProfileForm.tsx` interno (avatar
upload + username + botón "cambiar email"). La skill solo copia el layout elegido para
ese proyecto, nunca los tres.

**Admin panel** (incluido en el alcance v1): tabla de usuarios con avatar/username/rol,
dropdown de rol (deshabilitado sobre uno mismo), borrar usuario (deshabilitado sobre uno
mismo) — clon del patrón `AdminPanel.tsx` de Desktop_Nav, con roles dinámicos en vez de
fijos.

## La skill `/generar_login`

Vive en `~/.claude/skills/generar-login/SKILL.md`, invocable desde cualquier repo
destino. Referencia directa a `C:\GitHub\Login-Registro-componente\src\kit\` como fuente
de verdad única (mismo patrón que `device-frame`/Iphone_Clone: nunca duplicar el código
real en dos sitios).

Flujo al invocarse:

1. **Detecta stack del destino** — confirma React+Vite+Tailwind; si falta algo, avisa y
   pregunta si continuar o abortar.
2. **Detecta convención SQL existente** (`supabase/migrations/`, `SQL/`,
   `supabase/unified/`); si no hay ninguna, crea `supabase/migrations/<timestamp>_auth_kit.sql`.
3. **Entrevista** (una pregunta a la vez, con defaults sensatos):
   - Supabase: compartido vs. aislado → schema/slug, URL, anon key (o detecta `.env`).
   - Roles: lista ordenada (default `user, mid, admin`).
   - Diseño: variante, marca, logo, vídeo/imagen, color, textos (default = copia literal
     de BabIA si no se personaliza).
   - Sociales: ocultar / placeholder deshabilitado / activar de verdad (+ providers).
   - Perfil: layout (página / modal / drawer), campos editables (avatar+username+email
     siempre; extra opcional).
   - Panel admin: montar sí/no, cómo se accede (ítem de nav condicionado a
     `role === rol tope`).
   - Rutas: detecta `react-router-dom`; si existe, injerta rutas (`/login`, `/profile`,
     `/admin`); si no, entrega componentes sueltos.
4. **Genera y copia**: `src/auth-kit/` (código templado), `kit.config.ts` relleno, SQL
   migration en la ruta detectada, actualiza `.env.example`, imprime el checklist de
   seguridad manual.
5. **No hace commit ni push** — deja todo en working tree para revisión del usuario.

## Fuera de alcance (v1)

- Provisión de proyectos Supabase nuevos (Management API).
- i18n multi-idioma.
- CAPTCHA / Turnstile / hCaptcha.
- MFA.
- Tests automatizados del propio kit.

## Decisiones abiertas / supuestos a confirmar en implementación

- El signup no pide `username` (solo firstName/lastName/email/password, igual que
  BabIA); se autogenera del email. Si algún proyecto destino sí quiere pedirlo en el
  signup, se ajusta en esa entrevista puntual, no cambia el default del kit.
- El campo `bio` de Desktop_Nav no se incluye por defecto en el kit (no estaba en el
  pedido original); se puede añadir como campo opcional de `ProfileForm` si se pide en
  una futura vuelta.
