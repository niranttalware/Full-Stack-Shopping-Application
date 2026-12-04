# ShopHub – Full-Stack Shopping Application

A full-stack e-commerce app with a customer storefront and an admin panel.

**Live demo:** https://shopping-app.nirantt3120.workers.dev/

**Stack:** React 19 + TypeScript + Tailwind CSS · Node.js + Express 5 · MySQL (local) / Cloudflare D1 (production) · JWT auth · Playwright tests

## Features

**Customers**
- Sign up, log in, protected routes
- Browse and search products by category
- Product details with ratings
- Cart with persistent storage
- Checkout and order placement
- Order history, order details, order cancellation

**Admin**
- Dashboard for products and orders
- Product CRUD (add, edit, delete)
- Hierarchical categories
- Update order status, view all orders, manage users

## How it is deployed

The app runs on **Cloudflare Workers** as a single Worker that serves both parts:

| Part | How it runs on Cloudflare |
|---|---|
| Frontend | Built React files (`e-com_frontend/build`) served as static assets |
| Backend | Express app wrapped by `worker-entry.js` (`httpServerHandler`), handling `/api/*` |
| Database | Cloudflare **D1** (SQLite), bound as `DB` in `wrangler.jsonc` |
| Secrets | `JWT_SECRET`, stored with `wrangler secret` |

Locally the same code runs as a normal Node server against MySQL. `db.js` uses the local MySQL pool by default and switches to D1 when `worker-entry.js` starts on Cloudflare.

## Project structure

```
e-com_backend/
  server.js          Express app (runs locally with node)
  worker-entry.js    Cloudflare entry point (not used locally)
  wrangler.jsonc     Cloudflare config (D1 binding, static assets)
  db.js              MySQL pool locally, D1 adapter on Cloudflare
  routes/            auth, products, orders
  middlewares/       JWT auth and admin checks
  db/d1-schema.sql   D1 (SQLite) schema
seedProducts.js      Seeds products
e-com_frontend/
  src/               React app
  tests/             Playwright tests
shopdb.sql           MySQL dump (products + users) for local setup
```

## Run locally

**Requirements:** Node.js 18+, MySQL 8.

### 1. Database

In the MySQL client:

```sql
CREATE DATABASE IF NOT EXISTS shopdb;
USE shopdb;
source /path/to/shopdb.sql;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Processing',
  addr_fullName VARCHAR(150), addr_mobile VARCHAR(20), addr_house VARCHAR(255),
  addr_pincode VARCHAR(10), addr_city VARCHAR(100), addr_state VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id VARCHAR(50), title VARCHAR(255), price DECIMAL(10,2),
  quantity INT, image TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);
```

`shopdb.sql` creates `products` and `users`. The two `orders` tables are not in that dump, so create them as above.

### 2. Backend (port 5000)

Create `e-com_backend/.env` (git-ignored):

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASS=your-mysql-password
DB_NAME=shopdb
DB_PORT=3306
JWT_SECRET=any-long-random-text
```

Note the variable is `DB_PASS`, not `DB_PASSWORD`.

```bash
cd e-com_backend
npm install
npm start
```

Check it at http://localhost:5000/api/products. The backend connects with SSL (`rejectUnauthorized: false`) in `db.js`; if your local MySQL has SSL disabled, adjust the `ssl` option there.

### 3. Frontend (port 3000)

Create `e-com_frontend/.env.development` (git-ignored):

```
REACT_APP_API_URL=http://localhost:5000
```

```bash
cd e-com_frontend
npm install        # add --legacy-peer-deps if you hit a peer dependency conflict
npm start
```

Open http://localhost:3000. Restart `npm start` after editing env files.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| User | xyz@gmail.com | 123456 |
| Admin | admin@gmail.com | admin@123 |

These are seeded demo accounts. Change them on any public deployment.

## Development workflow (change → test locally → redeploy)

Run these from `e-com_backend`. Wrangler is installed as a dev dependency.

| Step | Command | What it does |
|---|---|---|
| 1. Develop | `npm run dev` + `npm start` in `e-com_frontend` | Express with auto-reload on MySQL, React dev server |
| 2. Test on the Cloudflare runtime | `npm run d1:schema:local` (once), then `npm run cf:preview` | Builds the frontend and runs the Worker locally on http://localhost:8787 with a **local** D1 copy |
| 3. Check the deploy builds | `npm run cf:dry-run` | Builds and validates, uploads nothing |
| 4. Deploy | `npm run cf:deploy` | Builds the frontend, then deploys the Worker |

Rules that keep local and Cloudflare in sync:

- **Database changes go in two places.** If you add or change a table or column, update the MySQL setup (`shopdb.sql` / the SQL in this README) **and** `db/d1-schema.sql`. Apply the change to live D1 with `npx wrangler d1 execute shopping-app-db --remote --command "ALTER TABLE ..."`. `d1:schema:remote` re-runs the whole file and would fail on existing tables, so don't use it on a live database.
- **Write SQL both databases accept.** D1 is SQLite and local is MySQL. Stick to plain `SELECT/INSERT/UPDATE/DELETE` with `?` placeholders, as the existing routes do, and avoid MySQL-only functions.
- **Add new env settings in both places.** Local values go in `e-com_backend/.env`. On Cloudflare, secrets go through `npx wrangler secret put NAME`.
- **Frontend API calls** must use `apiUrl()` from `src/api/apiUrl.ts` so they work with both `http://localhost:5000` and the relative paths used on Cloudflare.
- **Seed data** for local MySQL comes from `shopdb.sql`; for D1 from `db/d1-schema.sql`. Keep them in step.

The "Database connection failed" lines you may see when running `cf:preview` come from the startup check in `server.js`, which tries MySQL. They are harmless on Cloudflare because requests use D1.

## Deploy to Cloudflare

**Requirements:** a Cloudflare account. Run all commands from `e-com_backend`.

**One-time setup**

1. **Install dependencies and log in:**
   ```bash
   cd e-com_backend
   npm install
   npx wrangler login
   npx wrangler whoami      # confirm you are logged in
   ```
2. **Create the D1 database** and put its `database_id` in `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create shopping-app-db
   ```
3. **Apply the schema and seed data:**
   ```bash
   npm run d1:schema:remote
   ```
4. **Set the JWT secret:**
   ```bash
   npx wrangler secret put JWT_SECRET
   ```

**Every deploy**

```bash
npm run cf:dry-run     # optional: build and validate, uploads nothing
npm run cf:deploy      # builds the frontend, then deploys the Worker
```

`cf:deploy` builds the frontend first (`.env.production` leaves `REACT_APP_API_URL` empty, so the app calls relative `/api/...` paths on the same domain), then deploys the Worker, which serves the build folder plus the API. After deploying, open the live URL, hard-refresh (`Ctrl+Shift+R`) and check login, cart and orders.

`run_worker_first: ["/api/*"]` in `wrangler.jsonc` sends API requests to Express, and every other path falls back to the React app so client-side routing works.

**If a deploy breaks the site**

```bash
npx wrangler deployments list   # see recent versions
npx wrangler rollback           # return to the previous version
```

Local MySQL data and Cloudflare D1 data are separate databases.

## API overview

All routes are prefixed with `/api`. Admin routes need an admin JWT.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/signup`, `POST /auth/login`, `GET /auth/users` (admin), `DELETE /auth/user/:id` (admin) |
| Products | `GET /products`, `GET /products/:id`, `GET /products/category/:name`, `POST /products` (admin), `PUT /products/:id` (admin), `DELETE /products/:id` (admin) |
| Orders | `POST /orders`, `GET /orders`, `PUT /orders/:id/cancel`, `GET /orders/all` (admin), `PUT /orders/:id/status` (admin) |

## Tests

Playwright end-to-end tests live in `e-com_frontend/tests` (login, product flow, checkout flow):

```bash
cd e-com_frontend
npx playwright test
```

## Security notes

- Never commit `.env` files, API tokens or database passwords. `.env` and `.env.development` are git-ignored.
- Set production secrets with `wrangler secret`, not in files.
- On Cloudflare, order creation is not wrapped in a real database transaction (D1 runs each statement as it executes), so a failure part-way can leave a partial order.
