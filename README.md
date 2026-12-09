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

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
