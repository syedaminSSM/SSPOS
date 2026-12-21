This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

### Test on a phone on your local network

Start Next.js so it listens on your network interface:

```bash
npm run dev -- --hostname 0.0.0.0
```

On the phone, open `http://<computer-LAN-IP>:3000` (for example,
`http://192.168.1.25:3000`) rather than `localhost`. Keep the phone on the same
network and allow the development server through the computer's firewall.
Authentication uses the current browser origin, so sign-in and registration
stay on the same host used to open the app.

## Themes

Use the sun/moon button in the navbar to switch between dark and light themes. The preference is saved in browser storage. Theme colors are centralized in `app/globals.css` under `:root` and `:root[data-theme="light"]`; update those CSS variables to adjust the global palette.

## Returns and exchanges

Open **Sales history** and choose **Return** beside a completed invoice. Returns
can be partial and are capped at the quantity originally sold. Record an
exchange for the same product, a different catalog product, or a cash refund;
different-product exchanges let the cashier choose whether to refund or collect
a cash difference. Select a reason such as expired, damaged, or wrong item.

Returns and cash adjustments are recorded for audit/history; cash is handled by
the cashier. This app does not currently track inventory, so returned products
do not change stock counts. Return records also do not change customer-credit
balances.

Apply the generated database migration before using returns:

```bash
npm run db:migrate
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

Locally, the app uses SQLite at `storage/database/pos.sqlite`. The database
directory is created automatically. Apply schema changes with `npm run db:migrate`.

Vercel has a temporary, per-function filesystem. For deployment smoke tests,
the app uses `/tmp/pos.sqlite`, but its data is not shared reliably between
function instances and can disappear when an instance is recycled. Use a
persistent hosted database before relying on Vercel for real users or data.
Product image uploads are also written to local storage and are not persistent
on Vercel.

For Vercel Preview testing, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`
to the trusted initial admin's credentials, and add `BETTER_AUTH_SECRET` and
`BETTER_AUTH_URL` in the Vercel project's Preview environment settings. Use a
strong unique password and keep it in Vercel's encrypted environment settings,
not in committed files. New public signups receive cashier access; admin access
requires both configured values. `.env.test` is a reference only; Vercel does
not load repository `.env` files. Vercel sets `VERCEL=1`
automatically, which selects `/tmp/pos.sqlite` and applies the bundled Drizzle
migrations when a server function initializes. The database and uploaded images
are still temporary and may differ between function instances or disappear.
Do not enter real customer or sales data on this test deployment.

After setting the Preview variables and redeploying, open
`/register/admin-registration-form` and register with the exact configured
initial admin email and password. If that account already exists as a cashier,
the form verifies its password and promotes it to admin. From **Admin > Team
overview**, administrators can change another user's role; the last admin
cannot be demoted.

To reset the local database, back it up first, then recreate it with
`npm run db:migrate`. This applies migrations to the existing database; remove
the SQLite file first only when you intend to erase all local users and records.

See [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) for the application scope,
architecture, current functionality, and roadmap.

Check out the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
