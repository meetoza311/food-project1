# Amba Refreshment — Full-stack restaurant system

Production-oriented stack: **Node.js + Express + MySQL (Sequelize)** API with **JWT**, **Socket.IO** for live kitchen updates, **PDF invoices**, and a **React (Vite) + MUI + Redux** frontend.

## Repository layout

| Path | Description |
|------|-------------|
| **`backend/`** | REST API, Socket.IO, Sequelize models/migrations/seeders, PDFKit invoices |
| **`frontend/`** | React app (`frontend/src`, `frontend/public`). Proxies `/api` and `/socket.io` to the API in dev |

## Prerequisites

- Node.js 20+
- MySQL 8+ (empty database, e.g. `amba_refreshment`)

## Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env: DB_* credentials, JWT_SECRET, CLIENT_URL=http://localhost:5173

npm install
npx sequelize-cli db:create   # if DB does not exist
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```

API default: **http://localhost:4000**  
Health: `GET /api/health`

### Seeded logins (password `Admin@123`)

- `admin@amba.local` — **SUPER_ADMIN**
- `counter@amba.local` — **COUNTER_ADMIN**
- `kitchen@amba.local` — **KITCHEN_ADMIN**

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

App: **http://localhost:5173**

**URLs on the frontend:** `frontend/.env` sets `VITE_API_URL` and `VITE_SOCKET_URL` (default `http://localhost:4000`). Axios and Socket.IO read these via `frontend/src/config/urls.js`. If you omit `.env`, the code still defaults to `http://localhost:4000`. Vite’s dev proxy (`/api`, `/socket.io`) remains available as a fallback when using empty URLs.

## Run API + web together

There is no root `package.json`; install and run each app from its folder (two terminals):

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

### Local MySQL (example)

`backend/.env` is configured for typical local MySQL (see `.gitignore` — do not commit real passwords to git). Create the database once:

```bash
mysql -h 127.0.0.1 -P 3306 -u root -p -e "CREATE DATABASE IF NOT EXISTS amba_refreshment CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Then create DB + migrate + seed (from `backend/`):

```bash
cd backend
npm run db:setup
```

(`db:setup` = `db:create` + migrate + seed. Use `npm run db:create` alone if the database already exists.)

If you see **`Unknown database 'amba_refreshment'`**, nodemon keeps restarting until you run `npm run db:setup` once.

## Roles (RBAC)

- **SUPER_ADMIN** — Dashboard stats, users CRUD, products CRUD, orders, kitchen view, invoices  
- **COUNTER_ADMIN** — Order desk, create orders, PDF/print invoice, **cannot** change order status  
- **KITCHEN_ADMIN** — Live orders, status **Pending → Accepted → Preparing → Done**, stock toggle, **no** dashboard  

## Real-time (Socket.IO)

Server emits:

- `order_created` — new order payload  
- `order_updated` — full order or `{ id, deleted, order_number }` on delete  
- `order_status_changed` — full order after status patch  

Kitchen UI listens and updates Redux; short **beep** on new orders.

## Invoice PDF

`GET /api/orders/:id/invoice` — **SUPER_ADMIN** or **COUNTER_ADMIN** — returns `application/pdf` (shop header, lines, total, QR).

## Main API routes

- `POST /api/auth/login`  
- `GET|POST|PUT|DELETE /api/users` (super)  
- `GET|POST|PUT|DELETE /api/products` (+ `PATCH .../stock`)  
- `GET|POST|PUT|DELETE /api/categories` (super)  
- `GET /api/roles` (super)  
- `GET|POST /api/orders`, `GET /api/orders/:id`, `PUT /api/orders/:id`, `PATCH /api/orders/:id/status`, `DELETE /api/orders/:id`, `GET /api/orders/:id/invoice`  
- `GET /api/dashboard/stats` (super)  

## Tech summary

**Backend:** Express, Sequelize, MySQL, JWT, bcrypt, Joi, Socket.IO, PDFKit, qrcode  
**Frontend:** React 19, Vite, Redux Toolkit, MUI, Recharts, Axios, socket.io-client  

## Production notes

- Set strong `JWT_SECRET`, HTTPS, and lock down `CLIENT_URL` / CORS  
- Run migrations (avoid `sync({ alter: true })` in prod)  
- Serve `frontend/dist` behind nginx; run API as a managed Node process  

---

*See also `backend/.env.example` and `frontend/.env.example`.*
