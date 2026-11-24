# DREAM AFRICAN STORE

Contemporary clothing shop for Ghana. Shoppers browse the collection, choose a size and colour, and check out as a guest. The owner manages pieces, stock, and orders from `/admin`.

Amounts are stored in pesewas and shown as GH₵. Demo checkout is the default and does not call Paystack. It is refused when `NODE_ENV` is production.

## What you need

- macOS
- Node.js 24
- Docker, via Colima in this setup
- The Supabase CLI

```bash
brew install supabase/tap/supabase colima docker docker-compose
mkdir -p ~/.docker
# Let the Docker client find the Compose plugin:
# add "/opt/homebrew/lib/docker/cli-plugins" to cliPluginsExtraDirs in ~/.docker/config.json
colima start --cpu 4 --memory 6 --disk 40
```

## App setup

```bash
cd "/Users/shugger_dadie/Dream African Store"
npm install
cp .env.example .env.local
```

Fill `.env.local` from `supabase status` after the database is running. `.env.example` lists the names only.

```bash
supabase start
supabase status
```

Put these values in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL` — API URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon key
- `SUPABASE_SERVICE_ROLE_KEY` — service role key, server only
- `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000`
- `PAYMENT_MODE` — `demo`
- `CRON_SECRET` — any long random string for the local release route

`supabase start` applies the SQL migrations and `supabase/seed.sql`. The seed is local sample data: 12 published pieces and one draft. Resetting the local database wipes that local data only.

```bash
supabase db reset
npm run seed:images
npm run db:types
```

`npm run db:types` writes `types/database.ts` from the local schema.

## First owner

There is no public sign-up. Create the owner with the service role, then sign in at `/admin/login`.

```bash
npm run admin:create -- owner@dreamafrican.store 'choose-a-long-password'
```

A signed-in customer cannot insert themselves into `admin_users`. Granting access is only possible with the service role.

## Photographs

Sample photographs live in `supabase/seed-images` and are listed in [docs/demo-image-sources.md](docs/demo-image-sources.md). They were generated for this project. Replace them with owner photography before a public launch. `npm run seed:images` uploads them to the private `product-images` bucket. Draft images stay private; the site serves a published image only through `/media/[imageId]`.

## Paystack test mode

Leave `PAYMENT_MODE=demo` until you have test keys. For hosted Paystack checkout:

1. Set `PAYMENT_MODE=paystack`.
2. Set `PAYSTACK_SECRET_KEY` to the test secret key.
3. Set `PAYSTACK_WEBHOOK_SECRET` to the test webhook signing secret, including the `whsec_` prefix.
4. Expose the app with a tunnel and set the Paystack webhook URL to `https://<tunnel>/api/paystack/webhook`.
5. Set `NEXT_PUBLIC_SITE_URL` to the public origin Paystack should redirect back to.

The server initializes the transaction, sends the shopper to Paystack hosted checkout with card and mobile money, verifies the webhook from the raw body, then confirms status, currency, and amount with Paystack before marking the order paid.

## Reservation expiry

Holds last for `reservation_ttl_minutes` on the store settings row (30 minutes in the sample). Expired holds are released:

- inside checkout and payment confirmation
- every minute by `pg_cron` when the local database has the extension
- by `POST /api/cron/release-reservations` with `Authorization: Bearer $CRON_SECRET`

## Run and check

```bash
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

Open `http://localhost:3000`.

### Demo order

1. Open The Plum Hour Dress.
2. Choose Plum and size M. The size guide is in centimetres and separates garment measurements from body measurements.
3. Add it to the bag and refresh. The bag remains.
4. Check out as a guest and choose pickup.
5. On the demo payment screen, mark the payment successful.
6. The private order link is the only way to see the order. The order number alone does not open it.
7. Sign in as the owner, open the order, and mark it ready for collection. The customer page shows the new status, and that SKU’s stock has dropped by one.

## Local URLs

- Shop: http://localhost:3000
- Admin: http://localhost:3000/admin
- Supabase API: http://127.0.0.1:54321

Studio, analytics, realtime, and edge functions are turned off in `supabase/config.toml` so the local stack stays small enough for this machine. Auth, Postgres, Storage, and the API stay on.

## Verified locally

- Migrations and `supabase/seed.sql` applied on the local Supabase stack.
- `npm test` passed, including the last-item reservation, a failed multi-item checkout with no leftover holds, a duplicate payment confirmation, guest and signed-in access denial, and the owner pickup update.
- `npm run typecheck`, `npm run lint`, and `npm run build` passed.
- In the browser, a guest chose The Plum Hour Dress in plum, size M, opened the centimetre size guide, kept the bag after refresh, chose pickup, completed the labelled demo payment, and opened the private order page. The owner saw SKU `PHD-PLUM-M` and GH₵ 890, marked it ready for collection, and the customer page updated. That SKU’s stock dropped by one, from 4 to 3.
- The homepage keeps the portrait and “Shop the collection” on screen at 360×640 and 390×844, and places the portrait beside the headline at 1280px.
- A shop URL for plum, size L, and in stock does not include The Plum Hour Dress, because plum large is sold out.

Paystack test keys, a public webhook tunnel, and any production host are the steps that need your credentials. This project does not deploy or change a remote database. Demo payment is refused when `NODE_ENV` is production, so use `npm run dev` for the labelled demo checkout.
