# CodeAlpha_ECommerceStore

**CodeAlpha Full Stack Development Internship – Task 1: Simple E-commerce Store**

A small full-stack shop called *ShopAlpha*: browse products, view details, fill a cart, register / log in, and place orders.

## Tech stack

| Layer     | Technology                                    |
|-----------|-----------------------------------------------|
| Frontend  | HTML, CSS, vanilla JavaScript                 |
| Backend   | Node.js + Express.js (REST API)               |
| Database  | SQLite (`better-sqlite3`)                     |
| Auth      | JWT tokens, passwords hashed with `bcryptjs`  |

## Features

- **Product listings** with live search and category filter
- **Product details page** with stock status and quantity picker
- **Shopping cart** (saved in the browser, works for guests; change quantity, remove items)
- **User registration / login** (JWT, 7-day sessions)
- **Order processing** – checkout form, stock check, stock deduction in a single DB transaction, order history page
- **Database** tables: `users`, `products`, `orders`, `order_items`
- Prices and stock are always taken from the database on the server, never trusted from the browser

## Run locally

Requires Node.js 18+.

```bash
npm install
npm start
```

Open http://localhost:3000. 14 sample products are created automatically on first run.

Optional environment variables: `PORT`, `JWT_SECRET`, `DB_FILE`.

## API

| Method | Endpoint                 | Auth | Description                          |
|--------|--------------------------|------|--------------------------------------|
| POST   | `/api/auth/register`     | –    | Create account, returns JWT          |
| POST   | `/api/auth/login`        | –    | Log in, returns JWT                  |
| GET    | `/api/auth/me`           | ✔    | Current user                         |
| GET    | `/api/products`          | –    | List products (`?q=` and `?category=`) |
| GET    | `/api/products/categories` | –  | List categories                      |
| GET    | `/api/products/:id`      | –    | Product details                      |
| POST   | `/api/orders`            | ✔    | Place an order                       |
| GET    | `/api/orders`            | ✔    | Your orders                          |
| GET    | `/api/orders/:id`        | ✔    | One of your orders                   |

## Project structure

```
CodeAlpha_ECommerceStore/
├── server.js            # Express app entry point
├── db.js                # SQLite schema + seed data
├── middleware/auth.js   # JWT helpers
├── routes/              # auth, products, orders
└── public/              # HTML, CSS and client-side JS
```

## Author

Built as part of the CodeAlpha Full Stack Development Internship.
