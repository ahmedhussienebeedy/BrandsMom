## أم البراندات Brands Mom

Arabic RTL storefront for women's and children's clothing, built with Next.js App
Router. The storefront includes a searchable catalog, category filters, a cart,
and WhatsApp order handoff. Orders are saved in PostgreSQL before opening
WhatsApp. The owner dashboard at `/admin` can manage products and view/update
the latest 100 order statuses.

## Local setup

1. Use Node.js supported by the installed Next.js version and PostgreSQL 15+.
2. Copy `.env.example` to `.env.local`, then set `DATABASE_URL`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD_HASH`, and a random `AUTH_SECRET`. Create/connect a Vercel
   Blob store from the project's Storage settings and make sure
   `BLOB_READ_WRITE_TOKEN` is available in local and deployed environments.
   Configure the same
   variables in Vercel Project Settings → Environment Variables, then redeploy.
   The WhatsApp number is public and can be changed through
   `NEXT_PUBLIC_WHATSAPP_NUMBER`.
3. Generate a password hash without printing or saving the plaintext password:

   ```sh
   node make-hash.mjs
   ```

   The password prompt is hidden. Copy the `ADMIN_PASSWORD_HASH=...` output to
   your local `.env.local` and Vercel's Environment Variables. Keep the password
   itself in a password manager.
4. Apply the database schema:

   ```sh
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/prisma/shop-schema.sql
   ```

   Re-run this command after updating an existing database to add product cost
   tracking and the manual expenses table. Existing orders retain their original
   product and sale-price snapshots; costs from before this update are unknown
   until they are recorded for the products.
5. Start the app:

   ```sh
   npm run dev
   ```

The admin accounting summary counts confirmed, preparing, shipped, and delivered
orders as sales, and excludes awaiting-confirmation and cancelled orders. It
calculates estimated profit as confirmed sales minus snapshotted product costs
and manually recorded expenses. Costs and expenses not recorded in the system
are not included, so the estimate can be incomplete.

When `DATABASE_URL` is not set, the storefront uses its sample catalog; admin
sign-in and product changes stay disabled until the database and owner settings
are configured. Product images can be uploaded from the admin page to Vercel Blob (JPG, PNG,
WebP, or AVIF, up to 5 MB), or entered as HTTPS URLs. The checkout builds a
pre-filled order, saves a snapshot of the products and prices to PostgreSQL, and
opens WhatsApp; customers send it from WhatsApp to confirm. Orders start as
`awaiting_confirmation` because opening WhatsApp does not prove that the customer
sent the message.

## Security notes

- Admin credentials are checked on the server; passwords are stored as scrypt
  hashes in environment configuration, and sessions use signed, HTTP-only,
  same-site cookies.
- Login attempts are rate-limited in PostgreSQL. Use TLS for production database
  connections and keep `.env.local` out of source control.
- Product writes use validated server actions and parameterized SQL. The owner
  dashboard does not expose database credentials to the browser.
- Orders are created server-side with the current database prices and a product
  snapshot, so edited client-side prices are never trusted.
- Configure trusted proxy headers and HTTPS at deployment. The WhatsApp checkout
  is an order handoff, not a payment processor or a stored order record.

## Validation and build

```sh
npm run lint
npm run build
```
