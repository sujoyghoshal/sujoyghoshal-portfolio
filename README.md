# Sujoy Ghoshal — Portfolio & Freelance Platform

A full-stack personal portfolio and freelance agency platform with a colorful public site, project inquiries, quotations, milestone payments (Razorpay / Stripe), invoices, a client dashboard and an admin CMS.

> **Content policy built in:** all seeded content comes from the resume. There are no fabricated testimonials, team members, metrics or projects. Testimonials submitted publicly stay hidden until an admin approves them, and skill indicators show *evidence* (projects using the skill, used at work) instead of self-rated percentages.

---

## Stack

| Layer | Tech |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Components, Server Actions), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn/ui-style primitives (`components.json` included), Lucide icons, Framer Motion, Lenis |
| Fonts | Inter (body), Space Grotesk (display), Geist Mono (labels) via `next/font` |
| Database | PostgreSQL + Prisma 6 (migrations in `prisma/migrations`) |
| Auth | Auth.js v5 — Google OAuth + email/password, email verification, password reset, RBAC |
| Payments | Razorpay (INR) and Stripe Checkout (USD), signature-verified webhooks |
| Files | Cloudinary (local disk fallback in development) |
| Email | Resend, or any SMTP server (Nodemailer) |
| Invoices | PDF generated on demand with `pdf-lib` |

## Features

**Public site**: an animated hero, color-coded projects and services, scroll reveals, smooth anchor navigation, animated counters, project filters and light/dark themes. Motion respects `prefers-reduced-motion`.

**Inquiry system**: a validated form with file upload (checked by magic bytes, stored privately), a honeypot, rate limiting and a unique inquiry ID (`SG-2612-7F3K9Q`). It confirms to the client by email, notifies the admin, and records a status timeline: New → Reviewed → Discussion → Proposal Sent → Accepted → In Progress → Completed / Rejected.

**Quotations & payments**
- The admin builds a quotation (line items, tax and a payment schedule: advance → milestones → final). Totals are always computed on the server.
- The client accepts the quotation in their dashboard, which creates a client project.
- Each milestone is paid via Razorpay or Stripe. The browser sends only the milestone ID; the amount comes from the database.
- A payment is marked PAID only after HMAC verification and an API re-fetch (Razorpay), or a verified webhook / session lookup (Stripe). Fulfilment is idempotent, and any amount mismatch is flagged.
- A PDF invoice is created automatically, and admins can issue full or partial refunds through the provider API.
- Payment statuses: Pending / Processing / Paid / Failed / Refunded.

**Client dashboard**: overview, inquiries with timeline, quotations, accept/decline, pay, project progress, transaction history, invoice downloads, notifications, and profile with billing details and password.

**Admin dashboard**: live stats and a revenue chart, inquiries (status, notes, attachments), quotations, client projects, clients (edit, role, disable), payments with refunds, and portfolio projects with screenshots and categories. It also covers services and prices, team, testimonials (approve), skills, resume entries, homepage content (hero, stats, contact, social links), resume / photo / logo uploads, settings (website, SEO, invoice details, payment toggles, integration status) and an audit log.

---

## Folder structure

```
prisma/               schema.prisma · migrations/ · seed.ts (resume data)
public/brand/         logo-dark.svg · logo-light.svg · icon-dark.svg · icon-light.svg
public/images/        profile.jpg
public/resume/        Sujoy_Ghoshal_Resume.pdf
src/
  app/
    (site)/           public pages: home, projects, projects/[slug], hire, privacy, terms
    (auth)/           login, register, forgot-password, reset-password, verify-email
    dashboard/        client dashboard
    admin/            admin dashboard
    api/              auth, payments (razorpay, stripe), webhooks, invoices, attachments
    actions/          server actions (public, inquiry, auth, client, admin/*)
    sitemap.ts · robots.ts · opengraph-image.tsx · icon.svg · manifest.ts
  components/         ui/ · brand/ · motion/ · sections/ · site/ · forms/ · dashboard/
  lib/                db, env, settings, content, rbac, validators, pricing, storage,
                      email(s), rate-limit, audit, invoice-pdf, payments/*
  auth.ts · auth.config.ts · middleware.ts
tests/                unit tests (pricing)
```

---

## Local setup

Requirements: **Node 20+** and **PostgreSQL 14+** (local, Docker, or a free Neon/Supabase database).

```bash
cd SujoyGhoshal
npm install
cp .env.example .env          # then fill in the values (see below)
npx auth secret               # writes AUTH_SECRET into .env.local (or use: openssl rand -base64 32)

npx prisma migrate deploy     # create tables
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='a-strong-password' npm run db:seed

npm run dev                   # http://localhost:3000
```

The seed is safe to re-run: each section is inserted only when its table is empty, so admin edits are never overwritten.

**Becoming admin.** Either seed an admin as above, or put your email in `ADMIN_EMAILS` and register or sign in with Google using that email. Role changes take effect immediately, because every session is re-checked against the database.

**Emails in development.** Use a local SMTP capture inbox or a verified Resend sender to test authentication. Verification links, reset links, and sign-in codes are excluded from application logs.

### Run locally with Docker

Start Docker Desktop or another Docker Engine with Compose support. Set `AUTH_SECRET` in `.env` if it is missing. Start the app and PostgreSQL with `docker compose up --build`, then open [localhost:3001](http://localhost:3001).

Compose applies migrations and seeds the portfolio before building the app. Its database and uploads are stored in Docker volumes. Non-authentication email can go to the container log. Google sign-in and payment credentials are omitted from this local setup.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (Vitest) |
| `npm run db:migrate` | Create a new migration after editing `schema.prisma` |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Seed resume content |
| `npm run db:studio` | Browse the database |

---

## Environment variables

See [`.env.example`](.env.example) for the full list. **Never commit `.env`.** Secrets are read only on the server; the only public variable is `NEXT_PUBLIC_SITE_URL`.

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | ✅ | e.g. `https://sujoyghoshal.in` — used for links in emails, OG, sitemap |
| `DATABASE_URL` / `DIRECT_URL` | ✅ | Pooled and direct Postgres URLs (they can be the same locally) |
| `AUTH_SECRET` | ✅ | `npx auth secret` |
| `ADMIN_EMAILS` | ✅ | Comma-separated emails that get the ADMIN role |
| `IP_HASH_SALT` | ✅ | Random string; IPs are only stored as salted hashes |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | optional | Enables "Continue with Google" |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | optional | Enables "Continue with GitHub" (OAuth App, callback `<site>/api/auth/callback/github`). Only a verified primary GitHub email is accepted |
| `AUTH_LINKEDIN_ID` / `AUTH_LINKEDIN_SECRET` | optional | Enables "Continue with LinkedIn" (app with the *Sign In with LinkedIn using OpenID Connect* product, redirect `<site>/api/auth/callback/linkedin`) |
| `AUTH_OTP_SECRET` | for email OTP | Separate random secret, at least 32 characters, plus a verified email sender and mail transport |
| `FIREBASE_API_KEY` / `FIREBASE_PROJECT_ID` / `FIREBASE_AUTH_DOMAIN` / `FIREBASE_APP_ID` | for mobile OTP | Firebase web-app config (public values). Real SMS needs the Blaze plan |
| `RESEND_API_KEY` **or** `SMTP_*` | prod ✅ | Email delivery |
| `EMAIL_FROM` | prod ✅ | e.g. `Sujoy Ghoshal <hello@yourdomain.com>` (must be a verified domain) |
| `CLOUDINARY_*` | prod ✅ | Required on Vercel (read-only filesystem) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | for INR payments | |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | for USD payments | |

Pay buttons only appear when a provider is configured **and** enabled in *Admin → Settings*. Otherwise the client sees an honest "payment details will be emailed" note, never a fake checkout.

## Authentication setup

Auth.js issues the site session for Google, passwords, email codes and phone codes. All sign-in methods use the same Prisma accounts and server-checked roles. Registration can collect an optional contact number. A user verifies their sign-in number separately from the Profile page.

### Mobile OTP with Firebase Phone Auth

The browser asks Firebase to send the SMS (with an invisible reCAPTCHA) and confirms the code with Firebase. The server then accepts only a fresh, single-use, Google-signed Firebase ID token for that phone number and starts the normal site session. No SMS codes are stored by this app.

1. Create a project at https://console.firebase.google.com and add a **Web app** (Project settings → General → Your apps). Copy `apiKey`, `authDomain`, `projectId` and `appId` into `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID` and `FIREBASE_APP_ID`.
2. Enable **Authentication → Sign-in method → Phone**.
3. Under **Authentication → Settings → Authorized domains**, keep `localhost` and add your production domain.
4. Free testing: in the Phone provider settings add **Phone numbers for testing** (e.g. `+91 98765 43210` with code `123456`). No SMS is sent and no billing is needed.
5. Real SMS to any number requires the **Blaze (pay as you go)** plan; Firebase bills each SMS. Set a budget alert in Google Cloud Billing.
6. Restart the app, sign in with Google or email, open **Dashboard → Profile → Mobile sign-in**, and verify your number. Then sign out and choose **Continue with mobile number**.

Indian numbers are accepted as `98765 43210`, `098765 43210` or `919876543210`; other countries need their country code. Firebase error codes (e.g. `auth/billing-not-enabled`) are logged in the browser console. Replacing a verified number signs out the account's existing sessions.

### Resend SMTP and email OTP

1. In Resend, add a sending domain you control, such as `mail.sujoyghoshal.in`. In GoDaddy, add the exact SPF and DKIM records Resend supplies and verify the domain in Resend. Use a sender on that verified domain, such as `Sujoy Ghoshal <login@mail.sujoyghoshal.in>`. [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction)
2. In **Vercel → Project → Settings → Environment Variables → Production**, set `EMAIL_FROM` to that sender. Set `EMAIL_TRANSPORT=smtp`, `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=587`, `SMTP_USER=resend` and `SMTP_PASSWORD` to a Resend sending API key. To use the Resend HTTPS transport instead, leave `EMAIL_TRANSPORT` blank and set `RESEND_API_KEY`. [Resend SMTP](https://resend.com/docs/send-with-smtp)
3. Generate `AUTH_OTP_SECRET` with `openssl rand -base64 32` and save it as a separate Vercel secret. Keep the current `AUTH_SECRET` to preserve existing sessions. Apply committed migrations with `npm run db:deploy` against the production Postgres URLs, then redeploy. Email OTP appears when a sender, mail transport and OTP secret are configured.
4. Verify registration, password reset and email OTP using an inbox you control. OTP works on an existing account, expires after five minutes, allows five guesses per code, and enforces at least 60 seconds between sends. Additional address, IP and shared delivery limits apply. Resend Free currently includes 3,000 emails per month and 100 per day, shared with other application email. [Resend pricing](https://resend.com/pricing)

The Google OAuth production redirect URI is `https://www.sujoyghoshal.in/api/auth/callback/google`. Add it to the Google Web application client used by Vercel. Set `NEXT_PUBLIC_SITE_URL=https://www.sujoyghoshal.in` in Vercel Production. Keep `http://localhost:3000/api/auth/callback/google` if you also use Google sign-in locally.

### Optional Supabase PostgreSQL

The existing Neon database can host the new migration without moving any live customer records. Supabase is also compatible as a PostgreSQL host. Use Auth.js for authentication on either database so the existing Google account links, roles, password hashes, sessions and application IDs continue to work.

1. For a Supabase move, back up the existing Postgres database and restore it to the target before switching production. In Supabase **Connect**, use a pooled connection for `DATABASE_URL` (`?pgbouncer=true` for transaction pooling), and use a direct connection or Supavisor session pooler for `DIRECT_URL`. Use a trusted Prisma role as described in the Supabase guide. [Prisma on Supabase](https://supabase.com/docs/guides/database/prisma)
2. Disable the **Data API** and automatic exposure of new tables. After applying migrations, run [`prisma/supabase-rls.sql`](prisma/supabase-rls.sql) in the Supabase SQL editor. It enables RLS on application tables and blocks browser-accessible roles. Prisma must connect as a server-only role with `BYPASSRLS` and the required database grants. The app enforces every user and admin authorization check on the server. No Supabase service-role key is needed by this app. [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api)
3. Verify table access and sign-in on the restored database before switching the Vercel Production connection strings. Supabase Free currently includes a 500 MB database and pauses inactive projects. [Supabase pricing](https://supabase.com/pricing)

Vercel Hobby is for personal, non-commercial projects. Check the terms before operating the existing freelance payment features on a free deployment. [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines)

---

## Google OAuth setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create or select a project.
2. **APIs & Services → OAuth consent screen**: choose *External*, add the app name, support email and your domain, and add scopes `email`, `profile`, `openid`. Publish the app when ready.
3. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   - Authorized JavaScript origins: `http://localhost:3000`, `https://yourdomain.com`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`, `https://yourdomain.com/api/auth/callback/google`
4. Copy the client ID and secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

Google sign-in links to an existing account with the same email. If that account had an **unverified** password, the password is removed for safety (Google proves ownership; whoever set the password may not own the address).

## Razorpay setup (INR)

1. Create an account at [razorpay.com](https://razorpay.com) and complete KYC for live mode. Test mode works immediately.
2. **Dashboard → Account & Settings → API Keys** → generate a key, then set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. **Settings → Payment capture**: enable **automatic capture** (the verify route also captures as a fallback).
4. **Settings → Webhooks → Add new webhook**
   - URL: `https://yourdomain.com/api/webhooks/razorpay`
   - Secret: a random string → `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.failed`, `refund.processed`
5. Test with Razorpay's [test cards / UPI IDs](https://razorpay.com/docs/payments/payments/test-card-details/).

How a payment flows:
1. `POST /api/payments/razorpay/order` creates an order using the milestone amount from the database.
2. Razorpay Checkout opens in the browser.
3. `POST /api/payments/razorpay/verify` checks the HMAC signature (`order_id|payment_id`) and re-fetches the payment from Razorpay to confirm the amount and status.
4. The webhook confirms the same payment independently.

Both paths share an idempotent fulfilment function, so the payment is marked PAID once and gets exactly one invoice.

## Stripe setup (international, USD)

1. Create an account at [stripe.com](https://stripe.com) (availability depends on your country; Stripe India supports international payments for registered businesses).
2. **Developers → API keys** → set `STRIPE_SECRET_KEY` (use `sk_test_…` while testing).
3. **Developers → Webhooks → Add endpoint**
   - URL: `https://yourdomain.com/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`
   - Copy the signing secret → `STRIPE_WEBHOOK_SECRET`
4. Local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe` (the CLI prints a temporary `whsec_…`).

Quotations in **INR** offer Razorpay; quotations in **USD** offer Stripe (or Razorpay if Stripe isn't configured and your Razorpay account accepts international payments).

## Cloudinary setup

Create a free account at [cloudinary.com](https://cloudinary.com) and copy the cloud name, API key and secret into `CLOUDINARY_*`.
- Public images and the resume go to `sujoyghoshal/<folder>`.
- Inquiry attachments are uploaded as **authenticated** (private) assets and served only through `/api/attachments/[id]`, via short-lived signed URLs, to admins or the owning client.

## Email setup

**Resend (recommended):** add and verify your domain at [resend.com](https://resend.com), create an API key, then set `RESEND_API_KEY` and `EMAIL_FROM`.
**SMTP:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASSWORD` (for example Gmail with an App Password, Zoho or Brevo).

---

## Deployment (Vercel + managed Postgres)

1. **Database**: create a Postgres database on [Neon](https://neon.tech) (or Supabase / Vercel Postgres).
   - `DATABASE_URL` = the **pooled** connection string
   - `DIRECT_URL` = the **direct** connection string
2. **Push the code** to a GitHub repository. `.env`, uploads and private storage are git-ignored.
3. **Import the repo in Vercel**: framework *Next.js*, root directory `SujoyGhoshal` if it sits inside a larger repo.
4. **Add every environment variable** from the table above in *Project → Settings → Environment Variables*, with `NEXT_PUBLIC_SITE_URL` set to your production domain.
5. **Build command**: the default `npm run build` (it runs `prisma generate`). To apply migrations on each deploy, set the build command to `npx prisma migrate deploy && npm run build`, or run `npm run db:deploy` once from your machine against the production `DIRECT_URL`.
6. **Seed once**: `DATABASE_URL=… DIRECT_URL=… SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npm run db:seed`
7. **Add your domain** in Vercel, then update the Google OAuth redirect URI and the Razorpay/Stripe webhook URLs to the production domain.
8. **Smoke test**: submit an inquiry, register and verify, send a quotation from admin, accept it, pay in test mode, download the invoice, then switch the keys to live.

## Deployment on Render

1. In Render, create a Blueprint from the repository and branch that contain [`render.yaml`](render.yaml). The Blueprint defines a paid web service with 0.5 CPU and 512 MB of RAM. It applies committed Prisma migrations before the Next.js build, because the build uses PostgreSQL.
2. Supply the production database URLs when Render prompts for them. Reuse the existing PostgreSQL database to keep accounts, quotations, and payment history. For a new database, run `npm run db:seed` once to populate the portfolio. If the web service and Render Postgres are in the same region, use the database's internal URL. A direct connection can serve as both `DATABASE_URL` and `DIRECT_URL`.
3. Set `NEXT_PUBLIC_SITE_URL` to the site's planned HTTPS address. Reuse `AUTH_SECRET` and `IP_HASH_SALT` from the current production deployment if available. For a new site, generate each independently with `openssl rand -base64 32`. Set `ADMIN_EMAILS` to the email addresses that should have admin access.
4. In the service's Environment settings, configure email delivery and Cloudinary using the variable names in [`.env.example`](.env.example). Cloudinary keeps uploads available across redeploys. If you use Google sign-in, also configure its credentials and add `https://YOUR-DOMAIN/api/auth/callback/google` to the OAuth client.
5. Check the new service on its `onrender.com` address. In the service's Custom Domains settings, add your domain and apply the DNS records Render provides. Verify HTTPS and sign-in on the custom domain before retiring the old service.
6. In Razorpay Test Mode, configure the webhook at `https://YOUR-DOMAIN/api/webhooks/razorpay` and set the matching test credentials and webhook secret in Render. Complete a test checkout and check the invoice and webhook delivery. Then use the live credentials and the live webhook secret. If your live key uses an IP allowlist, enter every assigned dedicated outbound IPv4 address for the Render service.

---

## Security

- **Authorization on the server everywhere.** Middleware only redirects; every admin page, server action and API route calls `requireAdmin()` / `requireUser()`, which reloads the user from the database (role, disabled flag, `tokenVersion`).
- **Sessions**: Auth.js JWT in an HttpOnly, Secure, SameSite cookie. A password reset, role change or account disable bumps `tokenVersion`, which invalidates existing sessions.
- **Passwords**: bcrypt (cost 12). Login is rate-limited per email and per IP, with no user enumeration on register or forgot-password. Verification and reset tokens are stored as SHA-256 hashes, single-use and time-limited.
- **CSRF**: Server Actions verify Origin; JSON payment routes enforce same-origin; webhooks use HMAC signatures.
- **Input validation**: zod on every input. Prisma parameterizes all queries (the one raw query uses tagged templates).
- **XSS**: React escaping, escaped email templates, escaped JSON-LD, and a strict CSP plus security headers in `next.config.ts`.
- **Uploads**: file types are detected by magic bytes (no SVG/HTML), size-limited, and private files are never publicly addressable.
- **Payments**: amounts are computed server-side; signatures and webhooks are verified; event IDs are de-duplicated; fulfilment is idempotent; amount mismatches are flagged. Card data never touches this server.
- **Rate limiting**: Postgres-backed, so it works across serverless instances (inquiries, testimonials, auth, payments).
- **Audit log**: sensitive actions are recorded with the actor and a salted IP hash (*Admin → Activity log*).

## Testing

- `npm test` runs the pricing unit tests (totals, tax, milestone splits that always sum exactly).
- The full flow was verified end to end against a production build with a headless browser:
  inquiry + attachment → verification email → login → admin status, note and attachment → quotation → send → accept → signed Razorpay webhook (including a tampered-amount case) → invoice PDF → refund paths → password reset revoking old sessions.

## After you deploy — content to-dos

- **Team**: only you are seeded. Add your three teammates in *Admin → Team* with their real photos and links.
- **Projects**: add GitHub and live-demo URLs, and upload real screenshots. Until then, cards show a generated "code window" cover, never fake screenshots.
- **Testimonials**: none are seeded. Ask past clients to use "Leave a testimonial", then approve them.
- **Stats**: the four headline numbers (10+ projects, 10+ clients, 4 team members, 100%) are editable in *Admin → Homepage content*. Keep them accurate.
- **Social links**: LinkedIn and GitHub are seeded. Add Instagram and others in *Admin → Homepage content*.
- **Invoice details**: add your legal name, address and GSTIN in *Admin → Settings*.
