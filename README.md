## أم البراندات Brands Mom

Arabic RTL storefront for women's and children's clothing, built with Next.js App
Router. The storefront includes a searchable catalog, category filters, a cart,
and WhatsApp order handoff. The owner dashboard at `/admin` can add and
deactivate products.

## Local setup

1. Use Node.js supported by the installed Next.js version and PostgreSQL 15+.
2. Copy `.env.example` to `.env.local`, then set `DATABASE_URL`, the admin email,
   an admin password hash, and a random `AUTH_SECRET`. The WhatsApp number is
   public and can be changed through `NEXT_PUBLIC_WHATSAPP_NUMBER`.
3. Generate a password hash without saving a plaintext password:

   ```sh
   ADMIN_PASSWORD='your-unique-password' node -e 'const { randomBytes, scryptSync } = require("node:crypto"); const salt = randomBytes(16).toString("base64url"); process.stdout.write(`scrypt$${salt}$${scryptSync(process.env.ADMIN_PASSWORD, salt, 64).toString("base64url")}\n`)' 
   ```

   Copy the output into `ADMIN_PASSWORD_HASH`. Avoid saving the password in shell
   history or source control.
4. Apply the database schema:

   ```sh
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/prisma/shop-schema.sql
   ```
5. Start the app:

   ```sh
   npm run dev
   ```

When `DATABASE_URL` is not set, the storefront uses its sample catalog; admin
sign-in and product changes stay disabled until the database and owner settings
are configured. Product image URLs must use HTTPS. The checkout builds a
pre-filled order and opens WhatsApp; customers send it from WhatsApp to confirm.

## Security notes

- Admin credentials are checked on the server; passwords are stored as scrypt
  hashes in environment configuration, and sessions use signed, HTTP-only,
  same-site cookies.
- Login attempts are rate-limited in PostgreSQL. Use TLS for production database
  connections and keep `.env.local` out of source control.
- Product writes use validated server actions and parameterized SQL. The owner
  dashboard does not expose database credentials to the browser.
- Configure trusted proxy headers and HTTPS at deployment. The WhatsApp checkout
  is an order handoff, not a payment processor or a stored order record.

## Validation and build

```sh
npm run lint
npm run build
```
