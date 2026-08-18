# NextStarter

**A production-shaped SaaS starter — Next.js 16 · Supabase · Stripe · Auth.js**

> 📦 **[View this starter on Wholesaas](https://wholesaas.com/scripts/nextstarter-production-ready-saas-starter-next-js-16-supabase-stripe)**
> — the official product page with a live demo, docs and download.

NextStarter is a complete, opinionated foundation for shipping a SaaS product:
authentication (Google + email/password), teams & organizations, Stripe billing,
an admin panel, moderation, contact/support, transactional email, notifications,
SEO, security hardening, and a hand-built Tailwind design system — all wired
together and tested.

Built by **[wholesaas.com](https://wholesaas.com)** — see the
[NextStarter product page](https://wholesaas.com/scripts/nextstarter-production-ready-saas-starter-next-js-16-supabase-stripe)
or browse the site for more ready-to-ship SaaS scripts and starters.

## Screenshots

| Marketing site | Dashboard |
| --- | --- |
| ![Home](screenshots/home.png) | ![Dashboard overview](screenshots/dashboard-overview.png) |

| Posts | Billing |
| --- | --- |
| ![Posts](screenshots/dashboard-posts.png) | ![Billing](screenshots/dashboard-billing.png) |

More screenshots live in the [`screenshots/`](screenshots/) folder.

## Features

- **Authentication (Auth.js v5)** — Google OAuth + email/password, email
  verification, password reset, JWT sessions with session invalidation
  ("sign out everywhere"), role & status baked into the token
- **Authorization (RBAC)** — platform roles (User/Moderator/Admin), per-org
  roles (Owner/Admin/Member), a server-only DAL that re-checks every action,
  permission maps, ownership/IDOR protection, optimistic proxy redirects
- **Teams & organizations** — multi-tenant workspaces, invitations by email,
  role management, org switching, ownership transfer, org deletion with cascade
- **Billing (Stripe)** — Free/Pro/Team plans (monthly + annual), Checkout
  Sessions, Customer Portal, signed webhooks with idempotency, subscriptions
  synced to the database, plan-gated features
- **Admin panel** — dashboard with MRR/signups, user/org/subscription
  management, feature flags, app settings, audit-log viewer
- **Moderation** — report content, moderation queue, hide/warn/suspend,
  resolve/dismiss, notifications + email to affected users
- **Contact & support** — public contact form (honeypot + rate limiting),
  admin inbox with reply-by-email
- **Transactional email** — React Email templates (verify, reset, invite,
  receipts, payment-failed, contact), Resend integration with console-logged
  fallback in development
- **Notifications** — in-app bell + inbox, per-category email preferences,
  mandatory alerts for security/moderation events
- **Marketing site** — landing, features, pricing (plan-config driven), blog,
  FAQ, contact, help
- **Legal pages** — Terms, Privacy, Cookies (with consent banner), AUP,
  Refunds, DPA, Subprocessors
- **Design system** — hand-built Tailwind v4 components (no Radix): buttons,
  dialogs, dropdowns, tabs, toasts, forms (react-hook-form + zod), data tables,
  light/dark themes with no flash
- **Security hardening** — CSP + security headers, rate limiting, env-var
  validation, no secrets in the client bundle
- **Testing** — Playwright E2E suite covering auth, access control, billing,
  moderation, contact, and organizations

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, React 19, TypeScript, Tailwind v4) |
| Database | Supabase Postgres via [Prisma 7](https://prisma.io) |
| Auth | [Auth.js v5](https://authjs.dev) (Google + credentials, Prisma adapter) |
| Billing | [Stripe](https://stripe.com) |
| Email | [Resend](https://resend.com) + [React Email](https://react.email) |
| Validation | zod + react-hook-form |
| Testing | [Playwright](https://playwright.dev) |

## Getting started

### Prerequisites

- Node.js **22.6+**
- A [Supabase](https://supabase.com) project (Postgres database)
- Optional: Google OAuth credentials, Stripe account, Resend API key

### 1. Install

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in the values — see `.env.example` for detailed comments on each variable.
At minimum you need:

| Variable | Where to find it |
| --- | --- |
| `DATABASE_URL` | Supabase → Project Settings → Database → **Transaction pooler** (port 6543) |
| `DIRECT_URL` | Supabase → Project Settings → Database → **Session pooler** (port 5432) — used for migrations |
| `AUTH_SECRET` | Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` for local dev |

Everything else (Google OAuth, Stripe, Resend) is optional — the app degrades
gracefully and every flow stays testable with those left blank.

### 3. Create the database schema

```bash
npm run db:migrate        # create + apply migrations (or `npm run db:deploy`)
```

### 4. Seed the database

```bash
npm run db:seed
```

The seed creates a demo dataset: users, organizations, subscriptions, posts,
reports, feature flags, and more. It is **idempotent** — safe to re-run.

All seeded accounts use the password **`Password123!`**:

| Email | Role |
| --- | --- |
| `admin@nextstarter.dev` | Admin (platform) |
| `moderator@nextstarter.dev` | Moderator (platform) |
| `demo@nextstarter.dev` | Regular user + owner of "Acme Corp" |

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create + apply a new migration |
| `npm run db:deploy` | Apply pending migrations |
| `npm run db:push` | Push schema changes without migrations |
| `npm run db:seed` | Seed the database (idempotent) |
| `npm run db:studio` | Open Prisma Studio |
| `npm run email:dev` | Preview React Email templates |
| `npm run test:e2e` | Run the Playwright E2E suite |

## Project structure

```
prisma/                  # Schema, migrations, seed
src/
  app/                   # App Router routes (marketing, auth, legal, dashboard, admin, moderation, api)
  components/            # UI primitives + feature components
  emails/                # React Email templates
  generated/prisma/      # Generated Prisma client (gitignored)
  hooks/                 # Custom React hooks
  lib/                   # Server-only logic: DAL, billing, audit, notifications, validations…
  types/                 # TypeScript ambient types (next-auth augmentation)
screenshots/             # Captured app screenshots (docs)
tests/                   # Playwright E2E suite
```

## Testing

```bash
npm run test:e2e
```

The Playwright suite starts its own dev server and database seed, so it runs
against a clean, isolated dataset (test rows are namespaced and cleaned up
afterward).

## Deployment

Deploy to Vercel (or any Node host). Set the same environment variables from
`.env.local` plus `STRIPE_WEBHOOK_SECRET` for billing and `RESEND_API_KEY` for
email. Run `npm run db:deploy` against the production database before the first
deploy, and configure the Stripe webhook to
`https://<your-domain>/api/webhooks/stripe`.

## License

NextStarter is licensed under the **Wholesaas Commercial License** (free scripts) —
see [LICENSE](LICENSE) and the full license at
[https://wholesaas.com/licenses](https://wholesaas.com/licenses).

In short: use it in unlimited personal and commercial projects, modify it, and
ship or sell the products you build with it. You may not resell or redistribute
the script itself as a standalone product, republish it as your own work, or
remove the license/copyright notices. Third-party dependencies keep their own
(MIT/Apache-2.0/BSD) licenses.

NextStarter is created and maintained by **[wholesaas.com](https://wholesaas.com)**.
Get it from the [official product page](https://wholesaas.com/scripts/nextstarter-production-ready-saas-starter-next-js-16-supabase-stripe)
and visit the site for more SaaS scripts, starters, and boilerplates.
